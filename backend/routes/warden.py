from flask import Blueprint, request, jsonify
from db_config import get_db_connection

warden_bp = Blueprint('warden_bp', __name__, url_prefix='/api/warden')

@warden_bp.route('/', methods=['GET'])
def get_wardens():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Optional query params: search (name), hostel_id, sort
    search = request.args.get('search')
    hostel_id = request.args.get('hostel_id')
    sort = request.args.get('sort')

    sql = [
        "SELECT warden_id, Warden.name, Warden.contact_no, Warden.email,",
        "       Hostel.name AS hostel_name, Warden.hostel_id",
        "FROM Warden",
        "LEFT JOIN Hostel ON Warden.hostel_id = Hostel.hostel_id",
        "WHERE 1=1"
    ]
    params = []
    if hostel_id:
        sql.append("AND Warden.hostel_id=%s")
        params.append(hostel_id)
    if search:
        sql.append("AND Warden.name LIKE %s")
        params.append(f"%{search}%")

    if sort == 'name':
        sql.append("ORDER BY Warden.name")
    else:
        sql.append("ORDER BY warden_id")

    cur.execute("\n".join(sql), tuple(params))
    wardens = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(wardens), 200

@warden_bp.route('/<int:warden_id>', methods=['GET'])
def get_warden(warden_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Warden WHERE warden_id=%s", (warden_id,))
    warden = cur.fetchone()
    cur.close()
    conn.close()
    if not warden:
        return jsonify({"error": "Warden not found"}), 404
    return jsonify(warden), 200

@warden_bp.route('/hostel/<int:hostel_id>', methods=['GET'])
def get_warden_by_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Warden WHERE hostel_id=%s", (hostel_id,))
    wardens = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(wardens), 200

@warden_bp.route('/', methods=['POST'])
def create_warden():
    data = request.get_json()
    required = ['hostel_id', 'name']
    if not data or any(k not in data for k in required):
        return jsonify({"error": "hostel_id and name required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Warden (hostel_id, name, contact_no, email)
        VALUES (%s, %s, %s, %s)
    """, (data['hostel_id'], data['name'], data.get('contact_no'), data.get('email')))
    
    conn.commit()
    warden_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"warden_id": warden_id}), 201

@warden_bp.route('/<int:warden_id>', methods=['PUT'])
def update_warden(warden_id):
    data = request.get_json()
    fields = []
    values = []
    
    for col in ['name', 'contact_no', 'email', 'hostel_id']:
        if col in data:
            fields.append(f"{col}=%s")
            values.append(data[col])
    
    if not fields:
        return jsonify({"error": "Nothing to update"}), 400
    
    values.append(warden_id)

    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Warden SET " + ", ".join(fields) + " WHERE warden_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@warden_bp.route('/<int:warden_id>', methods=['DELETE'])
def delete_warden(warden_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Warden WHERE warden_id=%s", (warden_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
