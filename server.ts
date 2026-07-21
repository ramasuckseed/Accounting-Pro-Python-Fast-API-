import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "akuntansi.json");

// Define interfaces for Node backend
interface CompanyProfile {
  id: number;
  company_name: string;
  address: string;
  base_currency: string;
}

interface FiscalPeriod {
  id: number;
  year: number;
  start_date: string;
  end_date: string;
  is_closed: boolean;
  is_active: boolean;
}

interface Account {
  code: string;
  name: string;
  type: string; // 'Aset', 'Kewajiban', 'Ekuitas', 'Pendapatan', 'Beban'
  normal_balance: string; // 'D' or 'K'
  cash_flow_tag: string | null; // 'CFO', 'CFI', 'CFF'
}

interface JournalLine {
  id: number;
  journal_id: number;
  account_code: string;
  debit: number;
  credit: number;
}

interface Journal {
  id: number;
  date: string; // YYYY-MM-DD
  voucher: string;
  description: string;
  journal_type: string; // 'GJ', 'ADJ', 'OB'
  fiscal_period_id: number;
  reversed_journal_id: number | null;
}

interface DatabaseSchema {
  company: CompanyProfile;
  fiscalPeriods: FiscalPeriod[];
  accounts: Account[];
  journals: Journal[];
  journalLines: JournalLine[];
  nextJournalId: number;
  nextJournalLineId: number;
}

// Initial seed data matching Python seed.py
const DEFAULT_ACCOUNTS: Account[] = [
  { code: "1110.01", name: "Kas Kecil", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1110.02", name: "Kas Besar", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1210.01", name: "Bank - Rekening Operasional", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1310.01", name: "Piutang Usaha", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1410.01", name: "Persediaan Batubara", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1510.01", name: "Uang Muka Eksplorasi", type: "Aset", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "1610.01", name: "Alat Berat", type: "Aset", normal_balance: "D", cash_flow_tag: "CFI" },
  { code: "1610.02", name: "Akumulasi Penyusutan Alat Berat", type: "Aset", normal_balance: "K", cash_flow_tag: "CFO" },
  { code: "2110.01", name: "Utang Usaha", type: "Kewajiban", normal_balance: "K", cash_flow_tag: "CFO" },
  { code: "2210.01", name: "Utang Gaji", type: "Kewajiban", normal_balance: "K", cash_flow_tag: "CFO" },
  { code: "3110.01", name: "Modal Saham", type: "Ekuitas", normal_balance: "K", cash_flow_tag: "CFF" },
  { code: "3210.01", name: "Laba Ditahan", type: "Ekuitas", normal_balance: "K", cash_flow_tag: "CFF" },
  { code: "4110.01", name: "Pendapatan Penjualan Batubara", type: "Pendapatan", normal_balance: "K", cash_flow_tag: "CFO" },
  { code: "5110.01", name: "Beban Pokok Penjualan", type: "Beban", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "5210.01", name: "Beban Eksplorasi", type: "Beban", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "5210.02", name: "Beban Gaji & Upah", type: "Beban", normal_balance: "D", cash_flow_tag: "CFO" },
  { code: "5210.03", name: "Beban Depresiasi & Amortisasi", type: "Beban", normal_balance: "D", cash_flow_tag: "CFO" }
];

const INITIAL_DB: DatabaseSchema = {
  company: {
    id: 1,
    company_name: "PT Tambang Raya Nusantara",
    address: "Jl. Jenderal Sudirman No. 45, Jakarta",
    base_currency: "IDR"
  },
  fiscalPeriods: [
    { id: 1, year: 2025, start_date: "2025-01-01", end_date: "2025-12-31", is_closed: false, is_active: true },
    { id: 2, year: 2026, start_date: "2026-01-01", end_date: "2026-12-31", is_closed: false, is_active: false }
  ],
  accounts: DEFAULT_ACCOUNTS,
  journals: [],
  journalLines: [],
  nextJournalId: 1,
  nextJournalLineId: 1
};

// Database helper functions
function readDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Failed to read database file, using fallback:", error);
  }
  writeDb(INITIAL_DB);
  return INITIAL_DB;
}

function writeDb(data: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write to database file:", error);
  }
}

// Compute balances per account code for a fiscal period
function computeBalances(fiscalPeriodId: number, db: DatabaseSchema) {
  const journals = db.journals.filter(j => j.fiscal_period_id === fiscalPeriodId);
  const journalIds = new Set(journals.map(j => j.id));
  const lines = db.journalLines.filter(l => journalIds.has(l.journal_id));
  
  const balances: { [code: string]: { dr: number; cr: number } } = {};
  for (const line of lines) {
    if (!balances[line.account_code]) {
      balances[line.account_code] = { dr: 0, cr: 0 };
    }
    balances[line.account_code].dr += line.debit;
    balances[line.account_code].cr += line.credit;
  }
  return balances;
}

function getBalance(account: Account, balances: { [code: string]: { dr: number; cr: number } }) {
  const b = balances[account.code] || { dr: 0, cr: 0 };
  if (account.normal_balance === "D") {
    return b.dr - b.cr;
  } else {
    return b.cr - b.dr;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // 1. Company Profile API
  app.get("/api/company-profile", (req, res) => {
    const db = readDb();
    res.json(db.company);
  });

  app.put("/api/company-profile", (req, res) => {
    const db = readDb();
    const { company_name, address, base_currency } = req.body;
    db.company = {
      id: 1,
      company_name: company_name || db.company.company_name,
      address: address !== undefined ? address : db.company.address,
      base_currency: base_currency || db.company.base_currency
    };
    writeDb(db);
    res.json(db.company);
  });

  // 2. Fiscal Periods API
  app.get("/api/fiscal-periods", (req, res) => {
    const db = readDb();
    res.json(db.fiscalPeriods);
  });

  app.post("/api/fiscal-periods", (req, res) => {
    const db = readDb();
    const { year, start_date, end_date, is_closed, is_active } = req.body;
    
    if (db.fiscalPeriods.some(p => p.year === Number(year))) {
      return res.status(400).json({ detail: "Tahun sudah ada" });
    }

    const newPeriod: FiscalPeriod = {
      id: db.fiscalPeriods.length > 0 ? Math.max(...db.fiscalPeriods.map(p => p.id)) + 1 : 1,
      year: Number(year),
      start_date,
      end_date,
      is_closed: !!is_closed,
      is_active: !!is_active
    };

    if (newPeriod.is_active) {
      db.fiscalPeriods.forEach(p => p.is_active = false);
    }
    db.fiscalPeriods.push(newPeriod);
    writeDb(db);
    res.status(201).json(newPeriod);
  });

  app.patch("/api/fiscal-periods/:id/close", (req, res) => {
    const db = readDb();
    const period = db.fiscalPeriods.find(p => p.id === Number(req.params.id));
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }
    period.is_closed = true;
    writeDb(db);
    res.json({ status: "closed", year: period.year });
  });

  app.patch("/api/fiscal-periods/:id/activate", (req, res) => {
    const db = readDb();
    const period = db.fiscalPeriods.find(p => p.id === Number(req.params.id));
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }
    db.fiscalPeriods.forEach(p => p.is_active = false);
    period.is_active = true;
    writeDb(db);
    res.json({ status: "activated", year: period.year });
  });

  // 3. Accounts (COA) API
  app.get("/api/accounts", (req, res) => {
    const db = readDb();
    res.json(db.accounts);
  });

  app.post("/api/accounts", (req, res) => {
    const db = readDb();
    const { code, name, type, normal_balance, cash_flow_tag } = req.body;

    if (db.accounts.some(a => a.code === code)) {
      return res.status(400).json({ detail: "Kode akun sudah ada" });
    }

    const newAccount: Account = {
      code,
      name,
      type,
      normal_balance,
      cash_flow_tag: cash_flow_tag || null
    };

    db.accounts.push(newAccount);
    writeDb(db);
    res.status(201).json(newAccount);
  });

  app.put("/api/accounts/:code", (req, res) => {
    const db = readDb();
    const account = db.accounts.find(a => a.code === req.params.code);
    if (!account) {
      return res.status(404).json({ detail: "Akun tidak ditemukan" });
    }

    const { name, type, normal_balance, cash_flow_tag } = req.body;
    if (name !== undefined) account.name = name;
    if (type !== undefined) account.type = type;
    if (normal_balance !== undefined) account.normal_balance = normal_balance;
    if (cash_flow_tag !== undefined) account.cash_flow_tag = cash_flow_tag || null;

    writeDb(db);
    res.json(account);
  });

  app.delete("/api/accounts/:code", (req, res) => {
    const db = readDb();
    const index = db.accounts.findIndex(a => a.code === req.params.code);
    if (index === -1) {
      return res.status(404).json({ detail: "Akun tidak ditemukan" });
    }
    
    // Check if account is used in any journal line
    if (db.journalLines.some(line => line.account_code === req.params.code)) {
      return res.status(400).json({ detail: "Tidak dapat menghapus akun yang telah digunakan dalam transaksi" });
    }

    db.accounts.splice(index, 1);
    writeDb(db);
    res.status(204).send();
  });

  // 4. Journals API
  app.get("/api/journals", (req, res) => {
    const db = readDb();
    const { year, month, voucher, search } = req.query;
    
    let filteredJournals = db.journals;
    
    if (year) {
      filteredJournals = filteredJournals.filter(j => j.date.startsWith(String(year)));
    }
    if (month && year) {
      const prefix = `${year}-${String(month).padStart(2, "0")}`;
      filteredJournals = filteredJournals.filter(j => j.date.startsWith(prefix));
    }
    if (voucher) {
      filteredJournals = filteredJournals.filter(j => j.voucher.toLowerCase().includes(String(voucher).toLowerCase()));
    }
    if (search) {
      const q = String(search).toLowerCase();
      filteredJournals = filteredJournals.filter(j => 
        j.voucher.toLowerCase().includes(q) || 
        (j.description && j.description.toLowerCase().includes(q))
      );
    }

    // Attach lines to journals
    const response = filteredJournals.map(journal => {
      const lines = db.journalLines.filter(line => line.journal_id === journal.id);
      return { ...journal, lines };
    });

    res.json(response);
  });

  app.get("/api/journals/:id", (req, res) => {
    const db = readDb();
    const journal = db.journals.find(j => j.id === Number(req.params.id));
    if (!journal) {
      return res.status(404).json({ detail: "Jurnal tidak ditemukan" });
    }
    const lines = db.journalLines.filter(l => l.journal_id === journal.id);
    res.json({ ...journal, lines });
  });

  app.post("/api/journals", (req, res) => {
    const db = readDb();
    const { date, voucher, description, journal_type, fiscal_period_id, lines } = req.body;

    // Validate balance
    const totalDebit = lines.reduce((sum: number, line: any) => sum + (Number(line.debit) || 0), 0);
    const totalCredit = lines.reduce((sum: number, line: any) => sum + (Number(line.credit) || 0), 0);
    
    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      return res.status(400).json({ detail: `Jurnal tidak seimbang: Debit=${totalDebit}, Kredit=${totalCredit}` });
    }

    // Validate fiscal period
    const period = db.fiscalPeriods.find(p => p.id === Number(fiscal_period_id));
    if (!period) {
      return res.status(400).json({ detail: "Periode fiskal tidak valid" });
    }
    if (period.is_closed) {
      return res.status(400).json({ detail: "Periode fiskal sudah ditutup" });
    }

    // Validate account codes
    for (const line of lines) {
      if (!db.accounts.some(a => a.code === line.account_code)) {
        return res.status(400).json({ detail: `Akun ${line.account_code} tidak ditemukan` });
      }
    }

    const journalId = db.nextJournalId++;
    const newJournal: Journal = {
      id: journalId,
      date,
      voucher,
      description: description || "",
      journal_type: journal_type || "GJ",
      fiscal_period_id: Number(fiscal_period_id),
      reversed_journal_id: null
    };

    const addedLines: JournalLine[] = [];
    for (const line of lines) {
      const lineId = db.nextJournalLineId++;
      const newLine: JournalLine = {
        id: lineId,
        journal_id: journalId,
        account_code: line.account_code,
        debit: Number(line.debit) || 0,
        credit: Number(line.credit) || 0
      };
      db.journalLines.push(newLine);
      addedLines.push(newLine);
    }

    db.journals.push(newJournal);
    writeDb(db);

    res.status(201).json({ ...newJournal, lines: addedLines });
  });

  app.post("/api/journals/:id/reverse", (req, res) => {
    const db = readDb();
    const originalId = Number(req.params.id);
    const original = db.journals.find(j => j.id === originalId);
    if (!original) {
      return res.status(404).json({ detail: "Jurnal asal tidak ditemukan" });
    }

    if (original.reversed_journal_id !== null) {
      return res.status(400).json({ detail: "Jurnal ini sudah memiliki reversing entry" });
    }

    const { date, description, fiscal_period_id } = req.body;
    
    const period = db.fiscalPeriods.find(p => p.id === Number(fiscal_period_id));
    if (!period || period.is_closed) {
      return res.status(400).json({ detail: "Periode fiskal tidak valid atau sudah ditutup" });
    }

    const origLines = db.journalLines.filter(l => l.journal_id === originalId);

    const journalId = db.nextJournalId++;
    const reverseJournal: Journal = {
      id: journalId,
      date,
      voucher: `REV-${original.voucher}`,
      description: description || `Reversing entry for ${original.voucher}`,
      journal_type: "GJ",
      fiscal_period_id: Number(fiscal_period_id),
      reversed_journal_id: originalId
    };

    const addedLines: JournalLine[] = [];
    for (const line of origLines) {
      const lineId = db.nextJournalLineId++;
      const newLine: JournalLine = {
        id: lineId,
        journal_id: journalId,
        account_code: line.account_code,
        debit: line.credit, // SWAP DEBIT AND CREDIT
        credit: line.debit
      };
      db.journalLines.push(newLine);
      addedLines.push(newLine);
    }

    original.reversed_journal_id = journalId;
    db.journals.push(reverseJournal);
    writeDb(db);

    res.status(201).json({ ...reverseJournal, lines: addedLines });
  });

  app.delete("/api/journals/:id", (req, res) => {
    const db = readDb();
    const journalId = Number(req.params.id);
    const journalIndex = db.journals.findIndex(j => j.id === journalId);
    if (journalIndex === -1) {
      return res.status(404).json({ detail: "Jurnal tidak ditemukan" });
    }

    const journal = db.journals[journalIndex];
    const period = db.fiscalPeriods.find(p => p.id === journal.fiscal_period_id);
    if (period && period.is_closed) {
      return res.status(400).json({ detail: "Tidak dapat menghapus jurnal pada periode yang sudah ditutup" });
    }

    // Delete lines first (cascade style)
    db.journalLines = db.journalLines.filter(line => line.journal_id !== journalId);
    
    // Clear foreign key reference if any journal references this as reversed_journal_id
    db.journals.forEach(j => {
      if (j.reversed_journal_id === journalId) {
        j.reversed_journal_id = null;
      }
    });

    db.journals.splice(journalIndex, 1);
    writeDb(db);
    res.status(204).send();
  });

  // 5. Reports API
  app.get("/api/reports/trial-balance", (req, res) => {
    const db = readDb();
    const fpId = Number(req.query.fiscal_period_id);
    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    const balances = computeBalances(fpId, db);
    let totalDr = 0;
    let totalCr = 0;

    const data = db.accounts.map(acc => {
      const b = balances[acc.code] || { dr: 0, cr: 0 };
      totalDr += b.dr;
      totalCr += b.cr;
      const balance = getBalance(acc, balances);

      return {
        code: acc.code,
        name: acc.name,
        type: acc.type,
        debit: b.dr,
        credit: b.cr,
        balance
      };
    });

    res.json({
      period: fpId,
      data,
      total_debit: totalDr,
      total_credit: totalCr,
      balanced: Math.abs(totalDr - totalCr) < 0.001
    });
  });

  app.get("/api/reports/balance-sheet", (req, res) => {
    const db = readDb();
    const fpId = Number(req.query.fiscal_period_id);
    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    const balances = computeBalances(fpId, db);
    const aset_lancar: any[] = [];
    const aset_tdk: any[] = [];
    const kwj_lancar: any[] = [];
    const kwj_tdk: any[] = [];
    const ekuitas: any[] = [];

    // Also calculate retained earnings (net income from revenues - expenses)
    let totalRevenues = 0;
    let totalExpenses = 0;

    for (const acc of db.accounts) {
      const balance = getBalance(acc, balances);
      if (acc.type === "Pendapatan") {
        totalRevenues += balance;
      } else if (acc.type === "Beban") {
        totalExpenses += balance;
      }
    }
    const currentLabaBersih = totalRevenues - totalExpenses;

    for (const acc of db.accounts) {
      const balance = getBalance(acc, balances);
      if (Math.abs(balance) < 0.001) continue;

      if (acc.type === "Aset") {
        if (acc.code.startsWith("1110") || acc.code.startsWith("1210") || acc.code.startsWith("1310") || acc.code.startsWith("1410") || acc.code.startsWith("1510")) {
          aset_lancar.push({ name: acc.name, amount: balance });
        } else {
          aset_tdk.push({ name: acc.name, amount: balance });
        }
      } else if (acc.type === "Kewajiban") {
        if (acc.code.startsWith("2110") || acc.code.startsWith("2120") || acc.code.startsWith("2210") || acc.code.startsWith("2410")) {
          kwj_lancar.push({ name: acc.name, amount: balance });
        } else {
          kwj_tdk.push({ name: acc.name, amount: balance });
        }
      } else if (acc.type === "Ekuitas") {
        ekuitas.push({ name: acc.name, amount: balance });
      }
    }

    // Add running laba bersih to equity list
    if (Math.abs(currentLabaBersih) >= 0.01) {
      ekuitas.push({ name: "Laba (Rugi) Berjalan", amount: currentLabaBersih });
    }

    const total_aset_lancar = aset_lancar.reduce((s, i) => s + i.amount, 0);
    const total_aset_tdk = aset_tdk.reduce((s, i) => s + i.amount, 0);
    const total_aset = total_aset_lancar + total_aset_tdk;

    const total_kwj_lancar = kwj_lancar.reduce((s, i) => s + i.amount, 0);
    const total_kwj_tdk = kwj_tdk.reduce((s, i) => s + i.amount, 0);
    const total_kwj = total_kwj_lancar + total_kwj_tdk;

    const total_ekuitas = ekuitas.reduce((s, i) => s + i.amount, 0);
    const total_kwj_ekuitas = total_kwj + total_ekuitas;

    res.json({
      aset_lancar,
      aset_tdk,
      total_aset,
      kwj_lancar,
      kwj_tdk,
      total_kwj,
      ekuitas,
      total_ekuitas,
      total_kwj_ekuitas,
      selisih: total_aset - total_kwj_ekuitas
    });
  });

  app.get("/api/reports/income-statement", (req, res) => {
    const db = readDb();
    const fpId = Number(req.query.fiscal_period_id);
    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    const balances = computeBalances(fpId, db);
    const pendapatan: any[] = [];
    const beban: any[] = [];

    for (const acc of db.accounts) {
      const balance = getBalance(acc, balances);
      if (Math.abs(balance) < 0.001) continue;

      if (acc.type === "Pendapatan") {
        pendapatan.push({ name: acc.name, amount: balance });
      } else if (acc.type === "Beban") {
        beban.push({ name: acc.name, amount: balance });
      }
    }

    const total_pendapatan = pendapatan.reduce((s, i) => s + i.amount, 0);
    const total_beban = beban.reduce((s, i) => s + i.amount, 0);
    const laba_bersih = total_pendapatan - total_beban;

    res.json({
      pendapatan,
      beban,
      total_pendapatan,
      total_beban,
      laba_bersih
    });
  });

  app.get("/api/reports/cash-flow", (req, res) => {
    const db = readDb();
    const fpId = Number(req.query.fiscal_period_id);
    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    const balances = computeBalances(fpId, db);
    let laba = 0;
    let penyusutan = 0;
    let cfi = 0;
    let cff = 0;

    for (const acc of db.accounts) {
      const balance = getBalance(acc, balances);
      if (Math.abs(balance) < 0.001) continue;

      if (acc.type === "Pendapatan") {
        laba += balance;
      } else if (acc.type === "Beban") {
        laba -= balance;
        if (acc.name.toLowerCase().includes("depresiasi") || acc.name.toLowerCase().includes("penyusutan")) {
          penyusutan += balance;
        }
      }

      if (acc.cash_flow_tag === "CFI") {
        if (acc.type === "Aset") {
          cfi -= balance;
        } else if (acc.type === "Pendapatan") {
          cfi += balance;
        }
      } else if (acc.cash_flow_tag === "CFF") {
        if (acc.type === "Ekuitas" || acc.type === "Kewajiban") {
          cff += balance;
        }
      }
    }

    const cfo = laba + penyusutan;
    const net_cash_flow = cfo + cfi + cff;

    res.json({
      laba_bersih: laba,
      penyusutan,
      cfo,
      cfi,
      cff,
      net_cash_flow
    });
  });

  app.get("/api/reports/ledger/:code", (req, res) => {
    const db = readDb();
    const accCode = req.params.code;
    const fpId = Number(req.query.fiscal_period_id);

    const acc = db.accounts.find(a => a.code === accCode);
    if (!acc) {
      return res.status(404).json({ detail: "Akun tidak ditemukan" });
    }

    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    const journals = db.journals.filter(j => j.fiscal_period_id === fpId);
    const journalMap = new Map(journals.map(j => [j.id, j]));

    const lines = db.journalLines.filter(line => line.account_code === accCode && journalMap.has(line.journal_id));
    
    // Sort transactions by journal date, then journal id
    lines.sort((a, b) => {
      const ja = journalMap.get(a.journal_id)!;
      const jb = journalMap.get(b.journal_id)!;
      if (ja.date !== jb.date) return ja.date.localeCompare(jb.date);
      return ja.id - jb.id;
    });

    let runningBalance = 0;
    const resultLines = lines.map(line => {
      const j = journalMap.get(line.journal_id)!;
      if (acc.normal_balance === "D") {
        runningBalance += line.debit - line.credit;
      } else {
        runningBalance += line.credit - line.debit;
      }

      return {
        date: j.date,
        voucher: j.voucher,
        description: j.description,
        debit: line.debit,
        credit: line.credit,
        balance: runningBalance
      };
    });

    res.json({
      account: accCode,
      name: acc.name,
      lines: resultLines,
      ending_balance: runningBalance
    });
  });

  // 6. Analytics API
  app.get("/api/analytics/ratios", (req, res) => {
    const db = readDb();
    const fpId = Number(req.query.fiscal_period_id);
    const period = db.fiscalPeriods.find(p => p.id === fpId);
    if (!period) {
      return res.status(404).json({ detail: "Periode tidak ditemukan" });
    }

    // Helper functions inside
    const balances = computeBalances(fpId, db);
    
    let aset = 0;
    let aset_lancar = 0;
    let kwj = 0;
    let kwj_lancar = 0;
    let ekuitas = 0;
    let pendapatan = 0;
    let beban = 0;
    let kas = 0;
    let persediaan = 0;

    for (const acc of db.accounts) {
      const balance = getBalance(acc, balances);
      if (Math.abs(balance) < 0.001) continue;

      if (acc.type === "Aset") {
        aset += balance;
        if (acc.code.startsWith("1110") || acc.code.startsWith("1210") || acc.code.startsWith("1310") || acc.code.startsWith("1410") || acc.code.startsWith("1510")) {
          aset_lancar += balance;
          if (acc.name.toLowerCase().includes("kas") || acc.name.toLowerCase().includes("bank")) {
            kas += balance;
          }
          if (acc.name.toLowerCase().includes("persediaan")) {
            persediaan += balance;
          }
        }
      } else if (acc.type === "Kewajiban") {
        kwj += balance;
        if (acc.code.startsWith("2110") || acc.code.startsWith("2120") || acc.code.startsWith("2210") || acc.code.startsWith("2410")) {
          kwj_lancar += balance;
        }
      } else if (acc.type === "Ekuitas") {
        ekuitas += balance;
      } else if (acc.type === "Pendapatan") {
        pendapatan += balance;
      } else if (acc.type === "Beban") {
        beban += balance;
      }
    }

    const laba_bersih = pendapatan - beban;
    ekuitas += laba_bersih;

    const safeDiv = (a: number, b: number) => b === 0 ? null : (a / b);

    res.json({
      net_profit_margin: safeDiv(laba_bersih, pendapatan),
      gross_profit_margin: safeDiv(pendapatan - beban, pendapatan), // rough approximate
      return_on_assets: safeDiv(laba_bersih, aset),
      return_on_equity: safeDiv(laba_bersih, ekuitas),
      current_ratio: safeDiv(aset_lancar, kwj_lancar),
      quick_ratio: safeDiv(aset_lancar - persediaan, kwj_lancar),
      cash_ratio: safeDiv(kas, kwj_lancar),
      debt_to_equity: safeDiv(kwj, ekuitas),
      debt_to_assets: safeDiv(kwj, aset),
      equity_ratio: safeDiv(ekuitas, aset)
    });
  });

  app.get("/api/analytics/comparative", (req, res) => {
    const db = readDb();
    const yearA = Number(req.query.year_a);
    const yearB = Number(req.query.year_b);

    const periodA = db.fiscalPeriods.find(p => p.year === yearA);
    const periodB = db.fiscalPeriods.find(p => p.year === yearB);

    if (!periodA || !periodB) {
      return res.status(404).json({ detail: "Salah satu tahun tidak ditemukan" });
    }

    const getFinancials = (fpId: number) => {
      const balances = computeBalances(fpId, db);
      let aset = 0;
      let aset_lancar = 0;
      let kwj = 0;
      let ekuitas = 0;
      let pendapatan = 0;
      let beban = 0;

      for (const acc of db.accounts) {
        const balance = getBalance(acc, balances);
        if (acc.type === "Aset") {
          aset += balance;
          if (acc.code.startsWith("1110") || acc.code.startsWith("1210") || acc.code.startsWith("1310") || acc.code.startsWith("1410") || acc.code.startsWith("1510")) {
            aset_lancar += balance;
          }
        } else if (acc.type === "Kewajiban") {
          kwj += balance;
        } else if (acc.type === "Ekuitas") {
          ekuitas += balance;
        } else if (acc.type === "Pendapatan") {
          pendapatan += balance;
        } else if (acc.type === "Beban") {
          beban += balance;
        }
      }
      const laba_bersih = pendapatan - beban;
      ekuitas += laba_bersih;

      return { aset, aset_lancar, kwj, ekuitas, pendapatan, beban, laba_bersih };
    };

    const fA = getFinancials(periodA.id);
    const fB = getFinancials(periodB.id);

    const comparison: any = {};
    for (const key of Object.keys(fA) as (keyof typeof fA)[]) {
      const valA = fA[key];
      const valB = fB[key];
      const change = valB - valA;
      const pct_change = valA !== 0 ? (change / Math.abs(valA)) * 100 : null;

      comparison[key] = {
        year_a: valA,
        year_b: valB,
        change,
        pct_change
      };
    }

    res.json(comparison);
  });

  // Ensure DB file exists
  readDb();

  // Vite Integration Middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
