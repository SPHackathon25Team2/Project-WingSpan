#!/usr/bin/env python3
"""
Check user ID from login
"""

import requests
import json

def check_user():
    print("🔍 Checking user ID...")
    
    # Test login
    login_response = requests.post('http://localhost:5000/api/auth/login', json={
        'email': 'dummy@gmail.com',
        'password': '1234'
    })
    
    if login_response.status_code == 200:
        data = login_response.json()
        print(f"✅ Login successful")
        print(f"User ID: {data.get('user', {}).get('id', 'Not found')}")
        print(f"Email: {data.get('user', {}).get('email', 'Not found')}")
        print(f"Token: {data.get('token', 'Not found')[:50]}...")
    else:
        print(f"❌ Login failed: {login_response.status_code}")
        print(f"Response: {login_response.text}")

if __name__ == '__main__':
    check_user()