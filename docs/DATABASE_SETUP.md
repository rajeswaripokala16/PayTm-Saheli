# Database Setup Guide (MySQL & SQLite)

Paytm Saheli uses **SQLAlchemy 2.0 ORM** with 10 relational tables:
`users`, `user_profiles`, `transactions`, `savings_goals`, `fraud_alerts`, `complaints`, `chat_history`, `financial_summaries`, `insurance_products`, `notifications`.

## Option 1: SQLite (Default Zero-Config Local Development)
By default (when `DATABASE_URL` is not overridden), the backend creates and seeds `database/paytm_saheli.db`:
```powershell
cd d:\PayTm
backend\.venv\Scripts\python.exe backend\database\init_db.py
```

## Option 2: MySQL 8.0+ (Primary Production-Style Database)
1. Create the database and tables using `database/schema_mysql.sql`:
   ```powershell
   mysql -u root -p < database\schema_mysql.sql
   ```
2. Set `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL=mysql+pymysql://saheli_user:your_password@localhost:3306/paytm_saheli
   ```
3. Run the seeder to populate sample insurance guides and demo accounts:
   ```powershell
   backend\.venv\Scripts\python.exe backend\database\init_db.py
   ```
