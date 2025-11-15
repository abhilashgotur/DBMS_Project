from flask import Blueprint, request, jsonify
from db_config import get_db_connection

staff_bp = Blueprint('staff_bp', __name__, url_prefix='/api/staff')

@staff_bp.route('/', methods=['GET'])
def get_staff():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Optional query params: search (name), hostel_id, sort
    search = request.args.get('search')
    hostel_id = request.args.get('hostel_id')
    sort = request.args.get('sort')

    sql = [
        "SELECT S.staff_id, S.name, S.contact_no, S.salary, S.languages_known,",
        "       H.name AS hostel_name, S.hostel_id",
        "FROM Staff S",
        "LEFT JOIN Hostel H ON S.hostel_id = H.hostel_id",
        "WHERE 1=1"
    ]
    params = []
    if hostel_id:
        sql.append("AND S.hostel_id=%s")
        params.append(hostel_id)
    if search:
        sql.append("AND S.name LIKE %s")
        params.append(f"%{search}%")

    allowed_sorts = {'name': 'S.name', 'salary': 'S.salary', 'staff_id': 'S.staff_id'}
    if sort and sort in allowed_sorts:
        sql.append(f"ORDER BY {allowed_sorts[sort]}")
    else:
        sql.append("ORDER BY S.staff_id")

    cur.execute("\n".join(sql), tuple(params))
    staff = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(staff), 200

@staff_bp.route('/<int:staff_id>', methods=['GET'])
def get_staff_by_id(staff_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Staff WHERE staff_id=%s", (staff_id,))
    record = cur.fetchone()
    cur.close()
    conn.close()
    if not record:
        return jsonify({"error": "Staff not found"}), 404
    return jsonify(record), 200

@staff_bp.route('/hostel/<int:hostel_id>', methods=['GET'])
def get_staff_by_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Staff WHERE hostel_id=%s", (hostel_id,))
    staff = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(staff), 200

@staff_bp.route('/', methods=['POST'])
def create_staff():
    data = request.get_json()
    required = ['hostel_id', 'name']
    if not data or any(k not in data for k in required):
        return jsonify({"error": "hostel_id and name required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Staff (hostel_id, name, contact_no, salary, languages_known)
        VALUES (%s, %s, %s, %s, %s)
    """, (data['hostel_id'], data['name'], data.get('contact_no'),
          data.get('salary'), data.get('languages_known')))
    
    conn.commit()
    staff_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"staff_id": staff_id}), 201

@staff_bp.route('/<int:staff_id>', methods=['PUT'])
def update_staff(staff_id):
    data = request.get_json()
    fields = []
    values = []
    
    for col in ['name', 'contact_no', 'salary', 'languages_known', 'hostel_id']:
        if col in data:
            fields.append(f"{col}=%s")
            values.append(data[col])
    
    if not fields:
        return jsonify({"error": "Nothing to update"}), 400
    
    values.append(staff_id)
    
    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Staff SET " + ", ".join(fields) + " WHERE staff_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@staff_bp.route('/<int:staff_id>', methods=['DELETE'])
def delete_staff(staff_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Staff WHERE staff_id=%s", (staff_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
