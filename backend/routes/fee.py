from flask import Blueprint, request, jsonify
from db_config import get_db_connection

fee_bp = Blueprint('fee_bp', __name__, url_prefix='/api/fees')

@fee_bp.route('/', methods=['GET'])
def get_fees():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT f.*, CONCAT(s.first_name, ' ', s.last_name) AS student_name
        FROM Fee f
        LEFT JOIN Student s ON f.student_id = s.student_id
    """)
    fees = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(fees), 200

@fee_bp.route('/student/<int:student_id>', methods=['GET'])
def get_fees_by_student(student_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Fee WHERE student_id=%s", (student_id,))
    fees = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(fees), 200

@fee_bp.route('/', methods=['POST'])
def add_fee():
    data = request.get_json()
    required = ['student_id', 'amount', 'due_date']
    
    if not data or any(k not in data for k in required):
        return jsonify({"error": "student_id, amount, due_date required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Fee (student_id, amount, due_date, paid_date, status)
        VALUES (%s, %s, %s, %s, %s)
    """, (data['student_id'], data['amount'], data['due_date'],
          data.get('paid_date'), data.get('status', 'Pending')))
    
    conn.commit()
    fee_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"fee_id": fee_id}), 201

@fee_bp.route('/<int:fee_id>', methods=['PUT'])
def update_fee(fee_id):
    data = request.get_json()
    fields = []
    values = []

    for col in ['amount', 'due_date', 'paid_date', 'status']:
        if col in data:
            fields.append(f"{col}=%s")
            values.append(data[col])

    if not fields:
        return jsonify({"error":"Nothing to update"}), 400

    values.append(fee_id)

    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Fee SET " + ", ".join(fields) + " WHERE fee_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@fee_bp.route('/<int:fee_id>', methods=['DELETE'])
def delete_fee(fee_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Fee WHERE fee_id=%s", (fee_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
