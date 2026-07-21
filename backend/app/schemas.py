from pydantic import BaseModel, model_validator
from typing import List, Optional

# ─── Company Profile ───
class CompanyProfileBase(BaseModel):
    company_name: str
    address: Optional[str] = None
    base_currency: str = "IDR"

class CompanyProfileResponse(CompanyProfileBase):
    id: int

# ─── Fiscal Period ───
class FiscalPeriodBase(BaseModel):
    year: int
    start_date: str
    end_date: str
    is_closed: bool = False
    is_active: bool = False

class FiscalPeriodCreate(FiscalPeriodBase):
    pass

class FiscalPeriodResponse(FiscalPeriodBase):
    id: int

# ─── Account ───
class AccountBase(BaseModel):
    code: str
    name: str
    type: str
    normal_balance: str
    cash_flow_tag: Optional[str] = None

class AccountCreate(AccountBase):
    pass

class AccountUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    normal_balance: Optional[str] = None
    cash_flow_tag: Optional[str] = None

class AccountResponse(AccountBase):
    pass

# ─── Journal Line ───
class JournalLineBase(BaseModel):
    account_code: str
    debit: float = 0.0
    credit: float = 0.0

class JournalLineCreate(JournalLineBase):
    pass

class JournalLineResponse(JournalLineBase):
    id: int
    journal_id: int

    class Config:
        from_attributes = True

# ─── Journal ───
class JournalBase(BaseModel):
    date: str
    voucher: str
    description: Optional[str] = None
    journal_type: str = "GJ"
    fiscal_period_id: int
    reversed_journal_id: Optional[int] = None

class JournalCreate(JournalBase):
    lines: List[JournalLineCreate]

    @model_validator(mode="after")
    def check_balance(self):
        total_debit = sum(line.debit for line in self.lines)
        total_credit = sum(line.credit for line in self.lines)
        if abs(total_debit - total_credit) > 0.001:
            raise ValueError(f"Jurnal tidak seimbang: Debit={total_debit}, Kredit={total_credit}")
        return self

class JournalReverseCreate(BaseModel):
    date: str
    description: Optional[str] = None
    journal_type: str = "GJ"
    fiscal_period_id: int

class JournalResponse(JournalBase):
    id: int
    lines: List[JournalLineResponse]

    class Config:
        from_attributes = True
