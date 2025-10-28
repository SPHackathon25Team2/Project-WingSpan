import json
import os
from typing import List, Dict, Any, Optional
from shapely.geometry import Point, Polygon, shape
from shapely.ops import transform
import pyproj
from functools import partial

class SiteFilteringService:
    def __init__(self):
        self.boundaries_data = None
        self.load_boundaries()
    
    def load_boundaries(self):
        """Load Scottish district boundaries from GeoJSON file."""
        try:
            geojson_path = "data/scottish_boundaries.geojson"
            
            if not os.path.exists(geojson_path):
                # Generate from CSV if needed
                from utils.csv_to_geojson import convert_scottish_boundaries_to_geojson, save_geojson_file
                csv_path = "data/Scottish_Region_Boundaries.csv"
                
                if os.path.exists(csv_path):
                    print("🔄 Generating GeoJSON for site filtering...")
                    geojson_data = convert_scottish_boundaries_to_geojson(csv_path)
                    save_geojson_file(geojson_data, geojson_path)
                else:
                    raise FileNotFoundError("Boundary data files not found")
            
            with open(geojson_path, 'r') as f:
                self.boundaries_data = json.load(f)
                
            print(f"✅ Loaded {len(self.boundaries_data['features'])} district boundaries for filtering")
            
        except Exception as e:
            print(f"❌ Error loading boundaries for filtering: {str(e)}")
            self.boundaries_data = None
    
    def get_district_polygon(self, district_id: str) -> Optional[Polygon]:
        """Get the polygon geometry for a specific district."""
        if not self.boundaries_data:
            return None
        
        for feature in self.boundaries_data['features']:
            if feature['properties']['id'] == district_id:
                try:
                    # Convert GeoJSON geometry to Shapely polygon
                    geom = shape(feature['geometry'])
                    return geom
                except Exception as e:
                    print(f"❌ Error creating polygon for district {district_id}: {str(e)}")
                    return None
        
        return None
    
    def is_point_in_district(self, longitude: float, latitude: float, district_id: str) -> bool:
        """Check if a point (lng, lat) is within a specific district."""
        try:
            district_polygon = self.get_district_polygon(district_id)
            if not district_polygon:
                return False
            
            point = Point(longitude, latitude)
            return district_polygon.contains(point)
            
        except Exception as e:
            print(f"❌ Error checking point in district: {str(e)}")
            return False
    
    def filter_sites_by_district(self, sites: List[Dict[str, Any]], district_id: str) -> List[Dict[str, Any]]:
        """Filter sites to only include those within the specified district."""
        if not self.boundaries_data:
            print("❌ No boundary data available for filtering")
            return sites
        
        filtered_sites = []
        
        for site in sites:
            try:
                # Extract coordinates from site data
                longitude = site.get('longitude') or site.get('lng')
                latitude = site.get('latitude') or site.get('lat')
                
                if longitude is None or latitude is None:
                    continue
                
                # Check if site is within district
                if self.is_point_in_district(longitude, latitude, district_id):
                    filtered_sites.append(site)
                    
            except Exception as e:
                print(f"❌ Error filtering site {site.get('name', 'unknown')}: {str(e)}")
                continue
        
        print(f"🎯 Filtered {len(filtered_sites)} sites within district {district_id} from {len(sites)} total sites")
        return filtered_sites
    
    def get_top_sites(self, sites: List[Dict[str, Any]], limit: int = 3) -> List[Dict[str, Any]]:
        """Get the top N sites based on suitability score or other ranking criteria."""
        try:
            # Sort sites by suitability score (assuming higher is better)
            # Look for various possible score field names
            score_fields = ['suitability_score', 'score', 'rating', 'rank', 'priority']
            
            def get_site_score(site):
                for field in score_fields:
                    if field in site and site[field] is not None:
                        try:
                            return float(site[field])
                        except (ValueError, TypeError):
                            continue
                
                # If no score field found, use a default ranking based on other criteria
                # For example, prefer sites with higher capacity or better wind conditions
                if 'capacity' in site:
                    try:
                        return float(site['capacity'])
                    except (ValueError, TypeError):
                        pass
                
                # Default score
                return 0.0
            
            # Sort sites by score (descending)
            sorted_sites = sorted(sites, key=get_site_score, reverse=True)
            
            # Return top N sites
            top_sites = sorted_sites[:limit]
            
            print(f"🏆 Selected top {len(top_sites)} sites from {len(sites)} filtered sites")
            return top_sites
            
        except Exception as e:
            print(f"❌ Error getting top sites: {str(e)}")
            return sites[:limit]  # Fallback to first N sites
    
    def filter_and_rank_sites(self, sites: List[Dict[str, Any]], district_id: str, limit: int = 3) -> List[Dict[str, Any]]:
        """Filter sites by district and return top N ranked sites."""
        try:
            # First filter by district
            filtered_sites = self.filter_sites_by_district(sites, district_id)
            
            if not filtered_sites:
                print(f"⚠️ No sites found within district {district_id}")
                return []
            
            # Then get top sites
            top_sites = self.get_top_sites(filtered_sites, limit)
            
            return top_sites
            
        except Exception as e:
            print(f"❌ Error in filter_and_rank_sites: {str(e)}")
            return []
    
    def get_district_info(self, district_id: str) -> Optional[Dict[str, Any]]:
        """Get information about a specific district."""
        if not self.boundaries_data:
            return None
        
        for feature in self.boundaries_data['features']:
            if feature['properties']['id'] == district_id:
                return {
                    'id': feature['properties']['id'],
                    'name': feature['properties']['name'],
                    'area': feature['properties']['area'],
                    'center': {
                        'lng': feature['properties']['center_lng'],
                        'lat': feature['properties']['center_lat']
                    }
                }
        
        return None

# Global instance
site_filtering_service = SiteFilteringService()