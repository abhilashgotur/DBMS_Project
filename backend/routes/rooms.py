from flask import Blueprint, request, jsonify
from db_config import get_db_connection

rooms_bp = Blueprint('rooms_bp', __name__, url_prefix='/api/rooms')

@rooms_bp.route('/', methods=['GET'])
def get_all_rooms():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Room")
    rooms = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(rooms), 200

@rooms_bp.route('/hostel/<int:hostel_id>', methods=['GET'])
def get_rooms_by_hostel(hostel_id):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Room WHERE hostel_id=%s", (hostel_id,))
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

    for col in ['room_no', 'capacity']:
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
