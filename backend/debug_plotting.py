#!/usr/bin/env python3
"""
Debug script to check plotting functionality
"""

import requests
import json

def debug_plotting():
    print("🔍 Debugging GIS Plotting System...")
    
    # 1. Test login
    print("\n1. Testing login...")
    login_response = requests.post('http://localhost:5000/api/auth/login', json={
        'email': 'dummy@gmail.com',
        'password': '1234'
    })
    
    if login_response.status_code != 200:
        print(f"❌ Login failed: {login_response.status_code}")
        return
    
    token = login_response.json()['token']
    headers = {'Authorization': f'Bearer {token}'}
    print("✅ Login successful")
    
    # 2. Check uploaded files
    print("\n2. Checking uploaded files...")
    files_response = requests.get('http://localhost:5000/api/upload/files', headers=headers)
    
    if files_response.status_code != 200:
        print(f"❌ Failed to get files: {files_response.status_code}")
        return
    
    files = files_response.json()['files']
    print(f"✅ Found {len(files)} files")
    
    if not files:
        print("❌ No files found - need to run bulk upload")
        return
    
    # 3. Test each file's GIS endpoint
    print("\n3. Testing GIS endpoints for each file...")
    for i, file in enumerate(files[:5]):  # Test first 5 files
        print(f"\n   File {i+1}: {file['original_filename']} ({file['category']})")
        print(f"   File ID: {file['file_id']}")
        print(f"   File Type: {file['file_type']}")
        
        # Test vector endpoint
        vector_url = f"http://localhost:5000/api/gis/vector/{file['file_id']}"
        print(f"   Testing: {vector_url}")
        
        try:
            vector_response = requests.get(vector_url, headers=headers)
            if vector_response.status_code == 200:
                data = vector_response.json()
                feature_count = len(data.get('features', []))
                print(f"   ✅ Success: {feature_count} features")
                
                # Show first feature properties if available
                if data.get('features') and len(data['features']) > 0:
                    first_feature = data['features'][0]
                    geometry_type = first_feature.get('geometry', {}).get('type', 'Unknown')
                    properties = first_feature.get('properties', {})
                    print(f"   📍 Geometry: {geometry_type}")
                    print(f"   📋 Properties: {len(properties)} fields")
                    
            else:
                print(f"   ❌ Failed: {vector_response.status_code}")
                print(f"   Error: {vector_response.text}")
                
        except Exception as e:
            print(f"   ❌ Exception: {str(e)}")
    
    # 4. Test session endpoints
    print("\n4. Testing session endpoints...")
    
    # Test save session
    session_data = {
        'layers': [
            {
                'id': files[0]['file_id'],
                'name': files[0]['original_filename'],
                'category': files[0]['category'],
                'visible': True,
                'type': 'vector'
            }
        ]
    }
    
    save_response = requests.post('http://localhost:5000/api/gis/save-session', 
                                 json=session_data, headers=headers)
    
    if save_response.status_code == 200:
        print("✅ Session save successful")
    else:
        print(f"❌ Session save failed: {save_response.status_code}")
    
    # Test load session
    load_response = requests.get('http://localhost:5000/api/gis/load-session', headers=headers)
    
    if load_response.status_code == 200:
        session = load_response.json()
        print(f"✅ Session load successful: {len(session.get('session', {}).get('layers', []))} layers")
    else:
        print(f"❌ Session load failed: {load_response.status_code}")
    
    print("\n🎉 Debugging complete!")

if __name__ == '__main__':
    debug_plotting()