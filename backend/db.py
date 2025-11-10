# db.py
import os
import mysql.connector
from mysql.connector import pooling
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "127.0.0.1"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASS", ""),
    "database": os.getenv("DB_NAME", "hostel_db"),
    "port": int(os.getenv("DB_PORT", 3306))
}

# Use a connection pool for better concurrency
pool = pooling.MySQLConnectionPool(pool_name="mypool",
                                   pool_size=5,
                                   **DB_CONFIG)

def get_conn():
    return pool.get_connection()
