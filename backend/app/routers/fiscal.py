from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List
from app.database import get_session
from app.models import FiscalPeriod
from app.schemas import FiscalPeriodCreate, FiscalPeriodResponse

router = APIRouter(prefix="/api/fiscal-periods", tags=["Fiscal Periods"])

@router.get("/", response_model=List[FiscalPeriodResponse])
def get_periods(session: Session = Depends(get_session)):
    return session.exec(select(FiscalPeriod).order_by(FiscalPeriod.year)).all()

@router.post("/", response_model=FiscalPeriodResponse, status_code=status.HTTP_201_CREATED)
def create_period(data: FiscalPeriodCreate, session: Session = Depends(get_session)):
    existing = session.exec(select(FiscalPeriod).where(FiscalPeriod.year == data.year)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Tahun sudah ada")
    period = FiscalPeriod(**data.model_dump())
    session.add(period)
    session.commit()
    session.refresh(period)
    return period

@router.patch("/{period_id}/close")
def close_period(period_id: int, session: Session = Depends(get_session)):
    period = session.get(FiscalPeriod, period_id)
    if not period:
        raise HTTPException(status_code=404, detail="Periode tidak ditemukan")
    period.is_closed = True
    session.add(period)
    session.commit()
    return {"status": "closed", "year": period.year}

@router.patch("/{period_id}/activate")
def set_active_period(period_id: int, session: Session = Depends(get_session)):
    # nonaktifkan semua periode aktif
    for p in session.exec(select(FiscalPeriod).where(FiscalPeriod.is_active == True)):
        p.is_active = False
        session.add(p)
    # aktifkan yang diminta
    period = session.get(FiscalPeriod, period_id)
    if not period:
        raise HTTPException(status_code=404, detail="Periode tidak ditemukan")
    period.is_active = True
    session.add(period)
    session.commit()
    return {"status": "activated", "year": period.year}
