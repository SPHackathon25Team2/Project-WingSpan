#!/usr/bin/env python3
"""
Test GeoJSON data to check coordinates and projection
"""

import requests
import json

def test_geojson_data():
    print("🔍 Testing GeoJSON Data Structure...")
    
    # Login
    login_response = requests.post('http://localhost:5000/api/auth/login', json={
        'email': 'dummy@gmail.com',
        'password': '1234'
    })
    
    if login_response.status_code != 200:
        print("❌ Login failed")
        return
    
    token = login_response.json()['token']
    headers = {'Authorization': f'Bearer {token}'}
    
    # Get layers
    layers_response = requests.get('http://localhost:5000/api/offline-gis/layers', headers=headers)
    layers_data = layers_response.json()
    
    if not layers_data['success']:
        print("❌ Failed to get layers")
        return
    
    # Test first vector layer
    vector_layers = [l for l in layers_data['layers'] if l['type'] == 'vector']
    if not vector_layers:
        print("❌ No vector layers found")
        return
    
    test_layer = vector_layers[0]
    print(f"📍 Testing layer: {test_layer['name']}")
    
    # Get GeoJSON
    geojson_response = requests.get(f"http://localhost:5000/api/offline-gis/layer/{test_layer['id']}/geojson", headers=headers)
    
    if geojson_response.status_code != 200:
        print(f"❌ GeoJSON request failed: {geojson_response.status_code}")
        return
    
    data = geojson_response.json()
    if not data['success']:
        print(f"❌ GeoJSON error: {data['error']}")
        return
    
    geojson = data['geojson']
    
    print(f"✅ GeoJSON loaded: {len(geojson['features'])} features")
    
    # Check first feature
    if geojson['features']:
        first_feature = geojson['features'][0]
        geometry = first_feature['geometry']
        
        print(f"📊 First feature:")
        print(f"   Geometry type: {geometry['type']}")
        
        if geometry['type'] == 'Polygon':
            coords = geometry['coordinates'][0]  # First ring
            if coords:
                first_coord = coords[0]
                print(f"   First coordinate: [{first_coord[0]:.6f}, {first_coord[1]:.6f}]")
                
                # Check if coordinates are in expected range
                lon, lat = first_coord[0], first_coord[1]
                
                if -180 <= lon <= 180 and -90 <= lat <= 90:
                    print(f"   ✅ Coordinates look like WGS84 (lat/lon)")
                    
                    # Check if they're in Scotland range
                    if -8 <= lon <= -1 and 54 <= lat <= 61:
                        print(f"   ✅ Coordinates are in Scotland range")
                    else:
                        print(f"   ⚠️ Coordinates outside Scotland range")
                        print(f"      Scotland range: lon(-8 to -1), lat(54 to 61)")
                        print(f"      Your coords: lon({lon:.2f}), lat({lat:.2f})")
                else:
                    print(f"   ❌ Coordinates don't look like WGS84")
                    print(f"      Might be in a projected coordinate system")
                    
                    # Check if they might be British National Grid
                    if 0 <= lon <= 800000 and 0 <= lat <= 1400000:
                        print(f"   🔄 Coordinates might be British National Grid (EPSG:27700)")
                    else:
                        print(f"   ❓ Unknown coordinate system")
        
        # Show properties
        properties = first_feature.get('properties', {})
        print(f"   Properties: {len(properties)} fields")
        if properties:
            print(f"   Sample properties: {list(properties.keys())[:5]}")
    
    print(f"\n🎯 Diagnosis:")
    print(f"   - API working: ✅")
    print(f"   - Data loading: ✅") 
    print(f"   - Features present: ✅")
    print(f"   - Issue likely: Map projection or styling")

if __name__ == '__main__':
    test_geojson_data()