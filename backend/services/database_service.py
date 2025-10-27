import sqlite3
import os
from datetime import datetime
import json
import hashlib
import uuid

class DatabaseService:
    def __init__(self, db_path='data/wingspan.db'):
        self.db_path = db_path
        # Ensure data directory exists
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row  # Enable column access by name
        self.initialize_database()
    
    def initialize_database(self):
        """Initialize database with required tables and seed data"""
        
        # Create users table
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL,
                full_name TEXT,
                organization TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP,
                is_active BOOLEAN DEFAULT 1
            )
        """)
        
        # Create sites table for locations (HQ, wind farms, etc.)
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS sites (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                type TEXT NOT NULL, -- 'headquarters', 'wind_farm', 'proposed_site'
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                address TEXT,
                description TEXT,
                capacity_mw REAL,
                status TEXT, -- 'operational', 'construction', 'planning', 'proposed'
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_by TEXT,
                metadata TEXT
            )
        """)
        
        # Create projects table for user analysis sessions
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT,
                region TEXT,
                status TEXT DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        
        # Create data_uploads table to track uploaded files
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS data_uploads (
                id TEXT PRIMARY KEY,
                project_id TEXT,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                file_size INTEGER,
                upload_status TEXT DEFAULT 'pending',
                processing_status TEXT DEFAULT 'pending',
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                processed_at TIMESTAMP,
                error_message TEXT,
                FOREIGN KEY (project_id) REFERENCES projects(id)
            )
        """)
        
        # Create user_sessions table to track map sessions
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS user_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                session_data TEXT NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        
        # Create map_sessions table to track individual layer actions
        self.conn.execute("""
            CREATE TABLE IF NOT EXISTS map_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                layer_id TEXT NOT NULL,
                layer_name TEXT NOT NULL,
                action TEXT NOT NULL, -- 'plotted', 'hidden', 'removed', 'session_save'
                visible BOOLEAN DEFAULT 1,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        
        # Insert seed data
        self.insert_seed_data()
        
        # Commit changes
        self.conn.commit()
    
    def insert_seed_data(self):
        """Insert initial dummy user and Scottish Power HQ data"""
        
        # Check if seed data already exists
        user_count = self.conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        site_count = self.conn.execute("SELECT COUNT(*) FROM sites").fetchone()[0]
        
        if user_count == 0:
            # Insert dummy users
            dummy_users = [
                {
                    'id': str(uuid.uuid4()),
                    'username': 'dummy_user',
                    'email': 'dummy@gmail.com',
                    'password': '1234',
                    'role': 'analyst',
                    'full_name': 'Demo User',
                    'organization': 'Demo Organization'
                },
                {
                    'id': str(uuid.uuid4()),
                    'username': 'hchandran',
                    'email': 'hchandran@spenergynetwork.co.uk',
                    'password': '1234',
                    'role': 'engineer',
                    'full_name': 'H. Chandran',
                    'organization': 'SP Energy Networks'
                }
            ]
            
            for user in dummy_users:
                password_hash = self._hash_password(user['password'])
                self.conn.execute("""
                    INSERT INTO users (id, username, email, password_hash, role, full_name, 
                                     organization, created_at, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, [
                    user['id'],
                    user['username'],
                    user['email'],
                    password_hash,
                    user['role'],
                    user['full_name'],
                    user['organization'],
                    datetime.now(),
                    True
                ])
                
                # Create default project for each user
                project_id = str(uuid.uuid4())
                self.conn.execute("""
                    INSERT INTO projects (id, user_id, name, description, region, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, [
                    project_id,
                    user['id'],
                    f"Scotland Wind Farm Analysis - {user['full_name']}",
                    f"Initial analysis project for {user['full_name']}",
                    'Scotland',
                    datetime.now()
                ])
        
        if site_count == 0:
            # Insert Scottish Power HQ
            hq_metadata = {
                'building_type': 'corporate_headquarters',
                'floors': 20,
                'employees': 1200,
                'established': 1990,
                'departments': ['Engineering', 'Operations', 'Finance', 'Legal', 'HR']
            }
            
            self.conn.execute("""
                INSERT INTO sites (id, name, type, latitude, longitude, address, description, 
                                 status, created_at, created_by, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, [
                'site_hq_001',
                'Scottish Power HQ',
                'headquarters',
                55.8642,
                -4.2518,
                '320 St Vincent St, Glasgow G2 5AD, Scotland',
                'Scottish Power Corporate Headquarters in Glasgow city center',
                'operational',
                datetime.now(),
                'user_001',
                json.dumps(hq_metadata)
            ])
            
            # Commit the changes
            self.conn.commit()
    
    def get_overview_stats(self):
        """Get overview statistics for the dashboard"""
        stats = {}
        
        # Total sites
        stats['total_sites'] = self.conn.execute("SELECT COUNT(*) FROM sites").fetchone()[0]
        
        # Sites by type
        site_types = self.conn.execute("""
            SELECT type, COUNT(*) as count 
            FROM sites 
            GROUP BY type
        """).fetchall()
        stats['sites_by_type'] = {row[0]: row[1] for row in site_types}
        
        # Recent uploads
        stats['recent_uploads'] = self.conn.execute("""
            SELECT COUNT(*) 
            FROM data_uploads 
            WHERE uploaded_at >= date('now', '-7 days')
        """).fetchone()[0]
        
        # Active projects
        stats['active_projects'] = self.conn.execute("""
            SELECT COUNT(*) 
            FROM projects 
            WHERE status = 'active'
        """).fetchone()[0]
        
        return stats
    
    def get_all_sites(self):
        """Get all sites for map display"""
        sites = self.conn.execute("""
            SELECT id, name, type, latitude, longitude, address, description, 
                   capacity_mw, status, created_at, metadata
            FROM sites
            ORDER BY created_at DESC
        """).fetchall()
        
        return [
            {
                'id': row[0],
                'name': row[1],
                'type': row[2],
                'latitude': row[3],
                'longitude': row[4],
                'address': row[5],
                'description': row[6],
                'capacity_mw': row[7],
                'status': row[8],
                'created_at': row[9] if row[9] else None,
                'metadata': json.loads(row[10]) if row[10] else {}
            }
            for row in sites
        ]
    
    def get_data_uploads_summary(self):
        """Get summary of data uploads for the data panel"""
        uploads = self.conn.execute("""
            SELECT filename, file_type, upload_status, processing_status, 
                   uploaded_at, file_size
            FROM data_uploads
            ORDER BY uploaded_at DESC
            LIMIT 10
        """).fetchall()
        
        return [
            {
                'filename': row[0],
                'file_type': row[1],
                'upload_status': row[2],
                'processing_status': row[3],
                'uploaded_at': row[4] if row[4] else None,
                'file_size': row[5]
            }
            for row in uploads
        ]
    
    def _hash_password(self, password):
        """Hash password using SHA-256 (simple implementation for demo)"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def authenticate_user(self, email, password):
        """Authenticate user with email and password"""
        password_hash = self._hash_password(password)
        
        user = self.conn.execute("""
            SELECT id, username, email, role, full_name, organization, last_login, is_active
            FROM users 
            WHERE email = ? AND password_hash = ? AND is_active = 1
        """, [email, password_hash]).fetchone()
        
        if user:
            # Update last login
            self.conn.execute("""
                UPDATE users SET last_login = ? WHERE id = ?
            """, [datetime.now(), user[0]])
            self.conn.commit()
            
            return {
                'id': user[0],
                'username': user[1],
                'email': user[2],
                'role': user[3],
                'full_name': user[4],
                'organization': user[5],
                'last_login': user[6] if user[6] else None,
                'is_active': bool(user[7])
            }
        return None
    
    def get_user_by_id(self, user_id):
        """Get user by ID"""
        user = self.conn.execute("""
            SELECT id, username, email, role, full_name, organization, created_at, last_login, is_active
            FROM users 
            WHERE id = ? AND is_active = 1
        """, [user_id]).fetchone()
        
        if user:
            return {
                'id': user[0],
                'username': user[1],
                'email': user[2],
                'role': user[3],
                'full_name': user[4],
                'organization': user[5],
                'created_at': user[6] if user[6] else None,
                'last_login': user[7] if user[7] else None,
                'is_active': bool(user[8])
            }
        return None
    
    def get_user_projects(self, user_id):
        """Get all projects for a user"""
        projects = self.conn.execute("""
            SELECT id, name, description, region, status, created_at, updated_at
            FROM projects 
            WHERE user_id = ?
            ORDER BY updated_at DESC
        """, [user_id]).fetchall()
        
        return [
            {
                'id': row[0],
                'name': row[1],
                'description': row[2],
                'region': row[3],
                'status': row[4],
                'created_at': row[5] if row[5] else None,
                'updated_at': row[6] if row[6] else None
            }
            for row in projects
        ]
    
    def create_user(self, username, email, password, role, full_name=None, organization=None):
        """Create a new user"""
        user_id = str(uuid.uuid4())
        password_hash = self._hash_password(password)
        
        try:
            self.conn.execute("""
                INSERT INTO users (id, username, email, password_hash, role, full_name, 
                                 organization, created_at, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, [
                user_id,
                username,
                email,
                password_hash,
                role,
                full_name,
                organization,
                datetime.now(),
                True
            ])
            self.conn.commit()
            return user_id
        except sqlite3.IntegrityError:
            return None  # Email already exists
    
    def execute_query(self, query, params=None):
        """Execute a query and return results"""
        try:
            if params:
                cursor = self.conn.execute(query, params)
            else:
                cursor = self.conn.execute(query)
            
            # If it's a SELECT query, return results
            if query.strip().upper().startswith('SELECT'):
                results = cursor.fetchall()
                return [dict(row) for row in results]
            else:
                # For INSERT, UPDATE, DELETE, commit and return affected rows
                self.conn.commit()
                return cursor.rowcount
        except Exception as e:
            print(f"Database error: {str(e)}")
            return None
    
    def close(self):
        """Close database connection"""
        if self.conn:
            self.conn.close()

# Global database instance
db_service = None

def get_database_service():
    """Get or create database service instance"""
    global db_service
    if db_service is None:
        db_service = DatabaseService()
    return db_service

def get_db_service():
    """Alias for backward compatibility"""
    return get_database_service()