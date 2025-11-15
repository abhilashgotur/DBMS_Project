from flask import Blueprint, request, jsonify
from db_config import get_db_connection
import datetime

visitor_bp = Blueprint('visitor_bp', __name__, url_prefix='/api/visitors')

@visitor_bp.route('/', methods=['GET'])
def get_visitors():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Optional query params: student_id, search (visitor_name), visit_date_from, visit_date_to
    # Also support `period=this_month` and `period=prev_month` for quick filtering
    student_id = request.args.get('student_id')
    search = request.args.get('search')
    visit_date_from = request.args.get('visit_date_from')
    visit_date_to = request.args.get('visit_date_to')
    period = request.args.get('period')

    # compute date range for requested period if provided
    if period in ('this_month', 'prev_month'):
        today = datetime.date.today()
        if period == 'this_month':
            first = today.replace(day=1)
            # first day of next month
            next_month = (first.replace(day=28) + datetime.timedelta(days=4)).replace(day=1)
            last = next_month - datetime.timedelta(days=1)
        else:
            # previous month: go to first of this month then subtract one day, then replace day=1
            last = today.replace(day=1) - datetime.timedelta(days=1)
            first = last.replace(day=1)
        visit_date_from = first.isoformat()
        visit_date_to = last.isoformat()

    sql = [
        "SELECT v.*, CONCAT(s.first_name, ' ', s.last_name) AS student_name",
        "FROM Visitor v",
        "LEFT JOIN Student s ON v.student_id = s.student_id",
        "WHERE 1=1"
    ]
    params = []
    if student_id:
        sql.append("AND v.student_id=%s")
        params.append(student_id)
    if search:
        sql.append("AND v.visitor_name LIKE %s")
        params.append(f"%{search}%")
    if visit_date_from:
        sql.append("AND v.visit_date >= %s")
        params.append(visit_date_from)
    if visit_date_to:
        sql.append("AND v.visit_date <= %s")
        params.append(visit_date_to)

    sql.append("ORDER BY v.visit_date DESC")

    cur.execute("\n".join(sql), tuple(params))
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
