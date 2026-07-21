from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List, Optional
from app.database import get_session
from app.models import Account, Journal, JournalLine, FiscalPeriod
from app.schemas import AccountResponse

router = APIRouter(prefix="/api/reports", tags=["Reports"])

def compute_balances(fiscal_period_id: int, session: Session):
    journals = session.exec(select(Journal).where(Journal.fiscal_period_id == fiscal_period_id)).all()
    bal = {}
    for j in journals:
        for line in j.lines:
            if line.account_code not in bal:
                bal[line.account_code] = {"dr": 0.0, "cr": 0.0}
            bal[line.account_code]["dr"] += line.debit
            bal[line.account_code]["cr"] += line.credit
    return bal

def get_balance(account: Account, bal):
    b = bal.get(account.code, {"dr": 0, "cr": 0})
    if account.normal_balance == "D":
        return b["dr"] - b["cr"]
    else:
        return b["cr"] - b["dr"]

@router.get("/trial-balance")
def trial_balance(fiscal_period_id: int, session: Session = Depends(get_session)):
    period = session.get(FiscalPeriod, fiscal_period_id)
    if not period:
        raise HTTPException(404, "Periode tidak ditemukan")
    bal = compute_balances(fiscal_period_id, session)
    accounts = session.exec(select(Account)).all()
    data = []
    total_dr = 0.0
    total_cr = 0.0
    for acc in accounts:
        b = bal.get(acc.code, {"dr": 0, "cr": 0})
        total_dr += b["dr"]
        total_cr += b["cr"]
        saldo = get_balance(acc, bal)
        data.append({
            "code": acc.code,
            "name": acc.name,
            "type": acc.type,
            "debit": b["dr"],
            "credit": b["cr"],
            "balance": saldo,
        })
    return {
        "period": fiscal_period_id,
        "data": data,
        "total_debit": total_dr,
        "total_credit": total_cr,
        "balanced": abs(total_dr - total_cr) < 0.001,
    }

@router.get("/balance-sheet")
def balance_sheet(fiscal_period_id: int, session: Session = Depends(get_session)):
    period = session.get(FiscalPeriod, fiscal_period_id)
    if not period:
        raise HTTPException(404, "Periode tidak ditemukan")
    bal = compute_balances(fiscal_period_id, session)
    accounts = session.exec(select(Account)).all()
    
    aset_lancar = []
    aset_tdk = []
    kwj_lancar = []
    kwj_tdk = []
    ekuitas = []

    for acc in accounts:
        saldo = get_balance(acc, bal)
        if abs(saldo) < 0.001:
            continue
        if acc.type == "Aset":
            if acc.code.startswith(("1110","1210","1310","1410","1510","1610")):
                aset_lancar.append({"name": acc.name, "amount": saldo})
            else:
                aset_tdk.append({"name": acc.name, "amount": saldo})
        elif acc.type == "Kewajiban":
            if acc.code.startswith(("2110","2120","2210","2410")):
                kwj_lancar.append({"name": acc.name, "amount": saldo})
            else:
                kwj_tdk.append({"name": acc.name, "amount": saldo})
        elif acc.type == "Ekuitas":
            ekuitas.append({"name": acc.name, "amount": saldo})

    total_aset_lancar = sum(item["amount"] for item in aset_lancar)
    total_aset_tdk = sum(item["amount"] for item in aset_tdk)
    total_aset = total_aset_lancar + total_aset_tdk
    total_kwj_lancar = sum(item["amount"] for item in kwj_lancar)
    total_kwj_tdk = sum(item["amount"] for item in kwj_tdk)
    total_kwj = total_kwj_lancar + total_kwj_tdk
    total_ekuitas = sum(item["amount"] for item in ekuitas)
    total_liabilitas_ekuitas = total_kwj + total_ekuitas

    return {
        "aset_lancar": aset_lancar,
        "aset_tdk": aset_tdk,
        "total_aset": total_aset,
        "kwj_lancar": kwj_lancar,
        "kwj_tdk": kwj_tdk,
        "total_kwj": total_kwj,
        "ekuitas": ekuitas,
        "total_ekuitas": total_ekuitas,
        "total_kwj_ekuitas": total_liabilitas_ekuitas,
        "selisih": total_aset - total_liabilitas_ekuitas,
    }

@router.get("/income-statement")
def income_statement(fiscal_period_id: int, session: Session = Depends(get_session)):
    period = session.get(FiscalPeriod, fiscal_period_id)
    if not period:
        raise HTTPException(404, "Periode tidak ditemukan")
    bal = compute_balances(fiscal_period_id, session)
    accounts = session.exec(select(Account)).all()
    pendapatan = []
    beban = []
    for acc in accounts:
        saldo = get_balance(acc, bal)
        if abs(saldo) < 0.001:
            continue
        if acc.type == "Pendapatan":
            pendapatan.append({"name": acc.name, "amount": saldo})
        elif acc.type == "Beban":
            beban.append({"name": acc.name, "amount": saldo})
            
    total_pendapatan = sum(item["amount"] for item in pendapatan)
    total_beban = sum(item["amount"] for item in beban)
    laba_bersih = total_pendapatan - total_beban
    return {
        "pendapatan": pendapatan,
        "beban": beban,
        "total_pendapatan": total_pendapatan,
        "total_beban": total_beban,
        "laba_bersih": laba_bersih,
    }

@router.get("/cash-flow")
def cash_flow(fiscal_period_id: int, session: Session = Depends(get_session)):
    period = session.get(FiscalPeriod, fiscal_period_id)
    if not period:
        raise HTTPException(404, "Periode tidak ditemukan")
    bal = compute_balances(fiscal_period_id, session)
    accounts = session.exec(select(Account)).all()
    laba = 0
    penyusutan = 0.0
    cfi = 0
    cff = 0
    for acc in accounts:
        saldo = get_balance(acc, bal)
        if abs(saldo) < 0.001:
            continue
        if acc.type == "Pendapatan":
            laba += saldo
        elif acc.type == "Beban":
            laba -= saldo
            if "depresiasi" in acc.name.lower() or "penyusutan" in acc.name.lower():
                penyusutan += saldo
        if acc.cash_flow_tag == "CFI":
            if acc.type == "Aset":
                cfi -= saldo
            elif acc.type == "Pendapatan":
                cfi += saldo
        elif acc.cash_flow_tag == "CFF":
            if acc.type in ("Ekuitas", "Kewajiban"):
                cff += saldo

    cfo = laba + penyusutan
    net_cash = cfo + cfi + cff
    return {
        "laba_bersih": laba,
        "penyusutan": penyusutan,
        "cfo": cfo,
        "cfi": cfi,
        "cff": cff,
        "net_cash_flow": net_cash,
    }

@router.get("/ledger/{account_code}")
def ledger(account_code: str, fiscal_period_id: int, session: Session = Depends(get_session)):
    acc = session.get(Account, account_code)
    if not acc:
        raise HTTPException(404, "Akun tidak ditemukan")
    period = session.get(FiscalPeriod, fiscal_period_id)
    if not period:
        raise HTTPException(404, "Periode tidak ditemukan")
    journals = session.exec(select(Journal).where(Journal.fiscal_period_id == fiscal_period_id)).all()
    lines = []
    saldo = 0.0
    normal = acc.normal_balance
    for j in journals:
        for line in j.lines:
            if line.account_code == account_code:
                if normal == "D":
                    saldo += line.debit - line.credit
                else:
                    saldo += line.credit - line.debit
                lines.append({
                    "date": j.date,
                    "voucher": j.voucher,
                    "description": j.description,
                    "debit": line.debit,
                    "credit": line.credit,
                    "balance": saldo,
                })
    return {
        "account": account_code,
        "name": acc.name,
        "lines": lines,
        "ending_balance": saldo,
    }
