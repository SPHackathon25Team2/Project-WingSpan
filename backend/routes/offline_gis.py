from flask import Blueprint, jsonify, request
from services.offline_gis_service import offline_gis_service
from routes.auth import token_required
import traceback

offline_gis_bp = Blueprint('offline_gis', __name__, url_prefix='/api/offline-gis')

@offline_gis_bp.route('/layers', methods=['GET'])
@token_required
def get_all_layers():
    """Get all available GIS layers from uploaded files"""
    try:
        user_id = request.current_user['id']
        # For MVP, get all layers regardless of user (can be filtered later)
        layers = offline_gis_service.get_all_layers(user_id=None)
        return jsonify({
            'success': True,
            'layers': layers,
            'count': len(layers)
        })
    except Exception as e:
        print(f"❌ Error getting layers: {e}")
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@offline_gis_bp.route('/layer/<layer_id>/geojson', methods=['GET'])
@token_required
def get_layer_geojson(layer_id):
    """Get GeoJSON data for a specific layer"""
    try:
        user_id = request.current_user['id']
        # For MVP, allow access to all layers
        geojson = offline_gis_service.get_layer_geojson(layer_id, user_id=None)
        if geojson is None:
            return jsonify({
                'success': False,
                'error': 'Layer not found or could not be processed'
            }), 404
        
        return jsonify({
            'success': True,
            'geojson': geojson,
            'features_count': len(geojson.get('features', []))
        })
    except Exception as e:
        print(f"❌ Error getting layer GeoJSON: {e}")
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@offline_gis_bp.route('/categories', methods=['GET'])
@token_required
def get_categories_summary():
    """Get summary of all categories and their layers"""
    try:
        user_id = request.current_user['id']
        # For MVP, get all categories regardless of user
        summary = offline_gis_service.get_categories_summary(user_id=None)
        return jsonify({
            'success': True,
            'categories': summary
        })
    except Exception as e:
        print(f"❌ Error getting categories: {e}")
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@offline_gis_bp.route('/test', methods=['GET'])
def test_offline_gis():
    """Test endpoint to verify offline GIS service"""
    try:
        layers = offline_gis_service.get_all_layers()
        categories = offline_gis_service.get_categories_summary()
        
        return jsonify({
            'success': True,
            'message': 'Offline GIS service working',
            'layers_count': len(layers),
            'categories_count': len(categories),
            'sample_layers': layers[:3] if layers else []
        })
    except Exception as e:
        print(f"❌ Error in test: {e}")
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500