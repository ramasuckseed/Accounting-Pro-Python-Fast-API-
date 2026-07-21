from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.database import create_db_and_tables
from app.seed import run_seed
from app.routers import company, fiscal, accounts, journals, reports, analytics

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    create_db_and_tables()
    run_seed()
    yield

app = FastAPI(title="AkunTansi Pro API", version="1.1.0", lifespan=lifespan)

# CORS untuk frontend lokal
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Izinkan semua origin agar mudah dikonsumsi
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(company.router)
app.include_router(fiscal.router)
app.include_router(accounts.router)
app.include_router(journals.router)
app.include_router(reports.router)
app.include_router(analytics.router)

@app.get("/")
def root():
    return {"message": "AkunTansi Pro API v1.1.0", "docs": "/docs"}
