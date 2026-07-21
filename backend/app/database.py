from sqlmodel import SQLModel, Session, create_engine
from pathlib import Path

# Lokasi database di root backend
DB_PATH = Path(__file__).parent.parent / "akuntansi.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"

# Engine dengan konfigurasi untuk SQLite
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,  # set True untuk melihat query SQL
)

def get_session():
    with Session(engine) as session:
        yield session

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)
