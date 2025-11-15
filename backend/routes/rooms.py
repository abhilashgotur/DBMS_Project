from flask import Blueprint, request, jsonify
from db_config import get_db_connection

rooms_bp = Blueprint('rooms_bp', __name__, url_prefix='/api/rooms')

@rooms_bp.route('/', methods=['GET'])
def get_all_rooms():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # Optional query params: hostel_id, min_capacity, sort (room_no|occupancy)
    hostel_id = request.args.get('hostel_id')
    min_capacity = request.args.get('min_capacity')
    sort = request.args.get('sort')

    sql = [
        "SELECT r.room_id, r.hostel_id, r.room_no, r.capacity,",
        "       COALESCE(COUNT(s.student_id), 0) AS current_occupancy",
        "FROM Room r",
        "LEFT JOIN Student s ON s.room_id = r.room_id",
        "WHERE 1=1"
    ]
    params = []
    if hostel_id:
        sql.append("AND r.hostel_id=%s")
        params.append(hostel_id)
    if min_capacity:
        # filter on capacity
        sql.append("AND r.capacity >= %s")
        params.append(min_capacity)

    sql.append("GROUP BY r.room_id, r.hostel_id, r.room_no, r.capacity")

    if sort == 'occupancy':
        sql.append("ORDER BY current_occupancy DESC")
    else:
        sql.append("ORDER BY r.hostel_id, r.room_no")

    cur.execute("\n".join(sql), tuple(params))
    rooms = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(rooms), 200

@rooms_bp.route('/hostel/<int:hostel_id>', methods=['GET'])
def get_rooms_by_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("""
        SELECT r.room_id, r.hostel_id, r.room_no, r.capacity,
               COALESCE(COUNT(s.student_id), 0) AS current_occupancy
        FROM Room r
        LEFT JOIN Student s ON s.room_id = r.room_id
        WHERE r.hostel_id=%s
        GROUP BY r.room_id, r.hostel_id, r.room_no, r.capacity
        ORDER BY r.room_no
    """, (hostel_id,))
    rooms = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(rooms), 200

@rooms_bp.route('/', methods=['POST'])
def create_room():
    data = request.get_json()
    required = ['hostel_id', 'room_no', 'capacity']
    
    if not data or any(k not in data for k in required):
        return jsonify({"error": "hostel_id, room_no, capacity required"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Room (hostel_id, room_no, capacity)
        VALUES (%s, %s, %s)
    """, (data['hostel_id'], data['room_no'], data['capacity']))
    
    conn.commit()
    room_id = cur.lastrowid
    cur.close()
    conn.close()
    return jsonify({"room_id": room_id}), 201

@rooms_bp.route('/<int:room_id>', methods=['PUT'])
def update_room(room_id):
    data = request.get_json()
    fields = []
    values = []

    for col in ['room_no', 'capacity', 'current_occupancy']:
        if col in data:
            fields.append(f"{col}=%s")
            values.append(data[col])

    if not fields:
        return jsonify({"error": "Nothing to update"}), 400
    
    values.append(room_id)
    
    conn = get_db_connection()
    cur = conn.cursor()
    sql = "UPDATE Room SET " + ", ".join(fields) + " WHERE room_id=%s"
    cur.execute(sql, values)
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "updated"}), 200

@rooms_bp.route('/<int:room_id>', methods=['DELETE'])
def delete_room(room_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM Room WHERE room_id=%s", (room_id,))
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"status": "deleted"}), 200
