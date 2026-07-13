from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker, declared_attr
from app.core.config import settings

# Configure SQLite/PostgreSQL connection engine
connect_args = {"check_same_thread": False} if "sqlite" in settings.database.db_url else {}
engine = create_engine(settings.database.db_url, connect_args=connect_args)

# Enforce foreign key constraints for SQLite connection sessions
@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    if "sqlite" in settings.database.db_url:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Custom Base class that prepends the database table prefix automatically
class CustomBase:
    @declared_attr
    def __tablename__(cls):
        raw_name = getattr(cls, "__raw_tablename__", cls.__name__.lower())
        return f"{settings.database.db_table_prefix}{raw_name}"

Base = declarative_base(cls=CustomBase)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
