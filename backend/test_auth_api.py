#!/usr/bin/env python3
"""
Test script for authentication API endpoints
"""

import sys
import os
import requests
import json
sys.path.append(os.path.dirname(__file__))

from app import create_app
import threading
import time

def start_test_server():
    """Start Flask app in a separate thread for testing"""
    app = create_app()
    app.run(debug=False, host='127.0.0.1', port=5001, use_reloader=False)

def test_auth_endpoints():
    """Test authentication endpoints"""
    base_url = "http://127.0.0.1:5001/api/auth"
    
    print("=== Authentication API Tests ===")
    
    # Test 1: Login with valid credentials
    print("\n1. Testing login with valid credentials...")
    login_data = {
        "email": "dummy@gmail.com",
        "password": "1234"
    }
    
    try:
        response = requests.post(f"{base_url}/login", json=login_data, timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Login successful: {data['user']['email']} ({data['user']['role']})")
            token = data['token']
            print(f"   Token received: {token[:50]}...")
            
            # Test 2: Verify token
            print("\n2. Testing token verification...")
            headers = {"Authorization": f"Bearer {token}"}
            verify_response = requests.get(f"{base_url}/verify", headers=headers, timeout=5)
            if verify_response.status_code == 200:
                verify_data = verify_response.json()
                print(f"✅ Token verification successful: {verify_data['user']['email']}")
            else:
                print(f"❌ Token verification failed: {verify_response.text}")
            
            # Test 3: Get profile
            print("\n3. Testing profile retrieval...")
            profile_response = requests.get(f"{base_url}/profile", headers=headers, timeout=5)
            if profile_response.status_code == 200:
                profile_data = profile_response.json()
                print(f"✅ Profile retrieved: {profile_data['user']['full_name']}")
                print(f"   Projects: {len(profile_data['user']['projects'])}")
            else:
                print(f"❌ Profile retrieval failed: {profile_response.text}")
            
            # Test 4: Refresh token
            print("\n4. Testing token refresh...")
            refresh_response = requests.post(f"{base_url}/refresh", headers=headers, timeout=5)
            if refresh_response.status_code == 200:
                refresh_data = refresh_response.json()
                print(f"✅ Token refresh successful")
                new_token = refresh_data['token']
                print(f"   New token: {new_token[:50]}...")
            else:
                print(f"❌ Token refresh failed: {refresh_response.text}")
            
            # Test 5: Logout
            print("\n5. Testing logout...")
            logout_response = requests.post(f"{base_url}/logout", headers=headers, timeout=5)
            if logout_response.status_code == 200:
                logout_data = logout_response.json()
                print(f"✅ Logout successful: {logout_data['message']}")
            else:
                print(f"❌ Logout failed: {logout_response.text}")
                
        else:
            print(f"❌ Login failed: {response.text}")
    
    except requests.exceptions.RequestException as e:
        print(f"❌ Request error: {e}")
    
    # Test 6: Login with invalid credentials
    print("\n6. Testing login with invalid credentials...")
    invalid_login_data = {
        "email": "dummy@gmail.com",
        "password": "wrong_password"
    }
    
    try:
        response = requests.post(f"{base_url}/login", json=invalid_login_data, timeout=5)
        if response.status_code == 401:
            print("✅ Invalid login correctly rejected")
        else:
            print(f"❌ Invalid login should have been rejected: {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Request error: {e}")
    
    # Test 7: Test second user
    print("\n7. Testing second user login...")
    user2_login_data = {
        "email": "hchandran@spenergynetwork.co.uk",
        "password": "1234"
    }
    
    try:
        response = requests.post(f"{base_url}/login", json=user2_login_data, timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Second user login successful: {data['user']['full_name']} @ {data['user']['organization']}")
        else:
            print(f"❌ Second user login failed: {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Request error: {e}")

if __name__ == "__main__":
    print("Starting test server...")
    
    # Start server in background thread
    server_thread = threading.Thread(target=start_test_server, daemon=True)
    server_thread.start()
    
    # Wait for server to start
    time.sleep(2)
    
    try:
        test_auth_endpoints()
        print("\n=== All API Tests Completed ===")
    except Exception as e:
        print(f"Test error: {e}")
        import traceback
        traceback.print_exc()