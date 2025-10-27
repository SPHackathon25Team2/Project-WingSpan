#!/usr/bin/env python3
"""
Test script for the upload API endpoints
"""

import requests
import json

# Test configuration
BASE_URL = 'http://localhost:5000/api'
TEST_USER = {
    'username': 'testuser',
    'email': 'test@example.com',
    'password': 'testpass123'
}

def test_upload_endpoints():
    """Test the upload API endpoints"""
    
    print("🧪 Testing Upload API Endpoints...")
    
    # First, get an auth token
    print("\n1. Getting authentication token...")
    try:
        # Try to login first
        login_response = requests.post(f'{BASE_URL}/auth/login', json={
            'email': TEST_USER['email'],
            'password': TEST_USER['password']
        })
        
        if login_response.status_code == 200:
            token = login_response.json()['token']
            print(f"✅ Login successful, got token")
        else:
            # Register if login fails
            print("🔄 Login failed, trying to register...")
            register_response = requests.post(f'{BASE_URL}/auth/register', json=TEST_USER)
            
            if register_response.status_code == 201:
                print("✅ Registration successful")
                # Now login
                login_response = requests.post(f'{BASE_URL}/auth/login', json={
                    'email': TEST_USER['email'],
                    'password': TEST_USER['password']
                })
                token = login_response.json()['token']
                print(f"✅ Login successful, got token")
            else:
                print(f"❌ Registration failed: {register_response.text}")
                return
                
    except Exception as e:
        print(f"❌ Auth error: {str(e)}")
        return
    
    # Test getting uploaded files
    print("\n2. Testing GET /api/upload/files...")
    try:
        headers = {'Authorization': f'Bearer {token}'}
        response = requests.get(f'{BASE_URL}/upload/files', headers=headers)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ GET files successful: {data['total']} files found")
            
            # Show some file details
            if data['files']:
                print("📁 Sample files:")
                for file_info in data['files'][:3]:  # Show first 3 files
                    print(f"   - {file_info['original_filename']} ({file_info['category']}) - {file_info['file_size_mb']}MB")
        else:
            print(f"❌ GET files failed: {response.status_code} - {response.text}")
            
    except Exception as e:
        print(f"❌ GET files error: {str(e)}")
    
    # Test getting statistics
    print("\n3. Testing GET /api/upload/statistics...")
    try:
        headers = {'Authorization': f'Bearer {token}'}
        response = requests.get(f'{BASE_URL}/upload/statistics', headers=headers)
        
        if response.status_code == 200:
            stats = response.json()['statistics']
            print(f"✅ GET statistics successful:")
            print(f"   Total files: {stats['total_files']}")
            print(f"   Total size: {stats['total_size_mb']} MB")
            print(f"   Categories: {list(stats['categories'].keys())}")
        else:
            print(f"❌ GET statistics failed: {response.status_code} - {response.text}")
            
    except Exception as e:
        print(f"❌ GET statistics error: {str(e)}")
    
    # Test getting categories
    print("\n4. Testing GET /api/upload/categories...")
    try:
        response = requests.get(f'{BASE_URL}/upload/categories')
        
        if response.status_code == 200:
            categories = response.json()['categories']
            print(f"✅ GET categories successful: {len(categories)} categories")
            for cat_id, cat_info in categories.items():
                print(f"   - {cat_info['name']}: {cat_info['description']}")
        else:
            print(f"❌ GET categories failed: {response.status_code} - {response.text}")
            
    except Exception as e:
        print(f"❌ GET categories error: {str(e)}")
    
    print("\n🎉 Upload API test completed!")

if __name__ == "__main__":
    test_upload_endpoints()