from flask import Blueprint, request, jsonify
from services.auth_service import get_auth_service
from functools import wraps
import jwt

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
auth_service = get_auth_service()

def token_required(f):
    """Decorator to require valid JWT token for protected routes"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Check for token in Authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(" ")[1]  # Bearer <token>
            except IndexError:
                return jsonify({'error': 'Invalid token format'}), 401
        
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        # Verify token
        success, user_data, error = auth_service.verify_token(token)
        if not success:
            return jsonify({'error': error}), 401
        
        # Add user data to request context
        request.current_user = user_data
        return f(*args, **kwargs)
    
    return decorated

@auth_bp.route('/login', methods=['POST'])
def login():
    """User login endpoint"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400
        
        # Authenticate user
        success, user_data, error = auth_service.authenticate(email, password)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Login successful',
                'user': {
                    'id': user_data['id'],
                    'username': user_data['username'],
                    'email': user_data['email'],
                    'role': user_data['role'],
                    'full_name': user_data['full_name'],
                    'organization': user_data['organization']
                },
                'token': user_data['token']
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': error
            }), 401
            
    except Exception as e:
        return jsonify({'error': f'Login error: {str(e)}'}), 500

@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout():
    """User logout endpoint"""
    try:
        # Get token from Authorization header
        auth_header = request.headers.get('Authorization', '')
        token = auth_header.split(" ")[1] if auth_header.startswith('Bearer ') else None
        
        if not token:
            return jsonify({'error': 'No token provided'}), 400
        
        # Logout user
        success, error = auth_service.logout(token)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Logout successful'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': error
            }), 400
            
    except Exception as e:
        return jsonify({'error': f'Logout error: {str(e)}'}), 500

@auth_bp.route('/profile', methods=['GET'])
@token_required
def get_profile():
    """Get user profile endpoint"""
    try:
        user_id = request.current_user['id']
        
        # Get user profile with projects
        success, profile_data, error = auth_service.get_user_profile(user_id)
        
        if success:
            return jsonify({
                'success': True,
                'user': profile_data
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': error
            }), 404
            
    except Exception as e:
        return jsonify({'error': f'Profile error: {str(e)}'}), 500

@auth_bp.route('/refresh', methods=['POST'])
@token_required
def refresh_token():
    """Refresh JWT token endpoint"""
    try:
        # Get current token from Authorization header
        auth_header = request.headers.get('Authorization', '')
        current_token = auth_header.split(" ")[1] if auth_header.startswith('Bearer ') else None
        
        if not current_token:
            return jsonify({'error': 'No token provided'}), 400
        
        # Refresh token
        success, new_token, error = auth_service.refresh_token(current_token)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Token refreshed successfully',
                'token': new_token
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': error
            }), 401
            
    except Exception as e:
        return jsonify({'error': f'Token refresh error: {str(e)}'}), 500

@auth_bp.route('/verify', methods=['GET'])
@token_required
def verify_token():
    """Verify token endpoint - returns user data if token is valid"""
    try:
        return jsonify({
            'success': True,
            'message': 'Token is valid',
            'user': {
                'id': request.current_user['id'],
                'username': request.current_user['username'],
                'email': request.current_user['email'],
                'role': request.current_user['role'],
                'full_name': request.current_user['full_name'],
                'organization': request.current_user['organization']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': f'Token verification error: {str(e)}'}), 500

@auth_bp.route('/register', methods=['POST'])
def register():
    """User registration endpoint (for future use)"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        role = data.get('role', 'analyst')
        full_name = data.get('full_name', '').strip()
        organization = data.get('organization', '').strip()
        
        # Create user
        success, user_id, error = auth_service.create_user(
            username, email, password, role, full_name, organization
        )
        
        if success:
            return jsonify({
                'success': True,
                'message': 'User created successfully',
                'user_id': user_id
            }), 201
        else:
            return jsonify({
                'success': False,
                'error': error
            }), 400
            
    except Exception as e:
        return jsonify({'error': f'Registration error: {str(e)}'}), 500