from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlmodel import Session, select
from typing import List
from app.database import get_session
from app.models import Account
from app.schemas import AccountCreate, AccountUpdate, AccountResponse
import csv
import io

router = APIRouter(prefix="/api/accounts", tags=["Accounts"])

@router.get("/", response_model=List[AccountResponse])
def get_accounts(session: Session = Depends(get_session)):
    return session.exec(select(Account).order_by(Account.code)).all()

@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def create_account(data: AccountCreate, session: Session = Depends(get_session)):
    existing = session.get(Account, data.code)
    if existing:
        raise HTTPException(status_code=400, detail="Kode akun sudah ada")
    account = Account(**data.model_dump())
    session.add(account)
    session.commit()
    session.refresh(account)
    return account

@router.put("/{code}", response_model=AccountResponse)
def update_account(code: str, data: AccountUpdate, session: Session = Depends(get_session)):
    account = session.get(Account, code)
    if not account:
        raise HTTPException(status_code=404, detail="Akun tidak ditemukan")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(account, key, value)
    session.add(account)
    session.commit()
    session.refresh(account)
    return account

@router.delete("/{code}", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(code: str, session: Session = Depends(get_session)):
    account = session.get(Account, code)
    if not account:
        raise HTTPException(status_code=404, detail="Akun tidak ditemukan")
    session.delete(account)
    session.commit()
    return

@router.get("/export")
def export_accounts(session: Session = Depends(get_session)):
    # Export accounts as a simple JSON/CSV format
    accounts = session.exec(select(Account).order_by(Account.code)).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["code", "name", "type", "normal_balance", "cash_flow_tag"])
    for acc in accounts:
        writer.writerow([acc.code, acc.name, acc.type, acc.normal_balance, acc.cash_flow_tag or ""])
    return {"csv": output.getvalue()}

@router.post("/import")
def import_accounts(file: UploadFile = File(...), session: Session = Depends(get_session)):
    content = file.file.read().decode("utf-8")
    reader = csv.DictReader(io.StringIO(content))
    imported_count = 0
    for row in reader:
        code = row.get("code")
        if not code:
            continue
        existing = session.get(Account, code)
        if existing:
            existing.name = row.get("name", existing.name)
            existing.type = row.get("type", existing.type)
            existing.normal_balance = row.get("normal_balance", existing.normal_balance)
            existing.cash_flow_tag = row.get("cash_flow_tag") or None
            session.add(existing)
        else:
            acc = Account(
                code=code,
                name=row.get("name", ""),
                type=row.get("type", ""),
                normal_balance=row.get("normal_balance", "D"),
                cash_flow_tag=row.get("cash_flow_tag") or None
            )
            session.add(acc)
        imported_count += 1
    session.commit()
    return {"status": "success", "imported": imported_count}
