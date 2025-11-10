# backend/routes/students.py
from flask import Blueprint, request, jsonify
from db_config import get_db_connection

students_bp = Blueprint('students_bp', __name__, url_prefix='/api/students')

@students_bp.route('/', methods=['GET'])
def list_students():
    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT student_id, first_name, middle_name, last_name, age, gender, course_year,
               contact_no, email, hostel_id, room_id
        FROM Student
    """)
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(rows), 200

@students_bp.route('/<int:student_id>', methods=['GET'])
def get_student(student_id):
    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Student WHERE student_id = %s", (student_id,))
    row = cur.fetchone()
    cur.close()
    conn.close()
    if not row:
        return jsonify({"error":"Not found"}), 404
    return jsonify(row), 200

@students_bp.route('/', methods=['POST'])
def create_student():
    data = request.get_json()
    required = ['first_name','last_name']
    if not data or any(k not in data for k in required):
        return jsonify({"error":"first_name and last_name required"}), 400

    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor()
    cur.execute("""
      INSERT INTO Student (first_name,middle_name,last_name,age,gender,course_year,contact_no,email,hostel_id,room_id)
      VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (data.get('first_name'), data.get('middle_name'), data.get('last_name'),
          data.get('age'), data.get('gender'), data.get('course_year'),
          data.get('contact_no'), data.get('email'), data.get('hostel_id'), data.get('room_id')))
    conn.commit()
    new_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"student_id": new_id}), 201

@students_bp.route('/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    data = request.get_json() or {}
    # build update set dynamically
    fields = []
    vals = []
    for col in ['first_name','middle_name','last_name','age','gender','course_year','contact_no','email','hostel_id','room_id']:
        if col in data:
            fields.append(f"{col}=%s")
            vals.append(data[col])
    if not fields:
        return jsonify({"error":"No fields to update"}), 400
    vals.append(student_id)
    sql = "UPDATE Student SET " + ", ".join(fields) + " WHERE student_id=%s"

    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor()
    cur.execute(sql, tuple(vals))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status":"updated"}), 200

@students_bp.route('/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor()
    cur.execute("DELETE FROM Student WHERE student_id = %s", (student_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status":"deleted"}), 200

# Business endpoint: allocate room
@students_bp.route('/<int:student_id>/allocate', methods=['POST'])
def allocate_room(student_id):
    data = request.get_json() or {}
    room_id = data.get('room_id')
    if not room_id:
        return jsonify({"error":"room_id required"}), 400

    conn = get_db_connection()
    if conn is None:
        return jsonify({"error": "DB connection failed"}), 500
    cur = conn.cursor()
    cur.execute("""
      UPDATE Student
      SET room_id=%s,
          hostel_id=(SELECT hostel_id FROM Room WHERE room_id=%s)
      WHERE student_id=%s
    """, (room_id, room_id, student_id))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status":"allocated"}), 200
