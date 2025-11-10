# backend/app.py
from flask import Flask, jsonify
from flask_cors import CORS
from routes.students import students_bp
from routes.hostel import hostel_bp
from routes.rooms import rooms_bp
from routes.warden import warden_bp
from routes.staff import staff_bp
from routes.visitor import visitor_bp
from routes.fee import fee_bp

def create_app():
    app = Flask(__name__)
    # Enable CORS for frontend (adjust origins if needed)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    # register blueprints
    app.register_blueprint(students_bp)
    app.register_blueprint(hostel_bp)
    app.register_blueprint(rooms_bp)
    app.register_blueprint(warden_bp)
    app.register_blueprint(staff_bp)
    app.register_blueprint(visitor_bp)
    app.register_blueprint(fee_bp)

    @app.route('/')
    def index():
        return jsonify({"status":"ok", "message":"Hostel backend running"})

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True)
