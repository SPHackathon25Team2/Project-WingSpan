import os
import json
import geopandas as gpd
from pathlib import Path
import uuid
from typing import List, Dict, Any, Optional

class OfflineGISService:
    """Service for loading and managing GIS data from uploaded files"""
    
    def __init__(self):
        # Use the file upload service to get uploaded files
        from services.file_upload_service import get_file_upload_service
        self.file_service = get_file_upload_service()
        # Add caching for processed GeoJSON data
        self._geojson_cache = {}
        self.category_mapping = {
            # Environmental constraints (areas to be avoided - red color)
            'environmental_constraints': {
                'color': '#dc2626',  # Red - areas to avoid
                'icon': '',  # No emoji
                'description': 'Environmental constraints to be avoided in wind site search',
                'keywords': ['NATIONALPARK', 'NNR', 'SSSI', 'CONSERVATIONAREA', 'ANCIENTWOODLAND', 'NSA']
            },
            # Public infrastructure (light colors, each different)
            'public_infrastructure_roads': {
                'color': '#fef3c7',  # Very light yellow
                'icon': '',  # No emoji
                'description': 'Roads and transportation infrastructure',
                'keywords': ['ROAD']
            },
            'public_infrastructure_railways': {
                'color': '#f3e8ff',  # Very light purple
                'icon': '',  # No emoji
                'description': 'Railway infrastructure',
                'keywords': ['RAILWAY']
            },
            'public_infrastructure_settlements': {
                'color': '#fce7f3',  # Very light pink
                'icon': '',  # No emoji
                'description': 'Settlements and built areas',
                'keywords': ['Settlements', 'SETTLEMENT']
            },
            # Wind infrastructure (green color)
            'wind_infrastructure': {
                'color': '#16a34a',  # Green
                'icon': '',  # No emoji
                'description': 'Wind farms, turbines, and wind infrastructure',
                'keywords': ['WINDFARM', 'TURBINE', 'Operationalturbines', 'Windfarmproposals']
            },
            # Water bodies (good blue color - more visible)
            'water': {
                'color': '#2563eb',  # Good blue color
                'icon': '',  # No emoji
                'description': 'Water bodies, rivers, lakes, and coastal areas',
                'keywords': ['WATERBODIES', 'RIVER', 'LAKE', 'COAST', 'WATER']
            },
            # Wind resource data (for .tif files like Highlands Wind-Speed 100M)
            'wind': {
                'color': '#059669',  # Emerald green
                'icon': '',  # No emoji
                'description': 'Wind resource data and meteorological information',
                'keywords': ['WIND-SPEED', 'HIGHLANDS', 'WINDSPEED', 'WIND_SPEED']
            },
            # General/Other (other uncategorized)
            'general': {
                'color': '#8b5cf6',  # Purple
                'icon': '',  # No emoji
                'description': 'General geographic and administrative boundaries',
                'keywords': ['BOUNDARY', 'ADMIN']
            }
        }
    
    def categorize_file(self, filename: str) -> str:
        """Automatically categorize a file based on its name"""
        filename_upper = filename.upper()
        
        print(f"🔍 Categorizing file: {filename} -> {filename_upper}")
        
        # Check specific infrastructure categories first (more specific matches)
        if 'ROAD' in filename_upper:
            print(f"✅ Matched roads category")
            return 'public_infrastructure_roads'
        elif 'RAILWAY' in filename_upper:
            print(f"✅ Matched railways category")
            return 'public_infrastructure_railways'
        elif 'SETTLEMENTS' in filename_upper or 'SETTLEMENT' in filename_upper:
            print(f"✅ Matched settlements category")
            return 'public_infrastructure_settlements'
        
        # Check environmental constraints (most important for wind farm analysis)
        environmental_keywords = ['NATIONALPARK', 'NNR', 'SSSI', 'CONSERVATIONAREA', 'ANCIENTWOODLAND', 'NSA']
        for keyword in environmental_keywords:
            if keyword in filename_upper:
                print(f"✅ Matched environmental constraints: {keyword}")
                return 'environmental_constraints'
        
        # Check wind infrastructure
        wind_keywords = ['WINDFARM', 'TURBINE', 'OPERATIONALTURBINES', 'WINDFARMPROPOSALS']
        for keyword in wind_keywords:
            if keyword in filename_upper:
                print(f"✅ Matched wind infrastructure: {keyword}")
                return 'wind_infrastructure'
        
        # Check water bodies
        water_keywords = ['WATERBODIES', 'RIVER', 'LAKE', 'COAST', 'WATER']
        for keyword in water_keywords:
            if keyword in filename_upper:
                print(f"✅ Matched water: {keyword}")
                return 'water'
        
        # Check wind resource data (especially for .tif files)
        wind_resource_keywords = ['WIND-SPEED', 'HIGHLANDS', 'WINDSPEED', 'WIND_SPEED']
        for keyword in wind_resource_keywords:
            if keyword in filename_upper:
                print(f"✅ Matched wind resource: {keyword}")
                return 'wind'
        
        # Check general/admin boundaries
        general_keywords = ['BOUNDARY', 'ADMIN']
        for keyword in general_keywords:
            if keyword in filename_upper:
                print(f"✅ Matched general: {keyword}")
                return 'general'
        
        # Default to general if no match
        print(f"⚠️ No match found, defaulting to general")
        return 'general'
    
    def get_all_layers(self, user_id: str = None) -> List[Dict[str, Any]]:
        """Get all available GIS layers from uploaded files"""
        layers = []
        
        try:
            # Get uploaded files from file service
            files = self.file_service.get_uploaded_files(user_id=user_id)
            
            if not files:
                print("📂 No uploaded files found")
                return layers
            
            print(f"📊 Found {len(files)} uploaded files")
            
            seen_layers = set()  # Track unique layers to prevent duplicates
            
            for file_record in files:
                try:
                    file_path = Path(file_record['file_path'])
                    
                    # Only process main GIS files that exist
                    if not file_record.get('exists', False):
                        continue
                    
                    # Only process main GIS files (not shapefile components)
                    file_ext = file_path.suffix.lower()
                    if file_ext not in ['.shp', '.tif', '.tiff', '.geojson', '.json']:
                        continue
                    
                    # Use the original filename and category from file service
                    original_name = file_record['original_filename']
                    clean_name = original_name.replace(file_path.suffix, '')
                    
                    # Always re-categorize based on filename to ensure correct categorization
                    final_category = self.categorize_file(clean_name)
                    
                    print(f"📋 Final category for {clean_name}: {final_category}")
                    
                    # Create unique identifier for deduplication
                    unique_key = f"{clean_name}_{final_category}_{file_path.suffix}"
                    
                    if unique_key not in seen_layers:
                        seen_layers.add(unique_key)
                        
                        layer_info = {
                            'id': file_record['file_id'],
                            'name': clean_name.replace('_', ' ').title(),
                            'filename': file_record['original_filename'],
                            'filepath': file_record['file_path'],
                            'category': final_category,
                            'type': 'raster' if file_path.suffix.lower() in ['.tif', '.tiff'] else 'vector',
                            'visible': True,
                            'color': self.category_mapping[final_category]['color'],
                            'icon': self.category_mapping[final_category]['icon'],
                            'description': self.category_mapping[final_category]['description'],
                            'uploaded_at': file_record.get('uploaded_at', ''),
                            'file_size_mb': file_record.get('file_size_mb', 0)
                        }
                        
                        layers.append(layer_info)
                        print(f"✅ Added layer: {clean_name} ({final_category})")
                    else:
                        print(f"⏭️ Skipping duplicate layer: {clean_name} ({final_category})")
                        
                except Exception as e:
                    print(f"❌ Error processing file {file_record.get('original_filename', 'unknown')}: {e}")
                    continue
            
            print(f"🎉 Total layers found: {len(layers)}")
            return layers
            
        except Exception as e:
            print(f"❌ Error getting layers from file service: {e}")
            return []
    
    def get_layer_geojson(self, layer_id: str, user_id: str = None) -> Optional[Dict]:
        """Get GeoJSON data for a specific layer from uploaded files"""
        # Check cache first
        if layer_id in self._geojson_cache:
            print(f"🚀 Using cached GeoJSON for layer: {layer_id}")
            return self._geojson_cache[layer_id]
        
        try:
            # Get all files and find the one with matching ID
            files = self.file_service.get_uploaded_files(user_id=user_id)
            file_record = None
            
            for file_info in files:
                if file_info['file_id'] == layer_id:
                    file_record = file_info
                    break
            
            if not file_record:
                print(f"❌ Layer not found: {layer_id}")
                return None
            
            filepath = Path(file_record['file_path'])
            
            if not filepath.exists():
                print(f"❌ File not found on disk: {filepath}")
                return None
            
            # Check if it's a raster file
            if filepath.suffix.lower() in ['.tif', '.tiff']:
                print(f"⚠️ Raster layers not supported for GeoJSON: {file_record['original_filename']}")
                return None
            
            print(f"📖 Reading file: {filepath}")
            
            # Handle different file types
            if filepath.suffix.lower() == '.shp':
                return self._read_shapefile_to_geojson(filepath, file_record)
            elif filepath.suffix.lower() in ['.geojson', '.json']:
                return self._read_geojson_file(filepath, file_record)
            else:
                print(f"❌ Unsupported file type: {filepath.suffix}")
                return None
                
        except Exception as e:
            print(f"❌ Error processing layer {layer_id}: {e}")
            return None
    
    def _read_shapefile_to_geojson(self, filepath: Path, file_record: dict) -> Optional[Dict]:
        """Read shapefile and convert to GeoJSON"""
        try:
            # Set GDAL config to restore missing .shx files
            import os
            os.environ['SHAPE_RESTORE_SHX'] = 'YES'
            
            gdf = gpd.read_file(filepath)
            
            # Convert to WGS84 if needed
            if gdf.crs is None:
                print(f"⚠️ No CRS defined, assuming EPSG:27700 (British National Grid)")
                gdf = gdf.set_crs('EPSG:27700')
            
            if gdf.crs.to_string() != 'EPSG:4326':
                print(f"🔄 Reprojecting from {gdf.crs} to EPSG:4326")
                gdf = gdf.to_crs('EPSG:4326')
                print(f"✅ Reprojection completed")
            
            # Aggressive geometry simplification for web performance
            print(f"🔧 Simplifying geometries for web performance...")
            gdf.geometry = gdf.geometry.simplify(tolerance=0.001, preserve_topology=False)  # More aggressive
            
            # Limit features for performance (keep only first 100 features per layer)
            if len(gdf) > 100:
                print(f"⚡ Limiting to first 100 features (was {len(gdf)}) for performance")
                gdf = gdf.head(100)
            
            # Convert to GeoJSON with proper datetime handling
            # First, convert any datetime columns to strings
            for col in gdf.columns:
                if gdf[col].dtype == 'datetime64[ns]' or 'datetime' in str(gdf[col].dtype):
                    gdf[col] = gdf[col].astype(str)
                elif gdf[col].dtype == 'object':
                    # Handle mixed types that might include timestamps
                    try:
                        gdf[col] = gdf[col].astype(str)
                    except:
                        pass
            
            geojson = json.loads(gdf.to_json())
            
            print(f"✅ Converted shapefile to GeoJSON: {len(geojson.get('features', []))} features")
            
            # Cache the result
            self._geojson_cache[file_record['file_id']] = geojson
            
            return geojson
            
        except Exception as e:
            print(f"❌ Error reading shapefile {filepath}: {e}")
            return None
    
    def _read_geojson_file(self, filepath: Path, file_record: dict) -> Optional[Dict]:
        """Read GeoJSON file directly"""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                geojson = json.load(f)
            
            print(f"✅ Loaded GeoJSON file: {len(geojson.get('features', []))} features")
            
            # Cache the result
            self._geojson_cache[file_record['file_id']] = geojson
            
            return geojson
            
        except Exception as e:
            print(f"❌ Error reading GeoJSON file {filepath}: {e}")
            return None
    

    
    def get_categories_summary(self, user_id: str = None) -> Dict[str, Any]:
        """Get summary of all categories and their layers"""
        layers = self.get_all_layers(user_id)
        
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