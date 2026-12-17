import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database.seed import seed_demo_users, seed_insurance_products
from database.session import Base, SessionLocal, engine
import models  # noqa: F401  Ensure all models are registered


def init_database(seed: bool = True) -> None:
    """Create all database tables and optionally populate demo data."""
    Base.metadata.create_all(bind=engine)
    if seed:
        db = SessionLocal()
        try:
            seed_insurance_products(db)
            seed_demo_users(db)
        finally:
            db.close()


if __name__ == "__main__":
    init_database(seed=True)
    print("Paytm Saheli database initialized and seeded successfully.")
