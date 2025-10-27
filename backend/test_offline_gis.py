#!/usr/bin/env python3
"""
Test script for offline GIS service
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.offline_gis_service import offline_gis_service

def test_offline_gis():
    print("🧪 Testing Offline GIS Service")
    print("=" * 50)
    
    # Test getting all layers
    print("\n📊 Getting all layers...")
    layers = offline_gis_service.get_all_layers()
    print(f"✅ Found {len(layers)} layers")
    
    # Test categories summary
    print("\n📋 Getting categories summary...")
    categories = offline_gis_service.get_categories_summary()
    
    for category_key, category_info in categories.items():
        if category_info['count'] > 0:
            print(f"\n{category_info['icon']} {category_info['name']} ({category_info['count']} layers)")
            print(f"   Color: {category_info['color']}")
            print(f"   Description: {category_info['description']}")
            
            for layer in category_info['layers'][:3]:  # Show first 3 layers
                print(f"   - {layer['name']} ({layer['type']})")
    
    # Test specific layer GeoJSON
    print(f"\n🗺️ Testing GeoJSON conversion...")
    if layers:
        test_layer = layers[0]
        print(f"Testing layer: {test_layer['name']}")
        
        if test_layer['type'] == 'vector':
            geojson = offline_gis_service.get_layer_geojson(test_layer['id'], layers)
            if geojson:
                features_count = len(geojson.get('features', []))
                print(f"✅ Successfully converted to GeoJSON: {features_count} features")
            else:
                print("❌ Failed to convert to GeoJSON")
        else:
            print("⏭️ Skipping raster layer for GeoJSON test")
    
    print(f"\n🎉 Test completed!")

if __name__ == "__main__":
    test_offline_gis()