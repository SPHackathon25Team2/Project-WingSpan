import requests
import json

def test_boundaries_api():
    """Test the boundaries API endpoints."""
    base_url = "http://localhost:5000/api/boundaries"
    
    print("🧪 Testing Scottish District Boundaries API...")
    
    try:
        # Test 1: Get GeoJSON boundaries
        print("\n1. Testing GeoJSON boundaries endpoint...")
        response = requests.get(f"{base_url}/geojson")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                print(f"✅ GeoJSON loaded: {data.get('districts_count')} districts")
                
                # Show first district as example
                if data.get('data') and data['data'].get('features'):
                    first_district = data['data']['features'][0]
                    props = first_district.get('properties', {})
                    print(f"   Example: {props.get('name')} ({props.get('id')})")
            else:
                print(f"❌ API error: {data.get('error')}")
        else:
            print(f"❌ HTTP error: {response.status_code}")
    
        # Test 2: Get districts list
        print("\n2. Testing districts list endpoint...")
        response = requests.get(f"{base_url}/districts")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                districts = data.get('districts', [])
                print(f"✅ Districts list: {len(districts)} districts")
                
                for district in districts[:3]:  # Show first 3
                    print(f"   - {district.get('name')} ({district.get('id')})")
                
                # Test 3: Get sites for first district
                if districts:
                    first_district_id = districts[0].get('id')
                    print(f"\n3. Testing site filtering for {districts[0].get('name')}...")
                    
                    response = requests.get(f"{base_url}/district/{first_district_id}/sites?limit=3")
                    
                    if response.status_code == 200:
                        data = response.json()
                        if data.get('success'):
                            sites = data.get('sites', [])
                            print(f"✅ Found {len(sites)} sites in district")
                            
                            for site in sites:
                                print(f"   - {site.get('name', 'Unknown')} at ({site.get('latitude', 'N/A')}, {site.get('longitude', 'N/A')})")
                        else:
                            print(f"❌ Site filtering error: {data.get('error')}")
                    else:
                        print(f"❌ Site filtering HTTP error: {response.status_code}")
            else:
                print(f"❌ Districts API error: {data.get('error')}")
        else:
            print(f"❌ Districts HTTP error: {response.status_code}")
            
        print("\n🎉 API testing complete!")
        
    except requests.exceptions.ConnectionError:
        print("❌ Connection error: Make sure Flask server is running on port 5000")
    except Exception as e:
        print(f"❌ Unexpected error: {str(e)}")

if __name__ == "__main__":
    test_boundaries_api()