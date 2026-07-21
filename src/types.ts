export interface CompanyProfile {
  id: number;
  company_name: string;
  address: string;
  base_currency: string;
}

export interface FiscalPeriod {
  id: number;
  year: number;
  start_date: string;
  end_date: string;
  is_closed: boolean;
  is_active: boolean;
}

export interface Account {
  code: string;
  name: string;
  type: 'Aset' | 'Kewajiban' | 'Ekuitas' | 'Pendapatan' | 'Beban';
  normal_balance: 'D' | 'K';
  cash_flow_tag: 'CFO' | 'CFI' | 'CFF' | null;
}

export interface JournalLine {
  id?: number;
  journal_id?: number;
  account_code: string;
  debit: number;
  credit: number;
}

export interface Journal {
  id: number;
  date: string;
  voucher: string;
  description: string;
  journal_type: 'GJ' | 'ADJ' | 'OB';
  fiscal_period_id: number;
  reversed_journal_id: number | null;
  lines: JournalLine[];
}

export interface TrialBalanceItem {
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface TrialBalanceReport {
  period: number;
  data: TrialBalanceItem[];
  total_debit: number;
  total_credit: number;
  balanced: boolean;
}

export interface FinancialReportItem {
  name: string;
  amount: number;
}

export interface BalanceSheetReport {
  aset_lancar: FinancialReportItem[];
  aset_tdk: FinancialReportItem[];
  total_aset: number;
  kwj_lancar: FinancialReportItem[];
  kwj_tdk: FinancialReportItem[];
  total_kwj: number;
  ekuitas: FinancialReportItem[];
  total_ekuitas: number;
  total_kwj_ekuitas: number;
  selisih: number;
}

export interface IncomeStatementReport {
  pendapatan: FinancialReportItem[];
  beban: FinancialReportItem[];
  total_pendapatan: number;
  total_beban: number;
  laba_bersih: number;
}

export interface CashFlowReport {
  laba_bersih: number;
  penyusutan: number;
  cfo: number;
  cfi: number;
  cff: number;
  net_cash_flow: number;
}

export interface LedgerLine {
  date: string;
  voucher: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface LedgerReport {
  account: string;
  name: string;
  lines: LedgerLine[];
  ending_balance: number;
}

export interface AnalyticsRatios {
  net_profit_margin: number | null;
  gross_profit_margin: number | null;
  return_on_assets: number | null;
  return_on_equity: number | null;
  current_ratio: number | null;
  quick_ratio: number | null;
  cash_ratio: number | null;
  debt_to_equity: number | null;
  debt_to_assets: number | null;
  equity_ratio: number | null;
}

export interface ComparativeMetric {
  year_a: number;
  year_b: number;
  change: number;
  pct_change: number | null;
}

export interface ComparativeReport {
  aset: ComparativeMetric;
  aset_lancar: ComparativeMetric;
  kwj: ComparativeMetric;
  ekuitas: ComparativeMetric;
  pendapatan: ComparativeMetric;
  beban: ComparativeMetric;
  laba_bersih: ComparativeMetric;
}
