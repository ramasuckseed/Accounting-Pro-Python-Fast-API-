from sqlmodel import Session
from app.models import Account, CompanyProfile, FiscalPeriod
from app.database import engine
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Data COA Lengkap Berdasarkan Industri
COA_BY_INDUSTRY = {
    "Mining": [
        {"code": "1110.01", "name": "Kas Kecil", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1110.02", "name": "Kas Besar", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank - Rekening Operasional", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1310.01", "name": "Piutang Usaha", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.01", "name": "Persediaan Batubara", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1510.01", "name": "Uang Muka Eksplorasi", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1610.01", "name": "Alat Berat", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFI"},
        {"code": "1610.02", "name": "Akumulasi Penyusutan Alat Berat", "type": "Aset", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "2110.01", "name": "Utang Usaha", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "2210.01", "name": "Utang Gaji", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal Saham", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "3210.01", "name": "Laba Ditahan", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Pendapatan Penjualan Batubara", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5110.01", "name": "Beban Pokok Penjualan", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Eksplorasi", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.02", "name": "Beban Gaji & Upah", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.03", "name": "Beban Depresiasi & Amortisasi", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ],
    "Trading": [
        {"code": "1110.01", "name": "Kas", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1310.01", "name": "Piutang Dagang", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.01", "name": "Persediaan Barang Dagang", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1610.01", "name": "Peralatan Toko", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFI"},
        {"code": "2110.01", "name": "Utang Dagang", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal Pemilik", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Penjualan Barang Dagang", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5110.01", "name": "Harga Pokok Penjualan", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Gaji Karyawan", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.02", "name": "Beban Sewa Toko", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ],
    "Services": [
        {"code": "1110.01", "name": "Kas Kecil", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1310.01", "name": "Piutang Jasa", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1610.01", "name": "Peralatan Kantor", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFI"},
        {"code": "2110.01", "name": "Utang Usaha", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal Saham", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Pendapatan Jasa Konsultasi", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Gaji Staff", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.02", "name": "Beban Listrik, Air & Telepon", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.03", "name": "Beban Penyusutan Peralatan", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ],
    "Manufacturing": [
        {"code": "1110.01", "name": "Kas", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.01", "name": "Persediaan Bahan Baku", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.02", "name": "Persediaan Barang Dalam Proses", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.03", "name": "Persediaan Barang Jadi", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1610.01", "name": "Mesin Pabrik", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFI"},
        {"code": "2110.01", "name": "Utang Dagang", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal Saham", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Penjualan Produk Jadi", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5110.01", "name": "Harga Pokok Produksi", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Overhead Pabrik", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ],
    "Property": [
        {"code": "1110.01", "name": "Kas", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1410.01", "name": "Persediaan Tanah & Bangunan", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1610.01", "name": "Aset Tetap - Kantor", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFI"},
        {"code": "2110.01", "name": "Utang Konstruksi", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal Saham", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Pendapatan Penjualan Properti", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5110.01", "name": "Beban Pokok Properti", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Pemasaran", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ],
    "Other": [
        {"code": "1110.01", "name": "Kas", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1210.01", "name": "Bank", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "1310.01", "name": "Piutang Lain-lain", "type": "Aset", "normal_balance": "D", "cash_flow_tag": "CFO"},
        {"code": "2110.01", "name": "Utang Lain-lain", "type": "Kewajiban", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "3110.01", "name": "Modal", "type": "Ekuitas", "normal_balance": "K", "cash_flow_tag": "CFF"},
        {"code": "4110.01", "name": "Pendapatan Lain-lain", "type": "Pendapatan", "normal_balance": "K", "cash_flow_tag": "CFO"},
        {"code": "5210.01", "name": "Beban Umum & Administrasi", "type": "Beban", "normal_balance": "D", "cash_flow_tag": "CFO"}
    ]
}

def seed_company_profile():
    with Session(engine) as session:
        existing = session.get(CompanyProfile, 1)
        if not existing:
            profile = CompanyProfile(company_name="PT Tambang Raya Nusantara", base_currency="IDR", address="Jl. Jenderal Sudirman No. 45, Jakarta")
            session.add(profile)
            session.commit()
            logger.info("Company profile seeded.")
        else:
            logger.info("Company profile already exists.")

def seed_fiscal_periods():
    with Session(engine) as session:
        count = session.query(FiscalPeriod).count()
        if count == 0:
            periods = [
                FiscalPeriod(year=2025, start_date="2025-01-01", end_date="2025-12-31", is_active=True, is_closed=False),
                FiscalPeriod(year=2026, start_date="2026-01-01", end_date="2026-12-31", is_active=False, is_closed=False),
            ]
            session.add_all(periods)
            session.commit()
            logger.info("Fiscal periods seeded.")
        else:
            logger.info("Fiscal periods already exist.")

def seed_accounts(industry: str = "Mining"):
    data = COA_BY_INDUSTRY.get(industry)
    if not data:
        logger.warning(f"Industry {industry} not found, using Other")
        data = COA_BY_INDUSTRY["Other"]

    with Session(engine) as session:
        existing = session.query(Account).first()
        if existing:
            logger.info("Accounts already seeded, skipping.")
            return

        for item in data:
            acc = Account(**item)
            session.add(acc)
        session.commit()
        logger.info(f"Seeded {len(data)} accounts for industry {industry}.")

def run_seed():
    seed_company_profile()
    seed_fiscal_periods()
    seed_accounts("Mining")

if __name__ == "__main__":
    from app.database import create_db_and_tables
    create_db_and_tables()
    run_seed()
