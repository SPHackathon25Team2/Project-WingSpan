#!/usr/bin/env python3
"""
Test script for GIS API endpoints
"""

import requests
import json

# Configuration
BASE_URL = 'http://localhost:5000'
TEST_EMAIL = 'dummy@gmail.com'
TEST_PASSWORD = '1234'

def test_gis_endpoints():
    """Test the GIS API endpoints"""
    
    print("🧪 Testing GIS API endpoints...")
    
    # 1. Login to get token
    print("\n1. Logging in...")
    login_response = requests.post(f'{BASE_URL}/api/auth/login', json={
        'email': TEST_EMAIL,
        'password': TEST_PASSWORD
    })
    
    if login_response.status_code != 200:
        print(f"❌ Login failed: {login_response.status_code}")
        print(login_response.text)
        return
    
    token = login_response.json()['token']
    headers = {'Authorization': f'Bearer {token}'}
    print("✅ Login successful")
    
    # 2. Get uploaded files
    print("\n2. Getting uploaded files...")
    files_response = requests.get(f'{BASE_URL}/api/upload/files', headers=headers)
    
    if files_response.status_code != 200:
        print(f"❌ Failed to get files: {files_response.status_code}")
        return
    
    files = files_response.json()['files']
    print(f"✅ Found {len(files)} uploaded files")
    
    if not files:
        print("❌ No files found to test with")
        return
    
    # 3. Test vector data endpoint with first shapefile
    print("\n3. Testing vector data endpoint...")
    shapefile = None
    for file in files:
        if file['file_type'] == '.shp':
            shapefile = file
            break
    
    if not shapefile:
        print("❌ No shapefile found to test with")
        return
    
    print(f"Testing with shapefile: {shapefile['original_filename']}")
    vector_response = requests.get(f'{BASE_URL}/api/gis/vector/{shapefile["file_id"]}', headers=headers)
    
    if vector_response.status_code != 200:
        print(f"❌ Vector endpoint failed: {vector_response.status_code}")
        print(vector_response.text)
        return
    
    geojson_data = vector_response.json()
    print(f"✅ Vector endpoint successful - got {len(geojson_data.get('features', []))} features")
    
    # 4. Test session save
    print("\n4. Testing session save...")
    session_data = {
        'layers': [
            {
                'id': shapefile['file_id'],
                'name': shapefile['original_filename'],
                'category': shapefile['category'],
                'visible': True,
                'type': 'vector'
            }
        ],
        'timestamp': '2024-01-01T00:00:00Z'
    }
    
    save_response = requests.post(f'{BASE_URL}/api/gis/save-session', 
                                 json=session_data, headers=headers)
    
    if save_response.status_code != 200:
        print(f"❌ Session save failed: {save_response.status_code}")
        print(save_response.text)
        return
    
    print("✅ Session save successful")
    
    # 5. Test session load
    print("\n5. Testing session load...")
    load_response = requests.get(f'{BASE_URL}/api/gis/load-session', headers=headers)
    
    if load_response.status_code != 200:
        print(f"❌ Session load failed: {load_response.status_code}")
        return
    
    session = load_response.json()
    print(f"✅ Session load successful - found {len(session.get('session', {}).get('layers', []))} layers")
    
    print("\n🎉 All GIS API tests passed!")

if __name__ == '__main__':
    test_gis_endpoints()