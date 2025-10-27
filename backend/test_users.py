#!/usr/bin/env python3
"""
Test script to verify user authentication and database setup
"""

import sys
import os
sys.path.append(os.path.dirname(__file__))

from services.auth_service import get_auth_service
from services.database_service import get_db_service

def test_user_authentication():
    """Test authentication for both dummy users"""
    auth = get_auth_service()
    
    test_users = [
        ('dummy@gmail.com', '1234'),
        ('hchandran@spenergynetwork.co.uk', '1234')
    ]
    
    print("=== User Authentication Test ===")
    
    for email, password in test_users:
        print(f"\nTesting user: {email}")
        success, user_data, error = auth.authenticate(email, password)
        
        if success:
            print(f"✅ Authentication successful")
            print(f"   - ID: {user_data['id']}")
            print(f"   - Username: {user_data['username']}")
            print(f"   - Role: {user_data['role']}")
            print(f"   - Full Name: {user_data['full_name']}")
            print(f"   - Organization: {user_data['organization']}")
            print(f"   - Token: {'Generated' if user_data.get('token') else 'Missing'}")
            
            # Test getting user profile
            profile_success, profile_data, profile_error = auth.get_user_profile(user_data['id'])
            if profile_success:
                print(f"   - Projects: {len(profile_data['projects'])} found")
                for project in profile_data['projects']:
                    print(f"     * {project['name']} ({project['region']})")
            else:
                print(f"   - Profile Error: {profile_error}")
        else:
            print(f"❌ Authentication failed: {error}")

def test_database_contents():
    """Test database contents"""
    db = get_db_service()
    
    print("\n=== Database Contents ===")
    
    # Test users
    users = db.conn.execute("SELECT email, role, full_name, organization FROM users").fetchall()
    print(f"\nUsers in database: {len(users)}")
    for user in users:
        print(f"  - {user[0]} ({user[1]}) - {user[2]} @ {user[3]}")
    
    # Test projects
    projects = db.conn.execute("SELECT name, region, user_id FROM projects").fetchall()
    print(f"\nProjects in database: {len(projects)}")
    for project in projects:
        print(f"  - {project[0]} ({project[1]}) - User: {project[2]}")
    
    # Test sites
    sites = db.conn.execute("SELECT name, type, latitude, longitude FROM sites").fetchall()
    print(f"\nSites in database: {len(sites)}")
    for site in sites:
        print(f"  - {site[0]} ({site[1]}) - {site[2]}, {site[3]}")

def test_invalid_authentication():
    """Test invalid authentication scenarios"""
    auth = get_auth_service()
    
    print("\n=== Invalid Authentication Tests ===")
    
    test_cases = [
        ('dummy@gmail.com', 'wrong_password', 'Wrong password'),
        ('nonexistent@email.com', '1234', 'Non-existent user'),
        ('', '1234', 'Empty email'),
        ('dummy@gmail.com', '', 'Empty password'),
        ('invalid-email', '1234', 'Invalid email format')
    ]
    
    for email, password, description in test_cases:
        success, user_data, error = auth.authenticate(email, password)
        if not success:
            print(f"✅ {description}: {error}")
        else:
            print(f"❌ {description}: Should have failed but succeeded")

if __name__ == "__main__":
    try:
        test_user_authentication()
        test_database_contents()
        test_invalid_authentication()
        print("\n=== All Tests Completed ===")
    except Exception as e:
        print(f"Test error: {e}")
        import traceback
        traceback.print_exc()