from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List

# ─── Master Data ───
class CompanyProfile(SQLModel, table=True):
    __tablename__ = "company_profile"
    id: int = Field(default=1, primary_key=True, nullable=False)  # single-row
    company_name: str = Field(nullable=False)
    address: Optional[str] = None
    base_currency: str = Field(default="IDR")

class FiscalPeriod(SQLModel, table=True):
    __tablename__ = "fiscal_period"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    year: int = Field(unique=True, nullable=False)
    start_date: str = Field(nullable=False)   # YYYY-MM-DD
    end_date: str = Field(nullable=False)     # YYYY-MM-DD
    is_closed: bool = Field(default=False)
    is_active: bool = Field(default=False)

    journals: List["Journal"] = Relationship(back_populates="fiscal_period")

# ─── COA ───
class Account(SQLModel, table=True):
    __tablename__ = "account"
    code: str = Field(primary_key=True, index=True)
    name: str = Field(nullable=False)
    type: str = Field(nullable=False)            # Aset, Kewajiban, Ekuitas, Pendapatan, Beban
    normal_balance: str = Field(nullable=False, max_length=1)  # D atau K
    cash_flow_tag: Optional[str] = None          # CFO, CFI, CFF

    lines: List["JournalLine"] = Relationship(back_populates="account")

# ─── Jurnal ───
class Journal(SQLModel, table=True):
    __tablename__ = "journal"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    date: str = Field(nullable=False)            # YYYY-MM-DD
    voucher: str = Field(nullable=False)
    description: Optional[str] = None
    journal_type: str = Field(default="GJ")      # GJ, ADJ, OB
    fiscal_period_id: int = Field(foreign_key="fiscal_period.id", nullable=False)
    reversed_journal_id: Optional[int] = Field(foreign_key="journal.id", nullable=True)

    # Relasi
    fiscal_period: FiscalPeriod = Relationship(back_populates="journals")
    lines: List["JournalLine"] = Relationship(back_populates="journal", cascade_delete=True)
    reversed_from: Optional["Journal"] = Relationship(back_populates="reversed_journal", remote_side="Journal.id")
    reversed_journal: Optional["Journal"] = Relationship(back_populates="reversed_from")

# ─── Baris Jurnal ───
class JournalLine(SQLModel, table=True):
    __tablename__ = "journalline"
    id: Optional[int] = Field(default=None, primary_key=True, index=True)
    journal_id: int = Field(foreign_key="journal.id", nullable=False)
    account_code: str = Field(foreign_key="account.code", nullable=False)
    debit: float = Field(default=0.0)
    credit: float = Field(default=0.0)

    journal: Journal = Relationship(back_populates="lines")
    account: Account = Relationship(back_populates="lines")
