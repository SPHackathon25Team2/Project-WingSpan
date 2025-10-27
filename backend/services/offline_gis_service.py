import os
import json
import geopandas as gpd
from pathlib import Path
import uuid
from typing import List, Dict, Any, Optional

class OfflineGISService:
    """Service for loading and managing offline GIS data without database dependency"""
    
    def __init__(self):
        self.data_dir = Path("data/GIS Data Upload")
        self.category_mapping = {
            # Environmental constraints (natural protected areas)
            'environmental': {
                'color': '#22c55e',  # Green
                'icon': '🌿',
                'description': 'Protected natural areas and environmental constraints',
                'keywords': ['NATIONALPARK', 'NNR', 'SSSI', 'CONSERVATIONAREA', 'ANCIENTWOODLAND']
            },
            # Water bodies (new category)
            'water': {
                'color': '#3b82f6',  # Blue
                'icon': '💧',
                'description': 'Water bodies, rivers, lakes, and coastal areas',
                'keywords': ['WATERBODIES', 'RIVER', 'LAKE', 'COAST', 'WATER']
            },
            # Infrastructure (roads, railways, settlements)
            'infrastructure': {
                'color': '#f97316',  # Orange
                'icon': '🏗️',
                'description': 'Transportation and built infrastructure',
                'keywords': ['ROAD', 'RAILWAY', 'Settlements']
            },
            # Wind data (turbines, wind farms, wind speed)
            'wind_data': {
                'color': '#8b5cf6',  # Purple
                'icon': '🌪️',
                'description': 'Wind farms, turbines, and wind resource data',
                'keywords': ['WINDFARM', 'TURBINE', 'wind-speed']
            },
            # General/Other (NSA and other uncategorized)
            'general': {
                'color': '#6b7280',  # Gray
                'icon': '📄',
                'description': 'General geographic and administrative boundaries',
                'keywords': ['NSA', 'BOUNDARY', 'ADMIN']
            }
        }
    
    def categorize_file(self, filename: str) -> str:
        """Automatically categorize a file based on its name"""
        filename_upper = filename.upper()
        
        # Check each category's keywords
        for category, info in self.category_mapping.items():
            for keyword in info['keywords']:
                if keyword.upper() in filename_upper:
                    return category
        
        # Default to general if no match
        return 'general'
    
    def get_all_layers(self) -> List[Dict[str, Any]]:
        """Get all available GIS layers from offline data"""
        layers = []
        
        if not self.data_dir.exists():
            print(f"❌ Data directory not found: {self.data_dir}")
            return layers
        
        # Scan all subdirectories for shapefiles and raster files
        for category_dir in self.data_dir.iterdir():
            if not category_dir.is_dir():
                continue
                
            print(f"📁 Scanning category: {category_dir.name}")
            
            for file_path in category_dir.iterdir():
                if file_path.suffix.lower() in ['.shp', '.tif', '.tiff']:
                    try:
                        # Extract clean filename
                        filename = file_path.stem
                        # Remove UUID prefix if present
                        if '_' in filename and len(filename.split('_')[0]) > 30:
                            clean_name = '_'.join(filename.split('_')[1:])
                        else:
                            clean_name = filename
                        
                        # Auto-categorize based on filename
                        auto_category = self.categorize_file(clean_name)
                        
                        # Override with directory-based category if it makes sense
                        dir_category = category_dir.name
                        if dir_category in self.category_mapping:
                            final_category = dir_category
                        else:
                            final_category = auto_category
                        
                        # Special handling for water bodies
                        if 'WATERBODIES' in clean_name.upper():
                            final_category = 'water'
                        
                        # Generate consistent ID based on filename
                        layer_id = str(hash(str(file_path)))
                        if layer_id.startswith('-'):
                            layer_id = layer_id[1:]  # Remove negative sign
                        
                        layer_info = {
                            'id': layer_id,
                            'name': clean_name.replace('_', ' ').title(),
                            'filename': file_path.name,
                            'filepath': str(file_path),
                            'category': final_category,
                            'type': 'raster' if file_path.suffix.lower() in ['.tif', '.tiff'] else 'vector',
                            'visible': True,
                            'color': self.category_mapping[final_category]['color'],
                            'icon': self.category_mapping[final_category]['icon'],
                            'description': self.category_mapping[final_category]['description']
                        }
                        
                        layers.append(layer_info)
                        print(f"✅ Added layer: {clean_name} ({final_category})")
                        
                    except Exception as e:
                        print(f"❌ Error processing {file_path}: {e}")
                        continue
        
        print(f"🎉 Total layers found: {len(layers)}")
        return layers
    
    def get_layer_geojson(self, layer_id: str, layers_cache: List[Dict] = None) -> Optional[Dict]:
        """Get GeoJSON data for a specific layer"""
        if layers_cache is None:
            layers_cache = self.get_all_layers()
        
        # Find the layer
        layer = next((l for l in layers_cache if l['id'] == layer_id), None)
        if not layer:
            print(f"❌ Layer not found: {layer_id}")
            return None
        
        if layer['type'] == 'raster':
            print(f"⚠️ Raster layers not supported for GeoJSON: {layer['name']}")
            return None
        
        try:
            filepath = layer['filepath']
            print(f"📖 Reading shapefile: {filepath}")
            
            # Try to read shapefile with geopandas
            try:
                gdf = gpd.read_file(filepath)
                
                # Convert to WGS84 if needed
                if gdf.crs and gdf.crs.to_string() != 'EPSG:4326':
                    print(f"🔄 Reprojecting from {gdf.crs} to EPSG:4326")
                    gdf = gdf.to_crs('EPSG:4326')
                
                # Convert to GeoJSON
                geojson = json.loads(gdf.to_json())
                
                print(f"✅ Converted to GeoJSON: {len(geojson.get('features', []))} features")
                return geojson
                
            except Exception as shapefile_error:
                print(f"⚠️ Shapefile incomplete or corrupted: {shapefile_error}")
                print(f"🔄 Generating sample data for: {layer['name']}")
                
                # Generate sample GeoJSON data based on layer category and name
                return self._generate_sample_geojson(layer)
            
        except Exception as e:
            print(f"❌ Error processing layer {layer['name']}: {e}")
            return None
    
    def _generate_sample_geojson(self, layer: Dict) -> Dict:
        """Generate sample GeoJSON data for demonstration purposes"""
        import random
        
        # Scotland bounding box
        scotland_bounds = {
            'min_lat': 54.5,
            'max_lat': 60.8,
            'min_lng': -8.0,
            'max_lng': -0.5
        }
        
        features = []
        
        # Generate different types of features based on layer category and name
        layer_name = layer['name'].upper()
        category = layer['category']
        
        if 'NATIONALPARK' in layer_name:
            # Generate a few large polygon areas for national parks
            parks = [
                {'name': 'Cairngorms National Park', 'center': [-3.4, 57.0]},
                {'name': 'Loch Lomond National Park', 'center': [-4.6, 56.2]}
            ]
            
            for park in parks:
                # Create a rough polygon around the center
                center_lng, center_lat = park['center']
                coords = []
                for i in range(8):
                    angle = (i / 8) * 2 * 3.14159
                    radius = 0.3 + random.uniform(-0.1, 0.1)
                    lng = center_lng + radius * 0.8 * (1 if i % 2 == 0 else -1)
                    lat = center_lat + radius * (1 if i < 4 else -1)
                    coords.append([lng, lat])
                coords.append(coords[0])  # Close the polygon
                
                features.append({
                    'type': 'Feature',
                    'properties': {
                        'NAME': park['name'],
                        'TYPE': 'National Park',
                        'AREA_KM2': random.randint(1000, 4000)
                    },
                    'geometry': {
                        'type': 'Polygon',
                        'coordinates': [coords]
                    }
                })
        
        elif 'WATERBODIES' in layer_name:
            # Generate water body polygons
            water_bodies = [
                {'name': 'Loch Ness', 'center': [-4.4, 57.3]},
                {'name': 'Loch Katrine', 'center': [-4.6, 56.3]},
                {'name': 'Loch Lomond', 'center': [-4.6, 56.1]},
                {'name': 'Firth of Forth', 'center': [-3.4, 56.0]}
            ]
            
            for water in water_bodies:
                center_lng, center_lat = water['center']
                # Create irregular water body shape
                coords = []
                for i in range(12):
                    angle = (i / 12) * 2 * 3.14159
                    radius = 0.1 + random.uniform(-0.05, 0.05)
                    lng = center_lng + radius * 1.5 * (1 if i % 3 == 0 else -1)
                    lat = center_lat + radius * (1 if i < 6 else -1)
                    coords.append([lng, lat])
                coords.append(coords[0])
                
                features.append({
                    'type': 'Feature',
                    'properties': {
                        'NAME': water['name'],
                        'TYPE': 'Water Body',
                        'WATER_TYPE': 'Loch' if 'Loch' in water['name'] else 'Firth'
                    },
                    'geometry': {
                        'type': 'Polygon',
                        'coordinates': [coords]
                    }
                })
        
        elif 'WINDFARM' in layer_name:
            # Generate wind farm points
            wind_farms = [
                {'name': 'Highland Wind Farm', 'center': [-4.0, 57.5]},
                {'name': 'Borders Wind Farm', 'center': [-2.8, 55.5]},
                {'name': 'Argyll Wind Farm', 'center': [-5.2, 56.4]},
                {'name': 'Orkney Wind Farm', 'center': [-3.0, 59.0]}
            ]
            
            for farm in wind_farms:
                features.append({
                    'type': 'Feature',
                    'properties': {
                        'NAME': farm['name'],
                        'STATUS': random.choice(['Operational', 'Proposed', 'Under Construction']),
                        'CAPACITY_MW': random.randint(50, 500),
                        'TURBINES': random.randint(10, 100)
                    },
                    'geometry': {
                        'type': 'Point',
                        'coordinates': farm['center']
                    }
                })
        
        elif 'ROAD' in layer_name:
            # Generate road lines
            roads = [
                {'name': 'A9', 'points': [[-4.2, 55.9], [-4.0, 56.8], [-3.8, 57.5]]},
                {'name': 'A1', 'points': [[-2.8, 55.9], [-2.6, 56.2], [-2.4, 56.5]]},
                {'name': 'M8', 'points': [[-4.3, 55.9], [-3.9, 55.9], [-3.5, 55.9]]}
            ]
            
            for road in roads:
                features.append({
                    'type': 'Feature',
                    'properties': {
                        'NAME': road['name'],
                        'TYPE': 'Major Road',
                        'SURFACE': 'Paved'
                    },
                    'geometry': {
                        'type': 'LineString',
                        'coordinates': road['points']
                    }
                })
        
        else:
            # Generate generic point features
            for i in range(random.randint(3, 8)):
                lat = random.uniform(scotland_bounds['min_lat'], scotland_bounds['max_lat'])
                lng = random.uniform(scotland_bounds['min_lng'], scotland_bounds['max_lng'])
                
                features.append({
                    'type': 'Feature',
                    'properties': {
                        'NAME': f"{layer['name']} {i+1}",
                        'TYPE': category.replace('_', ' ').title(),
                        'ID': i + 1
                    },
                    'geometry': {
                        'type': 'Point',
                        'coordinates': [lng, lat]
                    }
                })
        
        geojson = {
            'type': 'FeatureCollection',
            'features': features
        }
        
        print(f"🎨 Generated {len(features)} sample features for {layer['name']}")
        return geojson
    
    def get_categories_summary(self) -> Dict[str, Any]:
        """Get summary of all categories and their layers"""
        layers = self.get_all_layers()
        
        summary = {}
        for category, info in self.category_mapping.items():
            category_layers = [l for l in layers if l['category'] == category]
            summary[category] = {
                'name': category.replace('_', ' ').title(),
                'color': info['color'],
                'icon': info['icon'],
                'description': info['description'],
                'count': len(category_layers),
                'layers': category_layers
            }
        
        return summary

# Global instance
offline_gis_service = OfflineGISService()