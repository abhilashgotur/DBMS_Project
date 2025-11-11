# backend/db_config.py
import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

load_dotenv()

def get_db_connection():
    try:
        config = {
            "host": os.getenv("DB_HOST", "127.0.0.1"),
            "user": os.getenv("DB_USER", "root"),
            "password": os.getenv("DB_PASS", ""),
            "database": os.getenv("DB_NAME", "hostel_db"),
            "port": int(os.getenv("DB_PORT", "3306"))
        }
        # Only add auth_plugin if DB_AUTH_PLUGIN is set in environment
        auth_plugin = os.getenv("DB_AUTH_PLUGIN")
        if auth_plugin:
            config["auth_plugin"] = auth_plugin
        
        conn = mysql.connector.connect(**config)
        return conn
    except Error as e:
        print("DB connection error:", e)
        return None
