# backend/db_config.py
import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

load_dotenv()

def get_db_connection():
    try:
        conn = mysql.connector.connect(
            host=os.getenv("DB_HOST", "127.0.0.1"),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASS", ""),
            database=os.getenv("DB_NAME", "hostel_db"),
            port=int(os.getenv("DB_PORT", "3306")),
            auth_plugin=os.getenv("DB_AUTH_PLUGIN", "mysql_native_password")
        )
        return conn
    except Error as e:
        print("DB connection error:", e)
        return None
