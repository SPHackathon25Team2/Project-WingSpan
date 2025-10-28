from flask import Flask, jsonify
from flask_cors import CORS
import os
from services.database_service import get_db_service
from routes.auth import auth_bp
from routes.upload import upload_bp
from routes.gis import gis_bp
from routes.offline_gis import offline_gis_bp
from routes.boundaries import boundaries_bp

def create_app():
    app = Flask(__name__)
    
    # Enable CORS for all routes
    CORS(app, origins=["http://localhost:3000", "http://localhost:3001"])
    
    # Basic configuration
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key')
    app.config['UPLOAD_FOLDER'] = 'data/uploads'
    
    # Create data directories
    os.makedirs('data/uploads', exist_ok=True)
    os.makedirs('data/processed', exist_ok=True)
    
    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(gis_bp)
    app.register_blueprint(offline_gis_bp)
    app.register_blueprint(boundaries_bp, url_prefix='/api/boundaries')
    
    # Basic health check route
    @app.route('/api/health')
    def health_check():
        return jsonify({'status': 'healthy', 'message': 'Wind Farm Analyzer API is running'})
    

    
    # Scottish Power HQ coordinates (from database)
    @app.route('/api/scottish-power-hq')
    def scottish_power_hq():
        db = get_db_service()
        sites = db.get_all_sites()
        hq_site = next((site for site in sites if site['type'] == 'headquarters'), None)
        
        if hq_site:
            return jsonify({
                'name': hq_site['name'],
                'address': hq_site['address'],
                'coordinates': {
                    'lat': hq_site['latitude'],
                    'lng': hq_site['longitude']
                },
                'type': hq_site['type'],
                'description': hq_site['description'],
                'metadata': hq_site['metadata']
            })
        else:
            return jsonify({'error': 'HQ not found'}), 404
    
    # Overview statistics
    @app.route('/api/overview/stats')
    def overview_stats():
        db = get_db_service()
        stats = db.get_overview_stats()
        return jsonify(stats)
    
    # All sites for map
    @app.route('/api/sites')
    def get_sites():
        db = get_db_service()
        sites = db.get_all_sites()
        return jsonify(sites)
    
    # Data uploads summary
    @app.route('/api/data/uploads')
    def data_uploads():
        db = get_db_service()
        uploads = db.get_data_uploads_summary()
        return jsonify(uploads)
    
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='0.0.0.0', port=5000)