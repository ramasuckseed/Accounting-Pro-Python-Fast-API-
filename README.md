# AkunTansi Pro

Sistem akuntansi terintegrasi berstandar industri dengan Arsitektur Terpisah (Decoupled Architecture) yang mencakup:
- **Backend API**: Python FastAPI + SQLModel (SQLAlchemy) + SQLite + Alembic
- **Frontend UI**: React + TypeScript + Tailwind CSS + Lucide Icons + Motion Animations

## 📁 Struktur Folder Proyek

```text
akuntansi-pro/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── seed.py
│   │   ├── main.py
│   │   └── routers/
│   │       ├── __init__.py
│   │       ├── company.py
│   │       ├── fiscal.py
│   │       ├── accounts.py
│   │       ├── journals.py
│   │       ├── reports.py
│   │       └── analytics.py
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env
├── src/
│   ├── components/       # Komponen visual UI React modular
│   ├── App.tsx           # Entry point utama aplikasi frontend
│   ├── index.css         # Styling global Tailwind CSS
│   ├── main.tsx          # Bootstrapper React
│   └── types.ts          # Definisi tipe TypeScript
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Panduan Memulai

### 1. Menjalankan Backend (Python FastAPI)

1. Masuk ke direktori `backend`:
   ```bash
   cd backend
   ```
2. Buat virtual environment & aktifkan:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Pasang dependensi:
   ```bash
   pip install -r requirements.txt
   ```
4. Jalankan seeder database pertama kali:
   ```bash
   python -m app.seed
   ```
5. Jalankan server FastAPI:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
6. Buka dokumentasi API interaktif di: `http://localhost:8000/docs`

#### Migrasi Database (Alembic)
Jika Anda mengubah skema di `backend/app/models.py`, jalankan perintah berikut untuk memperbarui database:
```bash
alembic revision --autogenerate -m "Deskripsi perubahan"
alembic upgrade head
```

---

### 2. Menjalankan Frontend (React + Vite)

Frontend menyajikan antarmuka visual modern yang sepenuhnya responsif dan indah dengan fitur pencatatan jurnal berimbang, buku besar, laporan neraca, laporan laba rugi, laporan arus kas, serta rasio keuangan otomatis.

1. Kembali ke root direktori proyek, lalu pasang dependensi Node.js:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan Vite:
   ```bash
   npm run dev
   ```
3. Buka browser Anda ke `http://localhost:3000`

---

## 📄 Aturan Bisnis & Integritas Data (PRD v1.1.0)
- **Persamaan Akuntansi Mutlak**: Setiap transaksi jurnal wajib divalidasi agar seimbang ($\sum \text{Debit} = \sum \text{Kredit}$). Jika tidak seimbang, transaksi ditolak.
- **Audit Trail (Kebijakan Jurnal)**: Jurnal transaksi pada periode fiskal yang aktif hanya dapat diubah melalui **Reversing Entry (Entri Pembalik)** untuk memastikan keaslian data audit, atau dihapus langsung jika periode belum ditutup.
- **Periode Fiskal**: Transaksi dikunci secara otomatis apabila periode fiskal ditandai sebagai "Closed" (Ditutup).
