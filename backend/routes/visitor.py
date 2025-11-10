from flask import Blueprint, request, jsonify
from db_config import get_db_connection

visitor_bp = Blueprint('visitor_bp', __name__, url_prefix='/api/visitors')

@visitor_bp.route('/', methods=['GET'])
def get_visitors():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT v.*, CONCAT(s.first_name, ' ', s.last_name) AS student_name
        FROM Visitor v
        LEFT JOIN Student s ON v.student_id = s.student_id
    """)
    visitors = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(visitors), 200

@visitor_bp.route('/student/<int:student_id>', methods=['GET'])
def get_visitors_by_student(student_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Visitor WHERE student_id=%s", (student_id,))
    visitors = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(visitors), 200

@visitor_bp.route('/', methods=['POST'])
def create_visitor():
    data = request.get_json()
    required = ['student_id', 'visitor_name']
    
    if not data or any(k not in data for k in required):
        return jsonify({"error": "student_id and visitor_name required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Visitor (student_id, visitor_name, relation, visit_date, contact_no, email)
        VALUES (%s, %s, %s, NOW(), %s, %s)
    """, (data['student_id'], data['visitor_name'], data.get('relation'),
          data.get('contact_no'), data.get('email')))
    
    conn.commit()
    visitor_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"visitor_id": visitor_id}), 201

@visitor_bp.route('/<int:visitor_id>', methods=['PUT'])
def update_visitor(visitor_id):
    data = request.get_json()
    fields = []
    values = []
    
    for col in ['visitor_name', 'relation', 'contact_no', 'email']:
        if col in data:
            fields.append(f"{col}=%s")
            values.append(data[col])
    
    if not fields:
        return jsonify({"error": "Nothing to update"}), 400
    
    values.append(visitor_id)

    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Visitor SET " + ", ".join(fields) + " WHERE visitor_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@visitor_bp.route('/<int:visitor_id>', methods=['DELETE'])
def delete_visitor(visitor_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Visitor WHERE visitor_id=%s", (visitor_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
