from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlmodel import Session, select
from typing import List, Optional
from app.database import get_session
from app.models import Journal, JournalLine, FiscalPeriod, Account
from app.schemas import JournalCreate, JournalResponse, JournalReverseCreate

router = APIRouter(prefix="/api/journals", tags=["Journals"])

@router.get("/", response_model=List[JournalResponse])
def get_journals(
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
    voucher: Optional[str] = None,
    search: Optional[str] = None,
    session: Session = Depends(get_session)
):
    query = select(Journal)
    if year:
        query = query.where(Journal.date.startswith(str(year)))
    if month and year:
        mm = f"{year}-{month:02d}"
        query = query.where(Journal.date.startswith(mm))
    if voucher:
        query = query.where(Journal.voucher.ilike(f"%{voucher}%"))
    
    journals = session.exec(query).all()
    if search:
        journals = [
            j for j in journals 
            if search.lower() in j.voucher.lower() or (j.description and search.lower() in j.description.lower())
        ]
    
    # Eager load lines
    for j in journals:
        _ = j.lines  
    return journals

@router.get("/{journal_id}", response_model=JournalResponse)
def get_journal(journal_id: int, session: Session = Depends(get_session)):
    journal = session.get(Journal, journal_id)
    if not journal:
        raise HTTPException(status_code=404, detail="Jurnal tidak ditemukan")
    _ = journal.lines
    return journal

@router.post("/", response_model=JournalResponse, status_code=status.HTTP_201_CREATED)
def create_journal(data: JournalCreate, session: Session = Depends(get_session)):
    # 1. Validasi periode fiskal
    period = session.get(FiscalPeriod, data.fiscal_period_id)
    if not period:
        raise HTTPException(status_code=400, detail="Periode fiskal tidak valid")
    if period.is_closed:
        raise HTTPException(status_code=400, detail="Periode fiskal sudah ditutup")
    
    # 2. Validasi semua account code
    for line in data.lines:
        acc = session.get(Account, line.account_code)
        if not acc:
            raise HTTPException(status_code=400, detail=f"Akun {line.account_code} tidak ditemukan")

    # 3. Buat journal
    journal = Journal(
        date=data.date,
        voucher=data.voucher,
        description=data.description,
        journal_type=data.journal_type,
        fiscal_period_id=data.fiscal_period_id,
        reversed_journal_id=data.reversed_journal_id,
    )
    session.add(journal)
    session.flush()  # dapatkan id

    # 4. Buat lines
    for line_data in data.lines:
        line = JournalLine(
            journal_id=journal.id,
            account_code=line_data.account_code,
            debit=line_data.debit,
            credit=line_data.credit,
        )
        session.add(line)

    session.commit()
    session.refresh(journal)
    _ = journal.lines
    return journal

@router.post("/{journal_id}/reverse", response_model=JournalResponse, status_code=status.HTTP_201_CREATED)
def reverse_journal(
    journal_id: int,
    data: JournalReverseCreate,
    session: Session = Depends(get_session)
):
    original = session.get(Journal, journal_id)
    if not original:
        raise HTTPException(status_code=404, detail="Jurnal asal tidak ditemukan")
    
    # Cek apakah sudah ada reversing entry
    if original.reversed_journal_id is not None:
        raise HTTPException(status_code=400, detail="Jurnal ini sudah memiliki reversing entry")

    # Buat jurnal baru dengan baris terbalik (debit <-> credit)
    reverse_lines = []
    for line in original.lines:
        reverse_lines.append({
            "account_code": line.account_code,
            "debit": line.credit,
            "credit": line.debit,
        })
    
    # Simpan reversing entry
    reverse_journal = Journal(
        date=data.date,
        voucher=f"REV-{original.voucher}",
        description=data.description or f"Reversing entry for {original.voucher}",
        journal_type="GJ",
        fiscal_period_id=data.fiscal_period_id,
        reversed_journal_id=original.id,  # menunjuk ke jurnal asal
    )
    session.add(reverse_journal)
    session.flush()
    
    for line in reverse_lines:
        jl = JournalLine(
            journal_id=reverse_journal.id,
            account_code=line["account_code"],
            debit=line["debit"],
            credit=line["credit"],
        )
        session.add(jl)
        
    # Tandai original bahwa sudah direverse
    original.reversed_journal_id = reverse_journal.id
    session.add(original)
    session.commit()
    session.refresh(reverse_journal)
    _ = reverse_journal.lines
    return reverse_journal

@router.delete("/{journal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_journal(journal_id: int, session: Session = Depends(get_session)):
    journal = session.get(Journal, journal_id)
    if not journal:
        raise HTTPException(status_code=404, detail="Jurnal tidak ditemukan")
    # Cek periode fiskal belum ditutup
    period = session.get(FiscalPeriod, journal.fiscal_period_id)
    if period and period.is_closed:
        raise HTTPException(status_code=400, detail="Tidak dapat menghapus jurnal pada periode yang sudah ditutup")
    # Hapus (cascade akan menghapus lines)
    session.delete(journal)
    session.commit()
    return
