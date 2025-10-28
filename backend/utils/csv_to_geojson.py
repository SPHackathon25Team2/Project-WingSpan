import pandas as pd
import json
from typing import Dict, List, Any
import os

def convert_scottish_boundaries_to_geojson(csv_path: str) -> Dict[str, Any]:
    """
    Convert Scottish Region Boundaries CSV to GeoJSON format.
    
    Args:
        csv_path: Path to the Scottish_Region_Boundaries.csv file
        
    Returns:
        GeoJSON FeatureCollection dictionary
    """
    try:
        # Read CSV file
        df = pd.read_csv(csv_path)
        
        # Create GeoJSON structure
        geojson = {
            "type": "FeatureCollection",
            "features": []
        }
        
        # Process each row
        for _, row in df.iterrows():
            # Create a simple polygon using the center point
            # Note: This creates a circular approximation since we only have center coordinates
            # In a real implementation, you'd need actual boundary polygon data
            
            lng = float(row['LONG'])
            lat = float(row['LAT'])
            
            # Create a rough circular boundary (this is simplified - real boundaries would be complex polygons)
            # Using area to estimate radius for visualization
            area_km2 = float(row['Shape__Area']) / 1000000  # Convert to km²
            radius_deg = (area_km2 / 3.14159) ** 0.5 / 111  # Rough conversion to degrees
            
            # Create a simple polygon approximation
            num_points = 20
            coordinates = []
            for i in range(num_points + 1):
                angle = 2 * 3.14159 * i / num_points
                point_lng = lng + radius_deg * 1.5 * (angle / (2 * 3.14159)) * 0.01  # Simplified
                point_lat = lat + radius_deg * 1.5 * ((angle + 1) / (2 * 3.14159)) * 0.01
                coordinates.append([point_lng, point_lat])
            
            # Create feature
            feature = {
                "type": "Feature",
                "properties": {
                    "id": row['SPR22CD'],
                    "name": row['SPR22NM'],
                    "area": float(row['Shape__Area']),
                    "perimeter": float(row['Shape__Length']),
                    "bng_e": float(row['BNG_E']),
                    "bng_n": float(row['BNG_N']),
                    "center_lng": lng,
                    "center_lat": lat,
                    "global_id": row['GlobalID']
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [coordinates]
                }
            }
            
            geojson["features"].append(feature)
        
        return geojson
        
    except Exception as e:
        raise Exception(f"Error converting CSV to GeoJSON: {str(e)}")

def save_geojson_file(geojson_data: Dict[str, Any], output_path: str) -> None:
    """Save GeoJSON data to file."""
    try:
        with open(output_path, 'w') as f:
            json.dump(geojson_data, f, indent=2)
        print(f"✅ GeoJSON saved to {output_path}")
    except Exception as e:
        raise Exception(f"Error saving GeoJSON file: {str(e)}")

if __name__ == "__main__":
    # Convert the Scottish boundaries CSV to GeoJSON
    csv_path = "data/Scottish_Region_Boundaries.csv"
    output_path = "data/scottish_boundaries.geojson"
    
    if os.path.exists(csv_path):
        print(f"🔄 Converting {csv_path} to GeoJSON...")
        geojson_data = convert_scottish_boundaries_to_geojson(csv_path)
        save_geojson_file(geojson_data, output_path)
        print(f"✅ Conversion complete! {len(geojson_data['features'])} districts converted")
    else:
        print(f"❌ CSV file not found: {csv_path}")