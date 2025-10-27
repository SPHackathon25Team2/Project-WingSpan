from dataclasses import dataclass
from datetime import datetime
from typing import Optional, List
import json

@dataclass
class User:
    """User model for the Wind Farm Site Analyzer"""
    
    id: str
    username: str
    email: str
    role: str  # 'analyst', 'engineer', 'manager'
    full_name: Optional[str] = None
    organization: Optional[str] = None
    created_at: Optional[datetime] = None
    last_login: Optional[datetime] = None
    is_active: bool = True
    
    def to_dict(self):
        """Convert user to dictionary for JSON serialization"""
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
            'full_name': self.full_name,
            'organization': self.organization,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None,
            'is_active': self.is_active
        }
    
    def to_json(self):
        """Convert user to JSON string"""
        return json.dumps(self.to_dict())
    
    @classmethod
    def from_dict(cls, data: dict):
        """Create User instance from dictionary"""
        return cls(
            id=data['id'],
            username=data['username'],
            email=data['email'],
            role=data['role'],
            full_name=data.get('full_name'),
            organization=data.get('organization'),
            created_at=datetime.fromisoformat(data['created_at']) if data.get('created_at') else None,
            last_login=datetime.fromisoformat(data['last_login']) if data.get('last_login') else None,
            is_active=data.get('is_active', True)
        )
    
    def has_permission(self, permission: str) -> bool:
        """Check if user has specific permission based on role"""
        role_permissions = {
            'analyst': ['view_data', 'upload_data', 'create_projects'],
            'engineer': ['view_data', 'upload_data', 'create_projects', 'run_analysis', 'generate_reports'],
            'manager': ['view_data', 'upload_data', 'create_projects', 'run_analysis', 'generate_reports', 'manage_users']
        }
        
        return permission in role_permissions.get(self.role, [])
    
    def get_role_display_name(self) -> str:
        """Get human-readable role name"""
        role_names = {
            'analyst': 'Wind Farm Analyst',
            'engineer': 'Wind Farm Engineer', 
            'manager': 'Wind Farm Manager'
        }
        return role_names.get(self.role, self.role.title())

@dataclass
class UserSession:
    """User session model for authentication state"""
    
    user_id: str
    email: str
    role: str
    created_at: datetime
    expires_at: datetime
    
    def is_valid(self) -> bool:
        """Check if session is still valid"""
        return datetime.now() < self.expires_at
    
    def to_dict(self):
        """Convert session to dictionary"""
        return {
            'user_id': self.user_id,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at.isoformat(),
            'expires_at': self.expires_at.isoformat()
        }

class UserValidator:
    """Validation utilities for user data"""
    
    @staticmethod
    def validate_email(email: str) -> bool:
        """Basic email validation"""
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    @staticmethod
    def validate_password(password: str) -> tuple[bool, str]:
        """Validate password strength"""
        if len(password) < 4:  # Simple validation for demo
            return False, "Password must be at least 4 characters long"
        return True, "Password is valid"
    
    @staticmethod
    def validate_role(role: str) -> bool:
        """Validate user role"""
        valid_roles = ['analyst', 'engineer', 'manager']
        return role in valid_roles
    
    @staticmethod
    def validate_user_data(username: str, email: str, password: str, role: str) -> tuple[bool, List[str]]:
        """Validate complete user data"""
        errors = []
        
        if not username or len(username.strip()) < 2:
            errors.append("Username must be at least 2 characters long")
        
        if not UserValidator.validate_email(email):
            errors.append("Invalid email format")
        
        is_valid_password, password_msg = UserValidator.validate_password(password)
        if not is_valid_password:
            errors.append(password_msg)
        
        if not UserValidator.validate_role(role):
            errors.append("Invalid user role")
        
        return len(errors) == 0, errors