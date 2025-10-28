#!/usr/bin/env python3
"""
Test if Flask server is running and responding
"""

import requests
import json

def test_server_status():
    print("🔍 Testing Flask Server Status...")
    
    try:
        # Test basic server health
        print("\n1. Testing server health...")
        health_response = requests.get('http://localhost:5000/', timeout=5)
        if health_response.status_code == 200:
            print("✅ Server is running")
        else:
            print(f"⚠️ Server responded with status: {health_response.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ Server is not running or not accessible on localhost:5000")
        return False
    except requests.exceptions.Timeout:
        print("❌ Server request timed out")
        return False
    
    # Test authentication
    print("\n2. Testing authentication...")
    try:
        login_response = requests.post('http://localhost:5000/api/auth/login', json={
            'email': 'dummy@gmail.com',
            'password': '1234'
        }, timeout=5)
        
        if login_response.status_code == 200:
            token = login_response.json().get('token')
            print("✅ Authentication working")
            
            # Test offline GIS endpoints
            print("\n3. Testing offline GIS endpoints...")
            headers = {'Authorization': f'Bearer {token}'}
            
            # Test layers endpoint
            layers_response = requests.get('http://localhost:5000/api/offline-gis/layers', 
                                         headers=headers, timeout=10)
            
            if layers_response.status_code == 200:
                data = layers_response.json()
                print(f"✅ Layers endpoint working: {data.get('count', 0)} layers found")
                
                if data.get('count', 0) > 0:
                    print("✅ Data is available for plotting")
                    return True
                else:
                    print("⚠️ No layers found - this is why plotting isn't working")
                    return False
            else:
                print(f"❌ Layers endpoint failed: {layers_response.status_code}")
                print(f"Response: {layers_response.text}")
                return False
        else:
            print(f"❌ Authentication failed: {login_response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Error during testing: {e}")
        return False

if __name__ == '__main__':
    success = test_server_status()
    if success:
        print("\n🎉 Server is working correctly - plotting should work!")
    else:
        print("\n❌ Server issues detected - this explains why plotting isn't working")