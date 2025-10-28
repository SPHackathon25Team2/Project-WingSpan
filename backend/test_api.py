#!/usr/bin/env python3
"""
Test script for offline GIS API endpoints
"""

import requests
import json

def test_offline_gis_api():
    print("🔍 Testing Offline GIS API...")
    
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
    
    # 2. Test offline GIS layers endpoint
    print("\n2. Testing offline GIS layers...")
    layers_response = requests.get('http://localhost:5000/api/offline-gis/layers', headers=headers)
    
    if layers_response.status_code != 200:
        print(f"❌ Failed to get layers: {layers_response.status_code}")
        print(f"Error: {layers_response.text}")
        return
    
    layers_data = layers_response.json()
    if layers_data['success']:
        layers = layers_data['layers']
        print(f"✅ Found {len(layers)} layers")
        
        # Show first few layers
        for i, layer in enumerate(layers[:5]):
            print(f"   {i+1}. {layer['name']} ({layer['category']}) - {layer['type']}")
        
        # 3. Test GeoJSON endpoint for first vector layer
        print("\n3. Testing GeoJSON endpoint...")
        vector_layers = [l for l in layers if l['type'] == 'vector']
        
        if vector_layers:
            test_layer = vector_layers[0]
            print(f"Testing layer: {test_layer['name']} (ID: {test_layer['id']})")
            
            geojson_response = requests.get(
                f"http://localhost:5000/api/offline-gis/layer/{test_layer['id']}/geojson", 
                headers=headers
            )
            
            if geojson_response.status_code == 200:
                geojson_data = geojson_response.json()
                if geojson_data['success']:
                    features_count = geojson_data['features_count']
                    print(f"✅ Successfully got GeoJSON: {features_count} features")
                else:
                    print(f"❌ GeoJSON error: {geojson_data.get('error', 'Unknown error')}")
            else:
                print(f"❌ GeoJSON request failed: {geojson_response.status_code}")
                print(f"Error: {geojson_response.text}")
        else:
            print("⚠️ No vector layers found for testing")
    else:
        print(f"❌ Layers request failed: {layers_data.get('error', 'Unknown error')}")
    
    # 4. Test categories endpoint
    print("\n4. Testing categories endpoint...")
    categories_response = requests.get('http://localhost:5000/api/offline-gis/categories', headers=headers)
    
    if categories_response.status_code == 200:
        categories_data = categories_response.json()
        if categories_data['success']:
            categories = categories_data['categories']
            print("✅ Categories loaded:")
            for category_key, category_info in categories.items():
                if category_info['count'] > 0:
                    print(f"   {category_info['icon']} {category_info['name']}: {category_info['count']} layers")
        else:
            print(f"❌ Categories error: {categories_data.get('error', 'Unknown error')}")
    else:
        print(f"❌ Categories request failed: {categories_response.status_code}")
    
    print("\n🎉 API testing complete!")

if __name__ == '__main__':
    test_offline_gis_api()