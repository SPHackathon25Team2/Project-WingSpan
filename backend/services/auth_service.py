from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import jwt
import os
from models.user import User, UserSession, UserValidator
from services.database_service import get_db_service

class AuthService:
    """Authentication service for user login/logout and session management"""
    
    def __init__(self):
        self.db = get_db_service()
        # Use environment variable or default secret for JWT
        self.jwt_secret = os.getenv('JWT_SECRET', 'wingspan-demo-secret-key-change-in-production')
        self.jwt_algorithm = 'HS256'
        self.session_duration = timedelta(hours=24)  # 24 hour sessions
    
    def authenticate(self, email: str, password: str) -> tuple[bool, Optional[Dict[str, Any]], Optional[str]]:
        """
        Authenticate user with email and password
        Returns: (success, user_data, error_message)
        """
        try:
            # Validate input
            if not email or not password:
                return False, None, "Email and password are required"
            
            if not UserValidator.validate_email(email):
                return False, None, "Invalid email format"
            
            # Authenticate with database
            user_data = self.db.authenticate_user(email, password)
            
            if not user_data:
                return False, None, "Invalid email or password"
            
            # Generate JWT token
            token = self._generate_jwt_token(user_data)
            
            # Add token to user data
            user_data['token'] = token
            
            return True, user_data, None
            
        except Exception as e:
            return False, None, f"Authentication error: {str(e)}"
    
    def verify_token(self, token: str) -> tuple[bool, Optional[Dict[str, Any]], Optional[str]]:
        """
        Verify JWT token and return user data
        Returns: (success, user_data, error_message)
        """
        try:
            # Decode JWT token
            payload = jwt.decode(token, self.jwt_secret, algorithms=[self.jwt_algorithm])
            
            # Check expiration
            exp_timestamp = payload.get('exp')
            if exp_timestamp and datetime.fromtimestamp(exp_timestamp) < datetime.now():
                return False, None, "Token has expired"
            
            # Get user from database
            user_id = payload.get('user_id')
            if not user_id:
                return False, None, "Invalid token format"
            
            user_data = self.db.get_user_by_id(user_id)
            if not user_data:
                return False, None, "User not found"
            
            return True, user_data, None
            
        except jwt.ExpiredSignatureError:
            return False, None, "Token has expired"
        except jwt.InvalidTokenError:
            return False, None, "Invalid token"
        except Exception as e:
            return False, None, f"Token verification error: {str(e)}"
    
    def _generate_jwt_token(self, user_data: Dict[str, Any]) -> str:
        """Generate JWT token for authenticated user"""
        now = datetime.now()
        exp_time = now + self.session_duration
        
        payload = {
            'user_id': user_data['id'],
            'email': user_data['email'],
            'role': user_data['role'],
            'iat': now.timestamp(),
            'exp': exp_time.timestamp()
        }
        
        return jwt.encode(payload, self.jwt_secret, algorithm=self.jwt_algorithm)
    
    def create_user(self, username: str, email: str, password: str, role: str, 
                   full_name: str = None, organization: str = None) -> tuple[bool, Optional[str], Optional[str]]:
        """
        Create a new user account
        Returns: (success, user_id, error_message)
        """
        try:
            # Validate user data
            is_valid, errors = UserValidator.validate_user_data(username, email, password, role)
            if not is_valid:
                return False, None, "; ".join(errors)
            
            # Create user in database
            user_id = self.db.create_user(username, email, password, role, full_name, organization)
            
            if not user_id:
                return False, None, "Email already exists or database error"
            
            return True, user_id, None
            
        except Exception as e:
            return False, None, f"User creation error: {str(e)}"
    
    def get_user_profile(self, user_id: str) -> tuple[bool, Optional[Dict[str, Any]], Optional[str]]:
        """
        Get user profile data
        Returns: (success, user_data, error_message)
        """
        try:
            user_data = self.db.get_user_by_id(user_id)
            if not user_data:
                return False, None, "User not found"
            
            # Get user projects
            projects = self.db.get_user_projects(user_id)
            user_data['projects'] = projects
            
            return True, user_data, None
            
        except Exception as e:
            return False, None, f"Profile retrieval error: {str(e)}"
    
    def refresh_token(self, token: str) -> tuple[bool, Optional[str], Optional[str]]:
        """
        Refresh JWT token if it's still valid
        Returns: (success, new_token, error_message)
        """
        try:
            # Verify current token
            is_valid, user_data, error = self.verify_token(token)
            if not is_valid:
                return False, None, error
            
            # Generate new token
            new_token = self._generate_jwt_token(user_data)
            
            return True, new_token, None
            
        except Exception as e:
            return False, None, f"Token refresh error: {str(e)}"
    
    def logout(self, token: str) -> tuple[bool, Optional[str]]:
        """
        Logout user (in a full implementation, this would blacklist the token)
        Returns: (success, error_message)
        """
        try:
            # For now, just verify the token exists
            is_valid, _, error = self.verify_token(token)
            if not is_valid:
                return False, error
            
            # In a production system, you would:
            # 1. Add token to blacklist/revocation list
            # 2. Clear any server-side session data
            # 3. Log the logout event
            
            return True, None
            
        except Exception as e:
            return False, f"Logout error: {str(e)}"

# Global auth service instance
auth_service = None

def get_auth_service():
    """Get or create authentication service instance"""
    global auth_service
    if auth_service is None:
        auth_service = AuthService()
    return auth_service