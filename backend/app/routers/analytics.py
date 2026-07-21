from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from app.database import get_session
from app.models import Account, Journal, JournalLine, FiscalPeriod

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

def compute_financials(fiscal_period_id: int, session: Session):
    journals = session.exec(select(Journal).where(Journal.fiscal_period_id == fiscal_period_id)).all()
    bal = {}
    for j in journals:
        for line in j.lines:
            if line.account_code not in bal:
                bal[line.account_code] = {"dr": 0, "cr": 0}
            bal[line.account_code]["dr"] += line.debit
            bal[line.account_code]["cr"] += line.credit
    accounts = session.exec(select(Account)).all()
    
    def get_balance(acc):
        b = bal.get(acc.code, {"dr":0, "cr":0})
        if acc.normal_balance == "D":
            return b["dr"] - b["cr"]
        else:
            return b["cr"] - b["dr"]

    aset = 0
    aset_lancar = 0
    aset_tdk = 0
    kwj = 0
    kwj_lancar = 0
    kwj_tdk = 0
    ekuitas = 0
    pendapatan = 0
    beban = 0
    kas = 0
    persediaan = 0

    for acc in accounts:
        saldo = get_balance(acc)
        if abs(saldo) < 0.001:
            continue
        if acc.type == "Aset":
            aset += saldo
            if acc.code.startswith(("1110","1210","1310","1410","1510","1610")):
                aset_lancar += saldo
                if "kas" in acc.name.lower() or "bank" in acc.name.lower():
                    kas += saldo
                if "persediaan" in acc.name.lower():
                    persediaan += saldo
            else:
                aset_tdk += saldo
        elif acc.type == "Kewajiban":
            kwj += saldo
            if acc.code.startswith(("2110","2120","2210","2410")):
                kwj_lancar += saldo
            else:
                kwj_tdk += saldo
        elif acc.type == "Ekuitas":
            ekuitas += saldo
        elif acc.type == "Pendapatan":
            pendapatan += saldo
        elif acc.type == "Beban":
            beban += saldo

    laba_bersih = pendapatan - beban
    ekuitas += laba_bersih

    return {
        "aset": aset,
        "aset_lancar": aset_lancar,
        "aset_tdk": aset_tdk,
        "kwj": kwj,
        "kwj_lancar": kwj_lancar,
        "kwj_tdk": kwj_tdk,
        "ekuitas": ekuitas,
        "pendapatan": pendapatan,
        "beban": beban,
        "laba_bersih": laba_bersih,
        "kas": kas,
        "persediaan": persediaan,
    }

@router.get("/ratios")
def ratios(fiscal_period_id: int, session: Session = Depends(get_session)):
    f = compute_financials(fiscal_period_id, session)
    
    def safe_div(a, b):
        return a / b if b != 0 else None

    npm = safe_div(f["laba_bersih"], f["pendapatan"])
    gpm = safe_div(f["pendapatan"] - f["beban"], f["pendapatan"])
    roa = safe_div(f["laba_bersih"], f["aset"])
    roe = safe_div(f["laba_bersih"], f["ekuitas"])
    current_ratio = safe_div(f["aset_lancar"], f["kwj_lancar"])
    quick_ratio = safe_div(f["aset_lancar"] - f["persediaan"], f["kwj_lancar"])
    cash_ratio = safe_div(f["kas"], f["kwj_lancar"])
    der = safe_div(f["kwj"], f["ekuitas"])
    dar = safe_div(f["kwj"], f["aset"])
    equity_ratio = safe_div(f["ekuitas"], f["aset"])

    return {
        "net_profit_margin": npm,
        "gross_profit_margin": gpm,
        "return_on_assets": roa,
        "return_on_equity": roe,
        "current_ratio": current_ratio,
        "quick_ratio": quick_ratio,
        "cash_ratio": cash_ratio,
        "debt_to_equity": der,
        "debt_to_assets": dar,
        "equity_ratio": equity_ratio,
    }

@router.get("/comparative")
def comparative(year_a: int, year_b: int, session: Session = Depends(get_session)):
    period_a = session.exec(select(FiscalPeriod).where(FiscalPeriod.year == year_a)).first()
    period_b = session.exec(select(FiscalPeriod).where(FiscalPeriod.year == year_b)).first()
    if not period_a or not period_b:
        raise HTTPException(404, "Salah satu tahun tidak ditemukan")
    f_a = compute_financials(period_a.id, session)
    f_b = compute_financials(period_b.id, session)
    
    comparison = {}
    for key in f_a.keys():
        comparison[key] = {
            "year_a": f_a[key],
            "year_b": f_b[key],
            "change": f_b[key] - f_a[key],
            "pct_change": (f_b[key] - f_a[key]) / abs(f_a[key]) * 100 if f_a[key] != 0 else None
        }
    return comparison
