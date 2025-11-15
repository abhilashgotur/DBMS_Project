from flask import Blueprint, request, jsonify
from db_config import get_db_connection

hostel_bp = Blueprint('hostel_bp', __name__, url_prefix='/api/hostels')

@hostel_bp.route('/', methods=['GET'])
def get_hostels():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Optional query params: search (name/location), sort
    search = request.args.get('search')
    sort = request.args.get('sort')

    sql = ["SELECT * FROM Hostel WHERE 1=1"]
    params = []
    if search:
        sql.append("AND (name LIKE %s OR location LIKE %s)")
        like = f"%{search}%"
        params.extend([like, like])

    if sort == 'capacity':
        sql.append("ORDER BY capacity DESC")
    else:
        sql.append("ORDER BY name")

    cur.execute("\n".join(sql), tuple(params))
    hostels = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(hostels), 200

@hostel_bp.route('/<int:hostel_id>', methods=['GET'])
def get_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Hostel WHERE hostel_id=%s", (hostel_id,))
    hostel = cur.fetchone()
    cur.close()
    conn.close()
    if not hostel:
        return jsonify({"error": "Hostel not found"}), 404
    return jsonify(hostel), 200
    
@hostel_bp.route('/', methods=['POST'])
def create_hostel():
    data = request.get_json()
    required = ['name', 'type', 'capacity']
    if not data or any(k not in data for k in required):
        return jsonify({"error": "name, type & capacity required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Hostel (name, type, capacity, location)
        VALUES (%s, %s, %s, %s)
    """, (data['name'], data['type'], data['capacity'], data.get('location')))
    
    conn.commit()
    new_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"hostel_id": new_id}), 201

@hostel_bp.route('/<int:hostel_id>', methods=['PUT'])
def update_hostel(hostel_id):
    data = request.get_json()
    fields = []
    values = []
    
    for col in ['name', 'type', 'capacity', 'location']:
        if col in data:
            fields.append(f"{col} = %s")
            values.append(data[col])
    
    if not fields:
        return jsonify({"error": "Nothing to update"}), 400
    
    values.append(hostel_id)
    
    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Hostel SET " + ", ".join(fields) + " WHERE hostel_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@hostel_bp.route('/<int:hostel_id>', methods=['DELETE'])
def delete_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Hostel WHERE hostel_id=%s", (hostel_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
    