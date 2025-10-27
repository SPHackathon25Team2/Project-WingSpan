from flask import Blueprint, request, jsonify, send_file
from services.file_upload_service import get_file_upload_service
from services.database_service import get_database_service
from routes.auth import token_required
import json
import os
from pathlib import Path
from datetime import datetime
import geopandas as gpd
from shapely.geometry import mapping

gis_bp = Blueprint('gis', __name__, url_prefix='/api/gis')
file_service = get_file_upload_service()
db_service = get_database_service()

@gis_bp.route('/vector/<file_id>', methods=['GET'])
@token_required
def get_vector_data(file_id):
    """Serve vector GIS data as GeoJSON"""
    try:
        user_id = request.current_user['id']
        
        # Find the file metadata from database
        files = file_service.get_uploaded_files(user_id=user_id)
        target_file = None
        
        for file_info in files:
            if file_info['file_id'] == file_id:
                target_file = file_info
                break
        
        if not target_file:
            return jsonify({'error': 'File not found'}), 404
        
        file_path = Path(target_file['file_path'])
        
        # Handle different file types
        if target_file['file_type'].lower() == '.shp':
            # Read shapefile
            try:
                gdf = gpd.read_file(file_path)
                
                # Convert to WGS84 if needed
                if gdf.crs and gdf.crs.to_string() != 'EPSG:4326':
                    gdf = gdf.to_crs('EPSG:4326')
                
                # Convert to GeoJSON
                geojson = {
                    "type": "FeatureCollection",
                    "features": []
                }
                
                for idx, row in gdf.iterrows():
                    if row.geometry is not None:
                        feature = {
                            "type": "Feature",
                            "geometry": mapping(row.geometry),
                            "properties": {k: str(v) for k, v in row.items() if k != 'geometry'}
                        }
                        geojson["features"].append(feature)
                
                # Log the plotting activity in database
                db_service.execute_query("""
                    INSERT INTO map_sessions (user_id, layer_id, layer_name, action, timestamp)
                    VALUES (?, ?, ?, 'plotted', ?)
                """, (user_id, file_id, target_file['original_filename'], datetime.now().isoformat()))
                
                return jsonify(geojson)
                
            except Exception as e:
                print(f"Error reading shapefile: {str(e)}")
                return jsonify({'error': f'Error reading shapefile: {str(e)}'}), 500
        
        elif target_file['file_type'].lower() in ['.geojson', '.json']:
            # Read GeoJSON file
            try:
                with open(file_path, 'r') as f:
                    geojson_data = json.load(f)
                
                # Log the plotting activity in database
                db_service.execute_query("""
                    INSERT INTO map_sessions (user_id, layer_id, layer_name, action, timestamp)
                    VALUES (?, ?, ?, 'plotted', ?)
                """, (user_id, file_id, target_file['original_filename'], datetime.now().isoformat()))
                
                return jsonify(geojson_data)
            except Exception as e:
                print(f"Error reading GeoJSON: {str(e)}")
                return jsonify({'error': f'Error reading GeoJSON: {str(e)}'}), 500
        
        else:
            return jsonify({'error': 'Unsupported vector format'}), 400
            
    except Exception as e:
        print(f"Server error in get_vector_data: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@gis_bp.route('/raster/<file_id>', methods=['GET'])
@token_required
def get_raster_data(file_id):
    """Serve raster GIS data"""
    try:
        user_id = request.current_user['id']
        
        # Find the file metadata
        files = file_service.get_uploaded_files(user_id=user_id)
        target_file = None
        
        for file_info in files:
            if file_info['file_id'] == file_id:
                target_file = file_info
                break
        
        if not target_file:
            return jsonify({'error': 'File not found'}), 404
        
        file_path = Path(target_file['file_path'])
        
        if target_file['file_type'].lower() in ['.tif', '.tiff']:
            # For now, return file info - would need proper raster server for production
            return jsonify({
                'type': 'raster',
                'file_id': file_id,
                'file_path': str(file_path),
                'message': 'Raster serving requires GeoServer or similar - showing as placeholder'
            })
        else:
            return jsonify({'error': 'Unsupported raster format'}), 400
            
    except Exception as e:
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@gis_bp.route('/layers', methods=['GET'])
@token_required
def get_user_layers():
    """Get all GIS layers for the current user"""
    try:
        user_id = request.current_user['id']
        files = file_service.get_uploaded_files(user_id=user_id)
        
        layers = []
        for file_info in files:
            layer = {
                'id': file_info['file_id'],
                'name': file_info['original_filename'],
                'category': file_info['category'],
                'type': 'raster' if file_info['file_type'].lower() in ['.tif', '.tiff'] else 'vector',
                'visible': True,  # Default to visible
                'metadata': {
                    'description': file_info.get('description', ''),
                    'tags': file_info.get('tags', []),
                    'uploaded_at': file_info.get('uploaded_at', ''),
                    'file_size_mb': file_info.get('file_size_mb', 0)
                }
            }
            layers.append(layer)
        
        return jsonify({
            'success': True,
            'layers': layers,
            'total': len(layers)
        })
        
    except Exception as e:
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@gis_bp.route('/save-session', methods=['POST'])
@token_required
def save_map_session():
    """Save current map session state to database"""
    try:
        user_id = request.current_user['id']
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No session data provided'}), 400
        
        # Save session to database
        session_data = {
            'user_id': user_id,
            'timestamp': datetime.now().isoformat(),
            'layers': data.get('layers', []),
            'map_center': data.get('map_center'),
            'map_zoom': data.get('map_zoom'),
            'active_base_layer': data.get('active_base_layer')
        }
        
        # Insert or update session in database
        db_service.execute_query("""
            INSERT OR REPLACE INTO user_sessions (user_id, session_data, timestamp)
            VALUES (?, ?, ?)
        """, (user_id, json.dumps(session_data), datetime.now().isoformat()))
        
        # Also log individual layer states
        for layer in data.get('layers', []):
            db_service.execute_query("""
                INSERT INTO map_sessions (user_id, layer_id, layer_name, action, timestamp, visible)
                VALUES (?, ?, ?, 'session_save', ?, ?)
            """, (user_id, layer['id'], layer['name'], datetime.now().isoformat(), layer['visible']))
        
        return jsonify({
            'success': True,
            'message': 'Session saved successfully to database'
        })
        
    except Exception as e:
        print(f"Error saving session: {str(e)}")
        return jsonify({'error': f'Error saving session: {str(e)}'}), 500

@gis_bp.route('/load-session', methods=['GET'])
@token_required
def load_map_session():
    """Load saved map session state from database"""
    try:
        user_id = request.current_user['id']
        
        # Get latest session from database
        result = db_service.execute_query("""
            SELECT session_data, timestamp FROM user_sessions 
            WHERE user_id = ? 
            ORDER BY timestamp DESC 
            LIMIT 1
        """, (user_id,))
        
        if not result:
            return jsonify({
                'success': True,
                'session': None,
                'message': 'No saved session found'
            })
        
        session_data = json.loads(result[0]['session_data'])
        
        return jsonify({
            'success': True,
            'session': session_data
        })
        
    except Exception as e:
        print(f"Error loading session: {str(e)}")
        return jsonify({'error': f'Error loading session: {str(e)}'}), 500

@gis_bp.route('/session-history', methods=['GET'])
@token_required
def get_session_history():
    """Get user's map session history"""
    try:
        user_id = request.current_user['id']
        
        # Get session history from database
        results = db_service.execute_query("""
            SELECT layer_id, layer_name, action, timestamp, visible
            FROM map_sessions 
            WHERE user_id = ? 
            ORDER BY timestamp DESC 
            LIMIT 50
        """, (user_id,))
        
        return jsonify({
            'success': True,
            'history': results or []
        })
        
    except Exception as e:
        return jsonify({'error': f'Error getting session history: {str(e)}'}), 500