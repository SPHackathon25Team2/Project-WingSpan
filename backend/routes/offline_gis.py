from flask import Blueprint, jsonify, request
from services.offline_gis_service import offline_gis_service
import traceback

offline_gis_bp = Blueprint('offline_gis', __name__, url_prefix='/api/offline-gis')

@offline_gis_bp.route('/layers', methods=['GET'])
def get_all_layers():
    """Get all available offline GIS layers"""
    try:
        layers = offline_gis_service.get_all_layers()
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
def get_layer_geojson(layer_id):
    """Get GeoJSON data for a specific layer"""
    try:
        geojson = offline_gis_service.get_layer_geojson(layer_id)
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
def get_categories_summary():
    """Get summary of all categories and their layers"""
    try:
        summary = offline_gis_service.get_categories_summary()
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