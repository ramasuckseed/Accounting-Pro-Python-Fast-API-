import React, { useState, useEffect } from "react";
import { 
  Building2, Calendar, FileText, BarChart3, BookOpen, 
  Plus, Trash2, ArrowLeftRight, CheckCircle2, AlertCircle, 
  Search, Download, Upload, Edit, RefreshCw, Layers, TrendingUp, 
  ArrowUpRight, ArrowDownRight, DollarSign, Wallet, FileSpreadsheet,
  Check, X, FileMinus, ChevronRight, Activity
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  CompanyProfile, FiscalPeriod, Account, Journal, JournalLine,
  TrialBalanceReport, BalanceSheetReport, IncomeStatementReport,
  CashFlowReport, LedgerReport, AnalyticsRatios, ComparativeReport
} from "./types";

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<"dashboard" | "accounts" | "journals" | "ledger" | "reports" | "comparative">("dashboard");
  const [reportSubTab, setReportSubTab] = useState<"trial-balance" | "balance-sheet" | "income-statement" | "cash-flow">("trial-balance");

  // Domain States
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [fiscalPeriods, setFiscalPeriods] = useState<FiscalPeriod[]>([]);
  const [activePeriod, setActivePeriod] = useState<FiscalPeriod | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [journals, setJournals] = useState<Journal[]>([]);
  
  // Filtering & Selection States
  const [searchJournal, setSearchJournal] = useState("");
  const [selectedLedgerAccount, setSelectedLedgerAccount] = useState<string>("");
  const [compYearA, setCompYearA] = useState<number>(2025);
  const [compYearB, setCompYearB] = useState<number>(2026);

  // Dynamic Report & Analytics States
  const [trialBalance, setTrialBalance] = useState<TrialBalanceReport | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheetReport | null>(null);
  const [incomeStatement, setIncomeStatement] = useState<IncomeStatementReport | null>(null);
  const [cashFlow, setCashFlow] = useState<CashFlowReport | null>(null);
  const [ledger, setLedger] = useState<LedgerReport | null>(null);
  const [ratios, setRatios] = useState<AnalyticsRatios | null>(null);
  const [comparative, setComparative] = useState<ComparativeReport | null>(null);

  // Form Modals / Toggles
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [showAddJournalModal, setShowAddJournalModal] = useState(false);
  const [showEditCompanyModal, setShowEditCompanyModal] = useState(false);
  const [showAddPeriodModal, setShowAddPeriodModal] = useState(false);

  // Form Inputs
  const [newAccount, setNewAccount] = useState<Omit<Account, "">>({
    code: "",
    name: "",
    type: "Aset",
    normal_balance: "D",
    cash_flow_tag: "CFO"
  });

  const [newPeriod, setNewPeriod] = useState({
    year: new Date().getFullYear(),
    start_date: `${new Date().getFullYear()}-01-01`,
    end_date: `${new Date().getFullYear()}-12-31`
  });

  const [companyForm, setCompanyForm] = useState({
    company_name: "",
    address: "",
    base_currency: "IDR"
  });

  // Journal Entry Form State
  const [journalForm, setJournalForm] = useState({
    date: new Date().toISOString().split("T")[0],
    voucher: "",
    description: "",
    journal_type: "GJ" as "GJ" | "ADJ" | "OB",
    lines: [
      { account_code: "", debit: 0, credit: 0 },
      { account_code: "", debit: 0, credit: 0 }
    ]
  });

  // Feedback State
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to trigger floating notifications
  const showToast = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Fetch Master Data on Mount
  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [companyRes, periodsRes, accountsRes] = await Promise.all([
          fetch("/api/company-profile").then(res => res.json()),
          fetch("/api/fiscal-periods").then(res => res.json()),
          fetch("/api/accounts").then(res => res.json())
        ]);

        setCompany(companyRes);
        setCompanyForm({
          company_name: companyRes.company_name,
          address: companyRes.address,
          base_currency: companyRes.base_currency
        });

        setFiscalPeriods(periodsRes);
        const active = periodsRes.find((p: FiscalPeriod) => p.is_active) || periodsRes[0] || null;
        setActivePeriod(active);

        setAccounts(accountsRes);
        if (accountsRes.length > 0) {
          setNewAccount(prev => ({ ...prev, code: "", name: "" }));
          setSelectedLedgerAccount(accountsRes[0].code);
        }
      } catch (err) {
        showToast("Gagal memuat data awal dari backend", "error");
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, []);

  // Fetch journals and report calculations when activePeriod or activeTab changes
  useEffect(() => {
    if (!activePeriod) return;

    async function loadPeriodData() {
      try {
        const query = `?fiscal_period_id=${activePeriod!.id}`;
        
        // Fetch Journals
        const journalsData = await fetch(`/api/journals${query}`).then(res => res.json());
        setJournals(journalsData);

        // Fetch Analytics Ratios
        const ratiosData = await fetch(`/api/analytics/ratios${query}`).then(res => res.json());
        setRatios(ratiosData);

        // Fetch Laporan Keuangan
        if (activeTab === "reports") {
          if (reportSubTab === "trial-balance") {
            const data = await fetch(`/api/reports/trial-balance${query}`).then(res => res.json());
            setTrialBalance(data);
          } else if (reportSubTab === "balance-sheet") {
            const data = await fetch(`/api/reports/balance-sheet${query}`).then(res => res.json());
            setBalanceSheet(data);
          } else if (reportSubTab === "income-statement") {
            const data = await fetch(`/api/reports/income-statement${query}`).then(res => res.json());
            setIncomeStatement(data);
          } else if (reportSubTab === "cash-flow") {
            const data = await fetch(`/api/reports/cash-flow${query}`).then(res => res.json());
            setCashFlow(data);
          }
        }

        // Fetch Ledger
        if (activeTab === "ledger" && selectedLedgerAccount) {
          const ledgerData = await fetch(`/api/reports/ledger/${selectedLedgerAccount}${query}`).then(res => res.json());
          setLedger(ledgerData);
        }
      } catch (err) {
        console.error("Failed to load period statistics:", err);
      }
    }
    loadPeriodData();
  }, [activePeriod, activeTab, reportSubTab, selectedLedgerAccount]);

  // Fetch Comparative Analytics
  useEffect(() => {
    if (activeTab === "comparative") {
      async function loadComparative() {
        try {
          const compData = await fetch(`/api/analytics/comparative?year_a=${compYearA}&year_b=${compYearB}`).then(res => res.json());
          setComparative(compData);
        } catch (err) {
          showToast("Tahun perbandingan tidak valid atau belum terdaftar", "error");
        }
      }
      loadComparative();
    }
  }, [activeTab, compYearA, compYearB]);

  // Handle Switch Fiscal Period Activation
  const handleActivatePeriod = async (id: number) => {
    try {
      const res = await fetch(`/api/fiscal-periods/${id}/activate`, { method: "PATCH" });
      if (!res.ok) throw new Error();
      const periods = await fetch("/api/fiscal-periods").then(r => r.json());
      setFiscalPeriods(periods);
      const active = periods.find((p: FiscalPeriod) => p.is_active);
      if (active) setActivePeriod(active);
      showToast("Tahun buku aktif berhasil diperbarui");
    } catch (err) {
      showToast("Gagal memperbarui periode aktif", "error");
    }
  };

  // Handle Close Fiscal Period (Locking)
  const handleClosePeriod = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin MENUTUP periode buku ini? Transaksi tidak akan bisa ditambah/dihapus kembali setelah ditutup.")) return;
    try {
      const res = await fetch(`/api/fiscal-periods/${id}/close`, { method: "PATCH" });
      if (!res.ok) throw new Error();
      const periods = await fetch("/api/fiscal-periods").then(r => r.json());
      setFiscalPeriods(periods);
      const active = periods.find((p: FiscalPeriod) => p.is_active) || periods[0];
      setActivePeriod(active);
      showToast("Periode fiskal telah berhasil ditutup.");
    } catch (err) {
      showToast("Gagal menutup periode fiskal", "error");
    }
  };

  // Handle Edit Company Profile
  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/company-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(companyForm)
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setCompany(updated);
      setShowEditCompanyModal(false);
      showToast("Profil perusahaan berhasil diperbarui");
    } catch (err) {
      showToast("Gagal memperbarui profil", "error");
    }
  };

  // Handle Create Fiscal Period
  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/fiscal-periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPeriod)
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Gagal membuat periode");
      }
      const periods = await fetch("/api/fiscal-periods").then(r => r.json());
      setFiscalPeriods(periods);
      setShowAddPeriodModal(false);
      showToast("Periode fiskal baru ditambahkan");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // Handle Create Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAccount)
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Gagal");
      }
      const updatedList = await fetch("/api/accounts").then(r => r.json());
      setAccounts(updatedList);
      setShowAddAccountModal(false);
      // Reset form
      setNewAccount({
        code: "",
        name: "",
        type: "Aset",
        normal_balance: "D",
        cash_flow_tag: "CFO"
      });
      showToast("Akun baru berhasil didaftarkan");
    } catch (err: any) {
      showToast(err.message || "Gagal membuat akun baru", "error");
    }
  };

  // Handle Delete Account
  const handleDeleteAccount = async (code: string) => {
    if (!confirm(`Hapus akun ${code}?`)) return;
    try {
      const res = await fetch(`/api/accounts/${code}`, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Gagal menghapus");
      }
      setAccounts(prev => prev.filter(a => a.code !== code));
      showToast("Akun berhasil dihapus");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // Simulate Export COA (CSV)
  const handleExportCOA = async () => {
    try {
      const res = await fetch("/api/accounts/export").then(r => r.json());
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Bagan_Akun_${company?.company_name.replace(/\s+/g, "_")}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Ekspor Bagan Akun berhasil disundul");
    } catch (err) {
      showToast("Gagal mengekspor COA", "error");
    }
  };

  // Handle Adding and Removing Lines from Journal Form
  const addJournalLine = () => {
    setJournalForm(prev => ({
      ...prev,
      lines: [...prev.lines, { account_code: "", debit: 0, credit: 0 }]
    }));
  };

  const removeJournalLine = (index: number) => {
    if (journalForm.lines.length <= 2) return;
    setJournalForm(prev => {
      const updated = [...prev.lines];
      updated.splice(index, 1);
      return { ...prev, lines: updated };
    });
  };

  const updateJournalLine = (index: number, field: string, value: any) => {
    setJournalForm(prev => {
      const updated = [...prev.lines];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, lines: updated };
    });
  };

  // Compute Total Debit & Credit for current Journal Form
  const totalDebitForm = journalForm.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCreditForm = journalForm.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const formDifference = Math.abs(totalDebitForm - totalCreditForm);

  // Submit Journal
  const handleCreateJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeriod) {
      showToast("Pilih periode fiskal terlebih dahulu", "error");
      return;
    }

    if (formDifference > 0.001) {
      showToast("Transaksi Jurnal tidak seimbang!", "error");
      return;
    }

    try {
      const payload = {
        ...journalForm,
        fiscal_period_id: activePeriod.id,
        lines: journalForm.lines.map(line => ({
          account_code: line.account_code,
          debit: Number(line.debit) || 0,
          credit: Number(line.credit) || 0
        }))
      };

      const res = await fetch("/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Terjadi kesalahan");
      }

      // Refresh journals
      const journalsData = await fetch(`/api/journals?fiscal_period_id=${activePeriod.id}`).then(res => res.json());
      setJournals(journalsData);
      
      // Reset form
      setJournalForm({
        date: new Date().toISOString().split("T")[0],
        voucher: "",
        description: "",
        journal_type: "GJ",
        lines: [
          { account_code: "", debit: 0, credit: 0 },
          { account_code: "", debit: 0, credit: 0 }
        ]
      });
      setShowAddJournalModal(false);
      showToast("Transaksi jurnal baru berhasil disimpan");
    } catch (err: any) {
      showToast(err.message || "Gagal menyimpan jurnal", "error");
    }
  };

  // Reversing Journal
  const handleReverseJournal = async (journalId: number) => {
    if (!activePeriod) return;
    const desc = prompt("Masukkan deskripsi pembalik (opsional):", "Reversing Entry");
    if (desc === null) return; // cancel

    try {
      const res = await fetch(`/api/journals/${journalId}/reverse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: new Date().toISOString().split("T")[0],
          description: desc,
          fiscal_period_id: activePeriod.id
        })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Gagal melakukan pembalikan jurnal");
      }

      // Reload data
      const journalsData = await fetch(`/api/journals?fiscal_period_id=${activePeriod.id}`).then(res => res.json());
      setJournals(journalsData);
      showToast("Reversing Entry berhasil diterbitkan");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // Delete Journal
  const handleDeleteJournal = async (journalId: number) => {
    if (!confirm("Hapus transaksi jurnal ini?")) return;
    try {
      const res = await fetch(`/api/journals/${journalId}`, { method: "DELETE" });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || "Gagal menghapus");
      }
      setJournals(prev => prev.filter(j => j.id !== journalId));
      showToast("Jurnal berhasil dibatalkan/dihapus");
    } catch (err: any) {
      showToast(err.message, "error");
    }
  };

  // Filtered Journals List
  const filteredJournals = journals.filter(j => {
    const q = searchJournal.toLowerCase();
    return (
      j.voucher.toLowerCase().includes(q) ||
      j.description.toLowerCase().includes(q) ||
      j.journal_type.toLowerCase().includes(q)
    );
  });

  const getNormalBalanceBadge = (nb: string) => {
    return nb === "D" 
      ? <span className="px-2 py-0.5 text-xs font-semibold rounded bg-blue-50 text-blue-700 border border-blue-100">Debit (D)</span>
      : <span className="px-2 py-0.5 text-xs font-semibold rounded bg-purple-50 text-purple-700 border border-purple-100">Kredit (K)</span>;
  };

  const getAccountTypeBadge = (type: string) => {
    const map: { [k: string]: string } = {
      "Aset": "bg-emerald-50 text-emerald-700 border-emerald-100",
      "Kewajiban": "bg-amber-50 text-amber-700 border-amber-100",
      "Ekuitas": "bg-indigo-50 text-indigo-700 border-indigo-100",
      "Pendapatan": "bg-sky-50 text-sky-700 border-sky-100",
      "Beban": "bg-rose-50 text-rose-700 border-rose-100"
    };
    return <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${map[type] || "bg-gray-50"}`}>{type}</span>;
  };

  const formatCurrency = (val: number | null | undefined) => {
    if (val === null || val === undefined) return "-";
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: company?.base_currency || "IDR", maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col selection:bg-slate-200">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl border text-sm font-medium ${
              notification.type === "success" 
                ? "bg-white text-emerald-900 border-emerald-100" 
                : "bg-white text-rose-900 border-rose-100"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            <span>{notification.message}</span>
            <button onClick={() => setNotification(null)} className="ml-3 text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Bar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-6 py-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2.5 rounded-xl flex items-center justify-center shadow-md">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 font-sans">AkunTansi Pro</h1>
            <p className="text-xs text-slate-500 font-mono">v1.1.0 • Desktop Offline-First</p>
          </div>
        </div>

        {/* Global Select Period and Active Indicator */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg">
            <Building2 className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-800">{company?.company_name || "Memuat..."}</span>
            <button 
              onClick={() => setShowEditCompanyModal(true)}
              className="text-slate-400 hover:text-slate-700 transition"
              title="Edit Profil"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Periode Buku:
            </label>
            <select 
              value={activePeriod?.id || ""} 
              onChange={(e) => {
                const selected = fiscalPeriods.find(p => p.id === Number(e.target.value));
                if (selected) setActivePeriod(selected);
              }}
              className="bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {fiscalPeriods.map(p => (
                <option key={p.id} value={p.id}>
                  {p.year} {p.is_closed ? "🔒 (Ditutup)" : "🔓 (Aktif)"}
                </option>
              ))}
            </select>
            <button 
              onClick={() => setShowAddPeriodModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-lg transition"
              title="Tambah Tahun Buku"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Navigation Sidebar */}
        <nav className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-4 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-x-visible sticky top-[73px] self-start z-10">
          <button 
            onClick={() => setActiveTab("dashboard")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "dashboard" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Building2 className={`w-5 h-5 ${activeTab === "dashboard" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Dashboard</span>
          </button>
          
          <button 
            onClick={() => setActiveTab("accounts")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "accounts" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <BookOpen className={`w-5 h-5 ${activeTab === "accounts" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Bagan Akun (COA)</span>
          </button>

          <button 
            onClick={() => setActiveTab("journals")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "journals" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <ArrowLeftRight className={`w-5 h-5 ${activeTab === "journals" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Jurnal Transaksi</span>
          </button>

          <button 
            onClick={() => setActiveTab("ledger")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "ledger" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FileText className={`w-5 h-5 ${activeTab === "ledger" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Buku Besar</span>
          </button>

          <button 
            onClick={() => setActiveTab("reports")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "reports" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className={`w-5 h-5 ${activeTab === "reports" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Laporan Keuangan</span>
          </button>

          <button 
            onClick={() => setActiveTab("comparative")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
              activeTab === "comparative" 
                ? "bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm font-bold" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${activeTab === "comparative" ? "text-indigo-600" : "text-slate-400"}`} />
            <span>Analisis Komparatif</span>
          </button>

          {/* Current Status Box (Sidebar Footer) */}
          <div className="hidden md:block mt-auto p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1 font-sans">
              <Activity className="w-3 h-3 text-indigo-600" /> Status Database
            </h4>
            <div className="flex flex-col gap-1 font-mono text-[10px] text-slate-500">
              <p>Host: Local Engine</p>
              <p>Type: SQLite (akuntansi.db)</p>
              <p className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Terhubung • 100% Offline</span>
              </p>
            </div>
          </div>
        </nav>

        {/* Content Panel */}
        <main className="flex-1 p-6 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <RefreshCw className="w-10 h-10 text-slate-400 animate-spin" />
              <p className="text-sm font-medium text-slate-500">Menyinkronkan basis data akuntansi...</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                
                {/* ─── TAB: DASHBOARD ─── */}
                {activeTab === "dashboard" && (
                   <div className="space-y-6">
                     {/* Welcome banner */}
                     <div className="bg-indigo-900 text-white rounded-2xl p-6 relative overflow-hidden shadow-lg border border-indigo-950">
                       <div className="relative z-10 space-y-2">
                         <div className="inline-flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm text-indigo-100">
                           <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Workspace Terverifikasi
                         </div>
                         <h2 className="text-2xl font-bold tracking-tight">{company?.company_name}</h2>
                         <p className="text-sm text-indigo-100 max-w-xl">{company?.address}</p>
                         <div className="pt-2 flex items-center gap-4 text-xs font-mono text-indigo-200 font-semibold">
                           <span>MATA UANG DASAR: {company?.base_currency}</span>
                           <span>•</span>
                           <span>TAHUN AKTIF: {activePeriod?.year}</span>
                         </div>
                       </div>
                       <div className="absolute right-0 bottom-0 opacity-10 translate-y-6 translate-x-6">
                         <Building2 className="w-64 h-64 text-indigo-300" />
                       </div>
                     </div>

                    {/* Ratios Metrics Bento Grid */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-slate-600" /> Indikator Rasio Keuangan ({activePeriod?.year})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        
                        {/* Net Profit Margin */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1.5 hover:shadow transition">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Profit Margin</span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-slate-900">
                              {ratios?.net_profit_margin !== null && ratios?.net_profit_margin !== undefined
                                ? `${(ratios.net_profit_margin * 100).toFixed(1)}%` 
                                : "0.0%"}
                            </span>
                            <div className="bg-emerald-50 text-emerald-700 p-1.5 rounded-lg">
                              <DollarSign className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-xs text-slate-500">Margin laba bersih terhadap total pendapatan.</p>
                        </div>

                        {/* Current Ratio */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1.5 hover:shadow transition">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Current Ratio</span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-slate-900">
                              {ratios?.current_ratio !== null && ratios?.current_ratio !== undefined
                                ? `${ratios.current_ratio.toFixed(2)}x` 
                                : "0.00x"}
                            </span>
                            <div className="bg-indigo-50 text-indigo-700 p-1.5 rounded-lg">
                              <Wallet className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-xs text-slate-500">Kemampuan melunasi kewajiban jangka pendek.</p>
                        </div>

                        {/* Debt to Equity */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1.5 hover:shadow transition">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Debt to Equity (DER)</span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-slate-900">
                              {ratios?.debt_to_equity !== null && ratios?.debt_to_equity !== undefined
                                ? `${ratios.debt_to_equity.toFixed(2)}x` 
                                : "0.00x"}
                            </span>
                            <div className="bg-amber-50 text-amber-700 p-1.5 rounded-lg">
                              <ArrowUpRight className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-xs text-slate-500">Rasio leverage utang terhadap modal pemilik.</p>
                        </div>

                        {/* Return on Assets */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1.5 hover:shadow transition">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Return on Assets (ROA)</span>
                          <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-bold text-slate-900">
                              {ratios?.return_on_assets !== null && ratios?.return_on_assets !== undefined
                                ? `${(ratios.return_on_assets * 100).toFixed(1)}%` 
                                : "0.0%"}
                            </span>
                            <div className="bg-sky-50 text-sky-700 p-1.5 rounded-lg">
                              <TrendingUp className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-xs text-slate-500">Efisiensi penggunaan aset untuk mencetak laba.</p>
                        </div>

                      </div>
                    </div>

                    {/* Fiscal Period Locking Panel */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-bold text-slate-900">Kontrol Penutupan Buku Periode</h3>
                          <p className="text-sm text-slate-500">Tutup buku tahunan untuk mencegah entri atau penghapusan transaksi baru.</p>
                        </div>
                        <div className="bg-slate-100 p-2 rounded-xl">
                          <Calendar className="w-5 h-5 text-slate-600" />
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 border-t border-slate-100">
                        {fiscalPeriods.map(p => (
                          <div key={p.id} className="py-3 flex items-center justify-between flex-wrap gap-4">
                            <div>
                              <span className="text-sm font-bold text-slate-800">Tahun {p.year}</span>
                              <span className="ml-3 text-xs text-slate-400 font-mono">({p.start_date} s/d {p.end_date})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {p.is_closed ? (
                                <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-100 rounded-lg text-xs font-semibold flex items-center gap-1">
                                  🔒 Closed (Terkunci)
                                </span>
                              ) : (
                                <>
                                  <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-xs font-semibold flex items-center gap-1">
                                    🔓 Open (Terbuka)
                                  </span>
                                  {!p.is_active && (
                                    <button 
                                      onClick={() => handleActivatePeriod(p.id)}
                                      className="text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-200 transition"
                                    >
                                      Aktifkan
                                    </button>
                                  )}
                                  <button 
                                    onClick={() => handleClosePeriod(p.id)}
                                    className="text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition"
                                  >
                                    Tutup Buku
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}


                {/* ─── TAB: ACCOUNTS ─── */}
                {activeTab === "accounts" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Bagan Akun (Chart of Accounts)</h2>
                        <p className="text-sm text-slate-500">Kelola klasifikasi nomor akun akuntansi, tipe saldo, dan klasifikasi arus kas.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={handleExportCOA}
                          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl transition flex items-center gap-2 shadow-sm"
                        >
                          <Download className="w-4 h-4" /> Ekspor Bagan
                        </button>
                        <button 
                          onClick={() => setShowAddAccountModal(true)}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition flex items-center gap-2 shadow-md shadow-indigo-600/10"
                        >
                          <Plus className="w-4 h-4" /> Daftarkan Akun Baru
                        </button>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-4 px-6">Kode Akun</th>
                              <th className="py-4 px-6">Nama Akun</th>
                              <th className="py-4 px-6">Klasifikasi Tipe</th>
                              <th className="py-4 px-6">Saldo Normal</th>
                              <th className="py-4 px-6">Tag Arus Kas</th>
                              <th className="py-4 px-6 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {accounts.map(acc => (
                              <tr key={acc.code} className="hover:bg-slate-50/50 transition">
                                <td className="py-3 px-6 font-mono text-xs font-bold text-slate-900">{acc.code}</td>
                                <td className="py-3 px-6 font-semibold text-slate-800">{acc.name}</td>
                                <td className="py-3 px-6">{getAccountTypeBadge(acc.type)}</td>
                                <td className="py-3 px-6">{getNormalBalanceBadge(acc.normal_balance)}</td>
                                <td className="py-3 px-6">
                                  {acc.cash_flow_tag ? (
                                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200/80 font-mono">
                                      {acc.cash_flow_tag}
                                    </span>
                                  ) : (
                                    <span className="text-slate-300 font-mono text-xs">-</span>
                                  )}
                                </td>
                                <td className="py-3 px-6 text-right">
                                  <button 
                                    onClick={() => handleDeleteAccount(acc.code)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                                    title="Hapus Akun"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}


                {/* ─── TAB: JOURNALS ─── */}
                {activeTab === "journals" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Jurnal Transaksi Keuangan</h2>
                        <p className="text-sm text-slate-500">Pencatatan berimbang debit-kredit untuk penyesuaian dan pencatatan operasional.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => {
                            if (activePeriod?.is_closed) {
                              showToast("Periode fiskal terkunci, tidak bisa menambahkan transaksi baru", "error");
                              return;
                            }
                            setShowAddJournalModal(true);
                          }}
                          className={`px-4 py-2 font-semibold text-sm rounded-xl transition flex items-center gap-2 shadow-md ${
                            activePeriod?.is_closed 
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
                              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/10"
                          }`}
                          disabled={activePeriod?.is_closed}
                        >
                          <Plus className="w-4 h-4" /> Buat Jurnal Baru
                        </button>
                      </div>
                    </div>

                    {/* Search and Period Filter */}
                    <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex-wrap">
                      <div className="relative flex-1 min-w-[240px]">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input 
                          type="text" 
                          placeholder="Cari voucher atau deskripsi..." 
                          value={searchJournal}
                          onChange={(e) => setSearchJournal(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50/50"
                        />
                      </div>
                      <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider px-2 font-mono">
                        {filteredJournals.length} Jurnal Ditemukan
                      </div>
                    </div>

                    {/* List Journals */}
                    <div className="space-y-4">
                      {filteredJournals.length === 0 ? (
                        <div className="bg-white p-12 text-center border border-slate-200 rounded-2xl space-y-2">
                          <FileMinus className="w-10 h-10 text-slate-300 mx-auto" />
                          <h4 className="font-bold text-slate-700">Belum ada jurnal tercatat</h4>
                          <p className="text-sm text-slate-400">Silakan daftarkan transaksi jurnal berimbang pertama Anda.</p>
                        </div>
                      ) : (
                        filteredJournals.map(j => {
                          const debitSum = j.lines.reduce((s, l) => s + l.debit, 0);
                          const creditSum = j.lines.reduce((s, l) => s + l.credit, 0);
                          return (
                            <div key={j.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                              
                              {/* Journal Header Info */}
                              <div className="bg-slate-50 border-b border-slate-200 p-4 flex flex-wrap gap-4 items-center justify-between text-xs font-semibold">
                                <div className="flex items-center gap-4 flex-wrap">
                                  <span className="font-mono bg-indigo-600 text-white px-2.5 py-1 rounded text-xs font-bold tracking-tight shadow-sm">
                                    {j.voucher}
                                  </span>
                                  <span className="text-slate-500 font-mono">{j.date}</span>
                                  <span className="text-slate-700 font-sans">Tipe: {j.journal_type}</span>
                                  {j.reversed_journal_id && (
                                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100 font-mono text-[10px]">
                                      REVERSING ENTRY (REV ID: {j.reversed_journal_id})
                                    </span>
                                  )}
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  {!activePeriod?.is_closed && (
                                    <>
                                      {!j.reversed_journal_id && (
                                        <button 
                                          onClick={() => handleReverseJournal(j.id)}
                                          className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-100 transition font-bold text-xs font-sans"
                                        >
                                          Reverse (Balikkan)
                                        </button>
                                      )}
                                      <button 
                                        onClick={() => handleDeleteJournal(j.id)}
                                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                                        title="Batalkan Jurnal"
                                      >
                                        <Trash2 className="w-4.5 h-4.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Journal Lines Table */}
                              <div className="p-4 space-y-3">
                                {j.description && (
                                  <p className="text-sm font-semibold text-slate-800 italic px-2">
                                    "{j.description}"
                                  </p>
                                )}
                                
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                      <tr className="text-slate-400 font-bold border-b border-slate-100 uppercase tracking-wider">
                                        <th className="py-2 px-2">Akun</th>
                                        <th className="py-2 px-2 text-right">Debit</th>
                                        <th className="py-2 px-2 text-right">Kredit</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                      {j.lines.map(line => {
                                        const accName = accounts.find(a => a.code === line.account_code)?.name || "Akun Tidak Dikenal";
                                        return (
                                          <tr key={line.id} className="hover:bg-slate-50/35">
                                            <td className="py-2 px-2 font-mono">
                                              <span className="font-bold text-slate-900">{line.account_code}</span>
                                              <span className="ml-2 text-slate-500 font-sans font-medium">— {accName}</span>
                                            </td>
                                            <td className="py-2 px-2 text-right font-semibold font-mono text-slate-800">
                                              {line.debit > 0 ? formatCurrency(line.debit) : ""}
                                            </td>
                                            <td className="py-2 px-2 text-right font-semibold font-mono text-slate-800">
                                              {line.credit > 0 ? formatCurrency(line.credit) : ""}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                      {/* Total sum line */}
                                      <tr className="bg-slate-50/50 font-bold font-mono">
                                        <td className="py-2 px-2 text-slate-500">TOTAL BERIMBANG</td>
                                        <td className="py-2 px-2 text-right text-slate-900">{formatCurrency(debitSum)}</td>
                                        <td className="py-2 px-2 text-right text-slate-900">{formatCurrency(creditSum)}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              </div>

                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}


                {/* ─── TAB: LEDGER ─── */}
                {activeTab === "ledger" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Buku Besar Pembantu (General Ledger)</h2>
                        <p className="text-sm text-slate-500">Pantau pergerakan kas, piutang, utang, atau modal dengan saldo berjalan per akun.</p>
                      </div>
                    </div>

                    {/* Selector */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 flex-wrap">
                      <label className="text-sm font-semibold text-slate-600">Pilih Rekening Akun:</label>
                      <select 
                        value={selectedLedgerAccount} 
                        onChange={(e) => setSelectedLedgerAccount(e.target.value)}
                        className="bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      >
                        {accounts.map(acc => (
                          <option key={acc.code} value={acc.code}>
                            {acc.code} — {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Ledger Mutation Table */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="bg-indigo-900 text-white p-5 flex flex-wrap justify-between items-center gap-3">
                        <div>
                          <h3 className="text-base font-bold font-sans">
                            {ledger?.account} — {ledger?.name}
                          </h3>
                          <p className="text-xs text-indigo-200 font-mono">Tahun Buku: {activePeriod?.year}</p>
                        </div>
                        <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 font-mono">
                          <span className="text-xs text-indigo-200 uppercase block tracking-wider font-semibold">Saldo Akhir</span>
                          <span className="text-lg font-bold">{formatCurrency(ledger?.ending_balance || 0)}</span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-3 px-6">Tanggal</th>
                              <th className="py-3 px-6">Voucher</th>
                              <th className="py-3 px-6">Deskripsi</th>
                              <th className="py-3 px-6 text-right">Debit</th>
                              <th className="py-3 px-6 text-right">Kredit</th>
                              <th className="py-3 px-6 text-right">Saldo Berjalan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono text-xs">
                            {ledger?.lines.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center font-sans text-sm text-slate-400">
                                  Belum ada mutasi transaksi pada periode fiskal ini.
                                </td>
                              </tr>
                            ) : (
                              ledger?.lines.map((line, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50">
                                  <td className="py-3 px-6 font-sans text-slate-600">{line.date}</td>
                                  <td className="py-3 px-6 font-bold text-slate-900">{line.voucher}</td>
                                  <td className="py-3 px-6 font-sans text-slate-700 font-medium">{line.description || "—"}</td>
                                  <td className="py-3 px-6 text-right text-slate-800 font-bold">{line.debit > 0 ? formatCurrency(line.debit) : "-"}</td>
                                  <td className="py-3 px-6 text-right text-slate-800 font-bold">{line.credit > 0 ? formatCurrency(line.credit) : "-"}</td>
                                  <td className="py-3 px-6 text-right text-slate-900 font-extrabold">{formatCurrency(line.balance)}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}


                {/* ─── TAB: REPORTS ─── */}
                {activeTab === "reports" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Laporan Keuangan Resmi</h2>
                        <p className="text-sm text-slate-500">Ekspor laporan keuangan operasional otomatis berstandar akuntansi.</p>
                      </div>
                    </div>

                    {/* Sub Tab Navigation */}
                    <div className="flex border-b border-slate-200 gap-1 overflow-x-auto">
                      <button 
                        onClick={() => setReportSubTab("trial-balance")}
                        className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                          reportSubTab === "trial-balance" 
                            ? "border-indigo-600 text-indigo-700 font-bold" 
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Neraca Saldo (Trial Balance)
                      </button>
                      <button 
                        onClick={() => setReportSubTab("balance-sheet")}
                        className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                          reportSubTab === "balance-sheet" 
                            ? "border-indigo-600 text-indigo-700 font-bold" 
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Neraca Posisi Keuangan
                      </button>
                      <button 
                        onClick={() => setReportSubTab("income-statement")}
                        className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                          reportSubTab === "income-statement" 
                            ? "border-indigo-600 text-indigo-700 font-bold" 
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Laporan Laba Rugi
                      </button>
                      <button 
                        onClick={() => setReportSubTab("cash-flow")}
                        className={`px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                          reportSubTab === "cash-flow" 
                            ? "border-indigo-600 text-indigo-700 font-bold" 
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Arus Kas (Indirect Method)
                      </button>
                    </div>

                    {/* Report Output Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                      
                      {/* Sub-Tab 1: TRIAL BALANCE */}
                      {reportSubTab === "trial-balance" && trialBalance && (
                        <div className="space-y-4">
                          <div className="text-center pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-950">{company?.company_name}</h3>
                            <h4 className="text-sm font-semibold text-slate-600">Laporan Neraca Saldo</h4>
                            <p className="text-xs text-slate-400 font-mono">Per 31 Desember {activePeriod?.year}</p>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                  <th className="py-3 px-4">Kode</th>
                                  <th className="py-3 px-4">Nama Akun</th>
                                  <th className="py-3 px-4 text-right">Debit Mutasi</th>
                                  <th className="py-3 px-4 text-right">Kredit Mutasi</th>
                                  <th className="py-3 px-4 text-right">Saldo Bersih</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-mono text-xs text-slate-700">
                                {trialBalance.data.map(item => (
                                  <tr key={item.code} className="hover:bg-slate-50/40">
                                    <td className="py-2.5 px-4 font-bold text-slate-900">{item.code}</td>
                                    <td className="py-2.5 px-4 font-sans font-medium text-slate-800">{item.name}</td>
                                    <td className="py-2.5 px-4 text-right">{item.debit > 0 ? formatCurrency(item.debit) : "-"}</td>
                                    <td className="py-2.5 px-4 text-right">{item.credit > 0 ? formatCurrency(item.credit) : "-"}</td>
                                    <td className="py-2.5 px-4 text-right font-extrabold text-slate-900">
                                      {formatCurrency(item.balance)}
                                    </td>
                                  </tr>
                                ))}
                                <tr className="bg-slate-50 font-bold border-t border-slate-200">
                                  <td colSpan={2} className="py-3 px-4 font-sans text-slate-600">TOTAL BERIMBANG</td>
                                  <td className="py-3 px-4 text-right text-slate-900">{formatCurrency(trialBalance.total_debit)}</td>
                                  <td className="py-3 px-4 text-right text-slate-900">{formatCurrency(trialBalance.total_credit)}</td>
                                  <td className="py-3 px-4 text-right text-emerald-600">
                                    {trialBalance.balanced ? "BERIMBANG" : "SELISIH!"}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Sub-Tab 2: BALANCE SHEET */}
                      {reportSubTab === "balance-sheet" && balanceSheet && (
                        <div className="space-y-6">
                          <div className="text-center pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-950">{company?.company_name}</h3>
                            <h4 className="text-sm font-semibold text-slate-600">Laporan Neraca Posisi Keuangan</h4>
                            <p className="text-xs text-slate-400 font-mono">Per 31 Desember {activePeriod?.year}</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
                            
                            {/* LEFT SIDE: ASSETS */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-2">AKTIVA (ASETS)</h4>
                              
                              <div className="space-y-2">
                                <h5 className="font-bold text-slate-700">Aset Lancar</h5>
                                <div className="space-y-1.5 pl-3">
                                  {balanceSheet.aset_lancar.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                      <span className="text-slate-600 font-medium">{item.name}</span>
                                      <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                    </div>
                                  ))}
                                  {balanceSheet.aset_lancar.length === 0 && (
                                    <p className="text-xs text-slate-400 italic">Tidak ada saldo</p>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2 pt-2">
                                <h5 className="font-bold text-slate-700">Aset Tetap</h5>
                                <div className="space-y-1.5 pl-3">
                                  {balanceSheet.aset_tdk.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                      <span className="text-slate-600 font-medium">{item.name}</span>
                                      <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                    </div>
                                  ))}
                                  {balanceSheet.aset_tdk.length === 0 && (
                                    <p className="text-xs text-slate-400 italic">Tidak ada saldo</p>
                                  )}
                                </div>
                              </div>

                              <div className="flex justify-between font-bold bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-4">
                                <span className="text-slate-800">TOTAL AKTIVA (ASETS)</span>
                                <span className="font-mono text-slate-950">{formatCurrency(balanceSheet.total_aset)}</span>
                              </div>
                            </div>

                            {/* RIGHT SIDE: LIABILITIES & EQUITY */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-200 pb-2">PASIVA (KEWAJIBAN & EKUITAS)</h4>

                              <div className="space-y-2">
                                <h5 className="font-bold text-slate-700">Kewajiban Jangka Pendek</h5>
                                <div className="space-y-1.5 pl-3">
                                  {balanceSheet.kwj_lancar.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                      <span className="text-slate-600 font-medium">{item.name}</span>
                                      <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                    </div>
                                  ))}
                                  {balanceSheet.kwj_lancar.length === 0 && (
                                    <p className="text-xs text-slate-400 italic">Tidak ada saldo</p>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2 pt-2">
                                <h5 className="font-bold text-slate-700">Kewajiban Jangka Panjang</h5>
                                <div className="space-y-1.5 pl-3">
                                  {balanceSheet.kwj_tdk.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                      <span className="text-slate-600 font-medium">{item.name}</span>
                                      <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                    </div>
                                  ))}
                                  {balanceSheet.kwj_tdk.length === 0 && (
                                    <p className="text-xs text-slate-400 italic">Tidak ada saldo</p>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2 pt-2">
                                <h5 className="font-bold text-slate-700">Modal Modal (Ekuitas)</h5>
                                <div className="space-y-1.5 pl-3">
                                  {balanceSheet.ekuitas.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                      <span className="text-slate-600 font-medium">{item.name}</span>
                                      <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                    </div>
                                  ))}
                                  {balanceSheet.ekuitas.length === 0 && (
                                    <p className="text-xs text-slate-400 italic">Tidak ada modal terdaftar</p>
                                  )}
                                </div>
                              </div>

                              <div className="flex justify-between font-bold bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-4">
                                <span className="text-slate-800">TOTAL PASIVA</span>
                                <span className="font-mono text-slate-950">{formatCurrency(balanceSheet.total_kwj_ekuitas)}</span>
                              </div>
                            </div>

                          </div>

                          {/* Balancing Checker footer */}
                          <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                            Math.abs(balanceSheet.selisih) < 0.01 
                              ? "bg-emerald-50 text-emerald-800 border-emerald-100" 
                              : "bg-rose-50 text-rose-800 border-rose-100"
                          }`}>
                            <span>Pengecekan Persamaan Akuntansi (Aktiva - Pasiva)</span>
                            <span className="font-mono font-bold">
                              {Math.abs(balanceSheet.selisih) < 0.01 
                                ? "BERIMBANG / SEIMBANG (0)" 
                                : `SELISIH: ${formatCurrency(balanceSheet.selisih)}`}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Sub-Tab 3: INCOME STATEMENT */}
                      {reportSubTab === "income-statement" && incomeStatement && (
                        <div className="space-y-6">
                          <div className="text-center pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-950">{company?.company_name}</h3>
                            <h4 className="text-sm font-semibold text-slate-600">Laporan Laba Rugi Komprehensif</h4>
                            <p className="text-xs text-slate-400 font-mono">Untuk Tahun yang Berakhir pada 31 Desember {activePeriod?.year}</p>
                          </div>

                          <div className="max-w-2xl mx-auto space-y-6 text-sm">
                            
                            {/* Revenues */}
                            <div className="space-y-2">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">Pendapatan Usaha</h4>
                              <div className="space-y-1.5 pl-3">
                                {incomeStatement.pendapatan.map((item, idx) => (
                                  <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                    <span className="text-slate-600 font-medium">{item.name}</span>
                                    <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                  </div>
                                ))}
                                {incomeStatement.pendapatan.length === 0 && (
                                  <p className="text-xs text-slate-400 italic">Tidak ada catatan pendapatan</p>
                                )}
                              </div>
                              <div className="flex justify-between font-bold text-slate-800 pt-2 border-t border-slate-200">
                                <span>TOTAL PENDAPATAN OPERASIONAL</span>
                                <span className="font-mono">{formatCurrency(incomeStatement.total_pendapatan)}</span>
                              </div>
                            </div>

                            {/* Expenses */}
                            <div className="space-y-2 pt-2">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">Beban Operasional</h4>
                              <div className="space-y-1.5 pl-3">
                                {incomeStatement.beban.map((item, idx) => (
                                  <div key={idx} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                                    <span className="text-slate-600 font-medium">{item.name}</span>
                                    <span className="font-mono font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                                  </div>
                                ))}
                                {incomeStatement.beban.length === 0 && (
                                  <p className="text-xs text-slate-400 italic">Tidak ada beban operasional tercatat</p>
                                )}
                              </div>
                              <div className="flex justify-between font-bold text-slate-800 pt-2 border-t border-slate-200">
                                <span>TOTAL BEBAN OPERASIONAL</span>
                                <span className="font-mono">({formatCurrency(incomeStatement.total_beban)})</span>
                              </div>
                            </div>

                            {/* Net Income */}
                            <div className="flex justify-between font-extrabold bg-indigo-900 border border-indigo-950 text-white p-4 rounded-xl mt-6 shadow-md shadow-indigo-900/10">
                              <span className="uppercase tracking-wider">Laba Bersih Tahun Berjalan</span>
                              <span className="font-mono text-base">{formatCurrency(incomeStatement.laba_bersih)}</span>
                            </div>

                          </div>
                        </div>
                      )}

                      {/* Sub-Tab 4: CASH FLOW */}
                      {reportSubTab === "cash-flow" && cashFlow && (
                        <div className="space-y-6">
                          <div className="text-center pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-950">{company?.company_name}</h3>
                            <h4 className="text-sm font-semibold text-slate-600">Laporan Arus Kas (Metode Tidak Langsung)</h4>
                            <p className="text-xs text-slate-400 font-mono">Untuk Periode Buku {activePeriod?.year}</p>
                          </div>

                          <div className="max-w-2xl mx-auto space-y-6 text-sm">
                            
                            {/* Operating Activites */}
                            <div className="space-y-3">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
                                Aktivitas Operasional (CFO)
                              </h4>
                              <div className="space-y-1.5 pl-3 font-medium">
                                <div className="flex justify-between">
                                  <span className="text-slate-600">Laba Bersih</span>
                                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(cashFlow.laba_bersih)}</span>
                                </div>
                                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                                  <span className="text-slate-600">Penyesuaian Penyusutan Non-Kas</span>
                                  <span className="font-mono font-semibold text-slate-800">{formatCurrency(cashFlow.penyusutan)}</span>
                                </div>
                              </div>
                              <div className="flex justify-between font-bold text-slate-800 pt-1">
                                <span>Arus Kas Bersih dari Operasional (CFO)</span>
                                <span className="font-mono">{formatCurrency(cashFlow.cfo)}</span>
                              </div>
                            </div>

                            {/* Investing Activities */}
                            <div className="space-y-3 pt-2">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
                                Aktivitas Investasi (CFI)
                              </h4>
                              <div className="space-y-1.5 pl-3 font-medium">
                                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                                  <span className="text-slate-600">Perolehan / Pembelian Aset Tetap</span>
                                  <span className="font-mono font-semibold text-slate-800">
                                    {cashFlow.cfi !== 0 ? formatCurrency(cashFlow.cfi) : "Rp0"}
                                  </span>
                                </div>
                              </div>
                              <div className="flex justify-between font-bold text-slate-800 pt-1">
                                <span>Arus Kas Bersih dari Investasi (CFI)</span>
                                <span className="font-mono">{formatCurrency(cashFlow.cfi)}</span>
                              </div>
                            </div>

                            {/* Financing Activities */}
                            <div className="space-y-3 pt-2">
                              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
                                Aktivitas Pendanaan (CFF)
                              </h4>
                              <div className="space-y-1.5 pl-3 font-medium">
                                <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                                  <span className="text-slate-600">Setoran / Pembagian Modal Ekuitas</span>
                                  <span className="font-mono font-semibold text-slate-800">
                                    {cashFlow.cff !== 0 ? formatCurrency(cashFlow.cff) : "Rp0"}
                                  </span>
                                </div>
                              </div>
                              <div className="flex justify-between font-bold text-slate-800 pt-1">
                                <span>Arus Kas Bersih dari Pendanaan (CFF)</span>
                                <span className="font-mono">{formatCurrency(cashFlow.cff)}</span>
                              </div>
                            </div>

                            {/* Net Cash Flow */}
                            <div className="flex justify-between font-extrabold bg-indigo-900 border border-indigo-950 text-white p-4 rounded-xl mt-6 shadow-md shadow-indigo-900/10">
                              <span className="uppercase tracking-wider">Kenaikan (Penurunan) Kas Bersih</span>
                              <span className="font-mono text-base">{formatCurrency(cashFlow.net_cash_flow)}</span>
                            </div>

                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                )}


                {/* ─── TAB: COMPARATIVE ─── */}
                {activeTab === "comparative" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Analisis Komparatif Horizontal</h2>
                        <p className="text-sm text-slate-500">Bandingkan nominal keuangan antar dua tahun buku fiskal secara persentase.</p>
                      </div>
                    </div>

                    {/* Comparative Filter Selection */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-semibold text-slate-600">Tahun Buku A:</label>
                        <select 
                          value={compYearA}
                          onChange={(e) => setCompYearA(Number(e.target.value))}
                          className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-lg px-3 py-1.5 focus:outline-none"
                        >
                          <option value={2025}>2025</option>
                          <option value={2026}>2026</option>
                        </select>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300 hidden sm:block" />
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-semibold text-slate-600">Tahun Buku B (Komparatif):</label>
                        <select 
                          value={compYearB}
                          onChange={(e) => setCompYearB(Number(e.target.value))}
                          className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-lg px-3 py-1.5 focus:outline-none"
                        >
                          <option value={2025}>2025</option>
                          <option value={2026}>2026</option>
                        </select>
                      </div>
                    </div>

                    {/* Output Table comparison */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-4 px-6">Pos Keuangan</th>
                              <th className="py-4 px-6 text-right">Tahun {compYearA}</th>
                              <th className="py-4 px-6 text-right">Tahun {compYearB}</th>
                              <th className="py-4 px-6 text-right">Perubahan Nominal</th>
                              <th className="py-4 px-6 text-right">Perubahan (%)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono text-xs">
                            {comparative ? (
                              Object.keys(comparative).map((key) => {
                                const metric = comparative[key as keyof ComparativeReport];
                                const labels: { [k: string]: string } = {
                                  aset: "Total Aktiva (Aset)",
                                  aset_lancar: "Aset Jangka Pendek (Lancar)",
                                  kwj: "Total Kewajiban (Pasiva)",
                                  ekuitas: "Modal Ekuitas",
                                  pendapatan: "Pendapatan Usaha",
                                  beban: "Beban Operasional",
                                  laba_bersih: "Laba Bersih Komprehensif"
                                };

                                return (
                                  <tr key={key} className="hover:bg-slate-50/50">
                                    <td className="py-3 px-6 font-sans text-sm font-semibold text-slate-800">
                                      {labels[key] || key}
                                    </td>
                                    <td className="py-3 px-6 text-right text-slate-700">{formatCurrency(metric.year_a)}</td>
                                    <td className="py-3 px-6 text-right text-slate-700">{formatCurrency(metric.year_b)}</td>
                                    <td className={`py-3 px-6 text-right font-bold ${metric.change >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                                      {metric.change >= 0 ? "+" : ""}{formatCurrency(metric.change)}
                                    </td>
                                    <td className={`py-3 px-6 text-right font-extrabold ${metric.pct_change && metric.pct_change >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                                      {metric.pct_change !== null ? `${metric.pct_change >= 0 ? "+" : ""}${metric.pct_change.toFixed(1)}%` : "0.0%"}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={5} className="py-10 text-center font-sans text-sm text-slate-400">
                                  Menghitung perbandingan antar tahun fiskal...
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
        <span>© 2026 PT Tambang Raya Nusantara • AkunTansi Pro. All Rights Reserved.</span>
        <span>Environment: 100% Offline / Local Sandboxed DB API</span>
      </footer>

      {/* ─── MODAL: ADD ACCOUNT (COA) ─── */}
      <AnimatePresence>
        {showAddAccountModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setShowAddAccountModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden border border-slate-200"
            >
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-slate-600" /> Daftarkan Akun Baru (COA)
                </h3>
                <button onClick={() => setShowAddAccountModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateAccount} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Kode Akun (Format Nomor)</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Contoh: 1110.03 atau 4110.02" 
                    value={newAccount.code}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, code: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Nama Akun Rekening</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Contoh: Kas Tabungan Utama" 
                    value={newAccount.name}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tipe Kelompok</label>
                    <select 
                      value={newAccount.type}
                      onChange={(e) => setNewAccount(prev => ({ ...prev, type: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    >
                      <option value="Aset">Aset</option>
                      <option value="Kewajiban">Kewajiban</option>
                      <option value="Ekuitas">Ekuitas</option>
                      <option value="Pendapatan">Pendapatan</option>
                      <option value="Beban">Beban</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Saldo Normal</label>
                    <select 
                      value={newAccount.normal_balance}
                      onChange={(e) => setNewAccount(prev => ({ ...prev, normal_balance: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    >
                      <option value="D">Debit (D)</option>
                      <option value="K">Kredit (K)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tag Arus Kas (Cash Flow)</label>
                  <select 
                    value={newAccount.cash_flow_tag || ""}
                    onChange={(e) => setNewAccount(prev => ({ ...prev, cash_flow_tag: e.target.value === "" ? null : e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  >
                    <option value="">Bukan Pos Kas (Tanpa Tag)</option>
                    <option value="CFO">CFO (Aktivitas Operasional)</option>
                    <option value="CFI">CFI (Aktivitas Investasi)</option>
                    <option value="CFF">CFF (Aktivitas Pendanaan)</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowAddAccountModal(false)}
                    className="px-4 py-2 border border-slate-200 font-semibold text-sm rounded-xl hover:bg-slate-50 text-slate-700 transition"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 font-semibold text-sm text-white rounded-xl shadow-md transition shadow-indigo-600/10"
                  >
                    Simpan Akun
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ─── MODAL: EDIT COMPANY PROFILE ─── */}
      <AnimatePresence>
        {showEditCompanyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setShowEditCompanyModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden border border-slate-200"
            >
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-slate-600" /> Edit Profil Perusahaan
                </h3>
                <button onClick={() => setShowEditCompanyModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateCompany} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Nama Perusahaan / Entitas</label>
                  <input 
                    type="text" 
                    required
                    value={companyForm.company_name}
                    onChange={(e) => setCompanyForm(prev => ({ ...prev, company_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Alamat Lengkap Kantor</label>
                  <textarea 
                    rows={3}
                    required
                    value={companyForm.address}
                    onChange={(e) => setCompanyForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Mata Uang Dasar</label>
                  <select 
                    value={companyForm.base_currency}
                    onChange={(e) => setCompanyForm(prev => ({ ...prev, base_currency: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  >
                    <option value="IDR">Rupiah (IDR)</option>
                    <option value="USD">Dolar AS (USD)</option>
                    <option value="SGD">Dolar Singapura (SGD)</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowEditCompanyModal(false)}
                    className="px-4 py-2 border border-slate-200 font-semibold text-sm rounded-xl hover:bg-slate-50 text-slate-700 transition"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 font-semibold text-sm text-white rounded-xl shadow-md transition shadow-indigo-600/10"
                  >
                    Terapkan Perubahan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ─── MODAL: ADD FISCAL PERIOD ─── */}
      <AnimatePresence>
        {showAddPeriodModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setShowAddPeriodModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden border border-slate-200"
            >
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-slate-600" /> Buka Tahun Buku Fiskal Baru
                </h3>
                <button onClick={() => setShowAddPeriodModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreatePeriod} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tahun Buku (YYYY)</label>
                  <input 
                    type="number" 
                    required
                    value={newPeriod.year}
                    onChange={(e) => {
                      const yr = Number(e.target.value);
                      setNewPeriod({
                        year: yr,
                        start_date: `${yr}-01-01`,
                        end_date: `${yr}-12-31`
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tanggal Mulai</label>
                    <input 
                      type="date" 
                      required
                      value={newPeriod.start_date}
                      onChange={(e) => setNewPeriod(prev => ({ ...prev, start_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tanggal Selesai</label>
                    <input 
                      type="date" 
                      required
                      value={newPeriod.end_date}
                      onChange={(e) => setNewPeriod(prev => ({ ...prev, end_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowAddPeriodModal(false)}
                    className="px-4 py-2 border border-slate-200 font-semibold text-sm rounded-xl hover:bg-slate-50 text-slate-700 transition"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 font-semibold text-sm text-white rounded-xl shadow-md transition shadow-indigo-600/10"
                  >
                    Buat Periode
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ─── MODAL: ADD JOURNAL (BERIMBANG) ─── */}
      <AnimatePresence>
        {showAddJournalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setShowAddJournalModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 overflow-hidden border border-slate-200 my-8 flex flex-col max-h-[85vh]"
            >
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-slate-600" /> Buat Transaksi Jurnal Berimbang
                </h3>
                <button onClick={() => setShowAddJournalModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateJournal} className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Header Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Nomor Voucher Transaksi</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Contoh: GL-1004" 
                      value={journalForm.voucher}
                      onChange={(e) => setJournalForm(prev => ({ ...prev, voucher: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tanggal Transaksi</label>
                    <input 
                      type="date" 
                      required
                      value={journalForm.date}
                      onChange={(e) => setJournalForm(prev => ({ ...prev, date: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Keterangan / Deskripsi Transaksi</label>
                    <input 
                      type="text" 
                      placeholder="Contoh: Pembayaran upah harian staff batubara lapangan" 
                      value={journalForm.description}
                      onChange={(e) => setJournalForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tipe Jurnal</label>
                    <select 
                      value={journalForm.journal_type}
                      onChange={(e) => setJournalForm(prev => ({ ...prev, journal_type: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-950 bg-slate-50"
                    >
                      <option value="GJ">Jurnal Umum (GJ)</option>
                      <option value="ADJ">Jurnal Penyesuaian (ADJ)</option>
                      <option value="OB">Jurnal Saldo Awal (OB)</option>
                    </select>
                  </div>
                </div>

                {/* Rows Area */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Detail Alokasi Baris Akun</h4>
                    <button 
                      type="button"
                      onClick={addJournalLine}
                      className="text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-lg transition flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tambah Baris
                    </button>
                  </div>

                  <div className="space-y-3">
                    {journalForm.lines.map((line, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/80 relative">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          
                          {/* Account selector */}
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Akun</label>
                            <select 
                              required
                              value={line.account_code}
                              onChange={(e) => updateJournalLine(idx, "account_code", e.target.value)}
                              className="w-full bg-white border border-slate-200 px-2 py-1.5 rounded-lg text-xs font-semibold focus:outline-none"
                            >
                              <option value="">-- Pilih Akun --</option>
                              {accounts.map(acc => (
                                <option key={acc.code} value={acc.code}>
                                  {acc.code} — {acc.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Debit */}
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Debit ({company?.base_currency})</label>
                            <input 
                              type="number" 
                              value={line.debit === 0 ? "" : line.debit}
                              onChange={(e) => updateJournalLine(idx, "debit", Number(e.target.value) || 0)}
                              placeholder="0"
                              className="w-full bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold font-mono text-right focus:outline-none"
                            />
                          </div>

                          {/* Credit */}
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Kredit ({company?.base_currency})</label>
                            <input 
                              type="number" 
                              value={line.credit === 0 ? "" : line.credit}
                              onChange={(e) => updateJournalLine(idx, "credit", Number(e.target.value) || 0)}
                              placeholder="0"
                              className="w-full bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold font-mono text-right focus:outline-none"
                            />
                          </div>

                        </div>

                        {/* Delete Row button */}
                        <button 
                          type="button" 
                          onClick={() => removeJournalLine(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-slate-100 transition self-end"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Balancing indicators footer within form */}
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2">
                  <div className="grid grid-cols-3 text-xs font-bold text-slate-700 font-mono">
                    <div>TOTAL DEBIT: {formatCurrency(totalDebitForm)}</div>
                    <div>TOTAL KREDIT: {formatCurrency(totalCreditForm)}</div>
                    <div className="text-right">
                      {formDifference < 0.001 ? (
                        <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          SEIMBANG (OK)
                        </span>
                      ) : (
                        <span className="text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                          SELISIH: {formatCurrency(formDifference)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowAddJournalModal(false)}
                    className="px-4 py-2 border border-slate-200 font-semibold text-sm rounded-xl hover:bg-slate-50 text-slate-700 transition"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    disabled={formDifference > 0.001}
                    className={`px-4 py-2 font-semibold text-sm text-white rounded-xl shadow-md transition ${
                      formDifference > 0.001 
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed" 
                        : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/10"
                    }`}
                  >
                    Simpan Jurnal Transaksi
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
