from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from services.file_upload_service import get_file_upload_service
from routes.auth import token_required
import json

upload_bp = Blueprint('upload', __name__, url_prefix='/api/upload')
file_service = get_file_upload_service()

@upload_bp.route('/files', methods=['POST'])
@token_required
def upload_files():
    """Upload multiple GIS data files"""
    try:
        if 'files' not in request.files:
            return jsonify({'error': 'No files provided'}), 400
        
        files = request.files.getlist('files')
        if not files or all(f.filename == '' for f in files):
            return jsonify({'error': 'No files selected'}), 400
        
        # Get additional metadata
        description = request.form.get('description', '')
        tags_str = request.form.get('tags', '')
        tags = [tag.strip() for tag in tags_str.split(',') if tag.strip()] if tags_str else []
        
        user_id = request.current_user['id']
        uploaded_files = []
        errors = []
        
        for file in files:
            if file.filename == '':
                continue
                
            try:
                # Read file data
                file_data = file.read()
                
                # Save file
                metadata = file_service.save_uploaded_file(
                    file_data=file_data,
                    original_filename=secure_filename(file.filename),
                    user_id=user_id,
                    description=description,
                    tags=tags
                )
                
                uploaded_files.append(metadata)
                
            except Exception as e:
                errors.append({
                    'filename': file.filename,
                    'error': str(e)
                })
        
        if not uploaded_files and errors:
            return jsonify({
                'success': False,
                'error': 'All files failed to upload',
                'errors': errors
            }), 400
        
        return jsonify({
            'success': True,
            'message': f'Successfully uploaded {len(uploaded_files)} file(s)',
            'uploaded_files': uploaded_files,
            'errors': errors if errors else None
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Upload error: {str(e)}'}), 500

@upload_bp.route('/files', methods=['GET'])
@token_required
def get_files():
    """Get list of uploaded files"""
    try:
        user_id = request.current_user['id']
        category = request.args.get('category')
        
        files = file_service.get_uploaded_files(user_id=user_id, category=category)
        
        return jsonify({
            'success': True,
            'files': files,
            'total': len(files)
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Error retrieving files: {str(e)}'}), 500

@upload_bp.route('/files/<file_id>', methods=['DELETE'])
@token_required
def delete_file(file_id):
    """Delete uploaded file"""
    try:
        user_id = request.current_user['id']
        
        success = file_service.delete_file(file_id, user_id)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'File deleted successfully'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'File not found or access denied'
            }), 404
            
    except Exception as e:
        return jsonify({'error': f'Delete error: {str(e)}'}), 500

@upload_bp.route('/files/<file_id>', methods=['PUT'])
@token_required
def update_file_metadata(file_id):
    """Update file metadata"""
    try:
        user_id = request.current_user['id']
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        description = data.get('description')
        tags = data.get('tags', [])
        
        success = file_service.update_file_metadata(
            file_id=file_id,
            user_id=user_id,
            description=description,
            tags=tags
        )
        
        if success:
            return jsonify({
                'success': True,
                'message': 'File metadata updated successfully'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'File not found or access denied'
            }), 404
            
    except Exception as e:
        return jsonify({'error': f'Update error: {str(e)}'}), 500

@upload_bp.route('/statistics', methods=['GET'])
@token_required
def get_upload_statistics():
    """Get upload statistics"""
    try:
        stats = file_service.get_file_statistics()
        
        return jsonify({
            'success': True,
            'statistics': stats
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Statistics error: {str(e)}'}), 500

@upload_bp.route('/categories', methods=['GET'])
def get_categories():
    """Get available file categories"""
    try:
        categories = {
            'wind_data': {
                'name': 'Wind Data',
                'description': 'Wind speed, direction, and resource data',
                'keywords': ['wind', 'speed', 'direction', 'resource', 'turbine']
            },
            'environmental': {
                'name': 'Environmental', 
                'description': 'Protected areas, habitats, and wildlife data',
                'keywords': ['protected', 'habitat', 'wildlife', 'conservation', 'natura']
            },
            'infrastructure': {
                'name': 'Infrastructure',
                'description': 'Grid, transmission, and access infrastructure',
                'keywords': ['grid', 'transmission', 'substation', 'road', 'access']
            },
            'terrain': {
                'name': 'Terrain',
                'description': 'Elevation, slope, and topography data',
                'keywords': ['elevation', 'slope', 'dem', 'contour', 'topography']
            },
            'boundaries': {
                'name': 'Boundaries',
                'description': 'Administrative and regional boundaries',
                'keywords': ['boundary', 'administrative', 'council', 'region', 'district']
            },
            'constraints': {
                'name': 'Constraints',
                'description': 'Exclusion zones and development constraints',
                'keywords': ['constraint', 'exclusion', 'buffer', 'setback', 'restriction']
            },
            'general': {
                'name': 'General',
                'description': 'Other GIS data files',
                'keywords': []
            }
        }
        
        return jsonify({
            'success': True,
            'categories': categories
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Categories error: {str(e)}'}), 500

@upload_bp.route('/repair-metadata', methods=['POST'])
@token_required
def repair_metadata():
    """Repair missing original_filename fields in metadata files"""
    try:
        result = file_service.repair_metadata_filenames()
        
        return jsonify({
            'success': True,
            'result': result
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Repair error: {str(e)}'}), 500