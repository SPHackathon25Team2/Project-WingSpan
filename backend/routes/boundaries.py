from flask import Blueprint, jsonify, request
import json
import os
from functools import lru_cache
from services.site_filtering_service import site_filtering_service
from services.database_service import get_db_service

boundaries_bp = Blueprint('boundaries', __name__)

@lru_cache(maxsize=1)
def load_boundaries_geojson():
    """Load and cache the Scottish boundaries GeoJSON data."""
    try:
        geojson_path = "data/scottish_boundaries.geojson"
        
        if not os.path.exists(geojson_path):
            # Try to generate it from CSV if it doesn't exist
            from utils.csv_to_geojson import convert_scottish_boundaries_to_geojson, save_geojson_file
            csv_path = "data/Scottish_Region_Boundaries.csv"
            
            if os.path.exists(csv_path):
                print("🔄 Generating GeoJSON from CSV...")
                geojson_data = convert_scottish_boundaries_to_geojson(csv_path)
                save_geojson_file(geojson_data, geojson_path)
            else:
                raise FileNotFoundError("Neither GeoJSON nor CSV boundary files found")
        
        with open(geojson_path, 'r') as f:
            return json.load(f)
            
    except Exception as e:
        print(f"❌ Error loading boundaries: {str(e)}")
        return None

@boundaries_bp.route('/geojson', methods=['GET'])
def get_boundaries_geojson():
    """Get Scottish district boundaries as GeoJSON."""
    try:
        geojson_data = load_boundaries_geojson()
        
        if geojson_data is None:
            return jsonify({
                'success': False,
                'error': 'Failed to load boundary data'
            }), 500
        
        return jsonify({
            'success': True,
            'data': geojson_data,
            'districts_count': len(geojson_data.get('features', []))
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@boundaries_bp.route('/districts', methods=['GET'])
def get_districts_list():
    """Get list of available districts."""
    try:
        geojson_data = load_boundaries_geojson()
        
        if geojson_data is None:
            return jsonify({
                'success': False,
                'error': 'Failed to load boundary data'
            }), 500
        
        districts = []
        for feature in geojson_data.get('features', []):
            props = feature.get('properties', {})
            districts.append({
                'id': props.get('id'),
                'name': props.get('name'),
                'area': props.get('area'),
                'center': {
                    'lng': props.get('center_lng'),
                    'lat': props.get('center_lat')
                }
            })
        
        return jsonify({
            'success': True,
            'districts': districts,
            'count': len(districts)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@boundaries_bp.route('/district/<district_id>', methods=['GET'])
def get_district_info(district_id):
    """Get information for a specific district."""
    try:
        geojson_data = load_boundaries_geojson()
        
        if geojson_data is None:
            return jsonify({
                'success': False,
                'error': 'Failed to load boundary data'
            }), 500
        
        # Find the district
        for feature in geojson_data.get('features', []):
            props = feature.get('properties', {})
            if props.get('id') == district_id:
                return jsonify({
                    'success': True,
                    'district': {
                        'id': props.get('id'),
                        'name': props.get('name'),
                        'area': props.get('area'),
                        'perimeter': props.get('perimeter'),
                        'center': {
                            'lng': props.get('center_lng'),
                            'lat': props.get('center_lat')
                        },
                        'geometry': feature.get('geometry')
                    }
                })
        
        return jsonify({
            'success': False,
            'error': f'District {district_id} not found'
        }), 404
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@boundaries_bp.route('/district/<district_id>/sites', methods=['GET'])
def get_district_sites(district_id):
    """Get top 3 wind farm sites within a specific district."""
    try:
        # Get limit from query params (default 3)
        limit = int(request.args.get('limit', 3))
        
        # Get all sites from database
        db = get_db_service()
        all_sites = db.get_all_sites()
        
        if not all_sites:
            return jsonify({
                'success': False,
                'error': 'No sites available'
            }), 404
        
        # Filter and rank sites by district
        filtered_sites = site_filtering_service.filter_and_rank_sites(all_sites, district_id, limit)
        
        # Get district info
        district_info = site_filtering_service.get_district_info(district_id)
        
        return jsonify({
            'success': True,
            'district': district_info,
            'sites': filtered_sites,
            'count': len(filtered_sites),
            'total_sites_checked': len(all_sites)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500