#!/usr/bin/env python3
"""
Bulk upload script for existing GIS files in the data/GIS Data Upload folder.
This script will process all existing files and create proper metadata for them.
"""

import os
import sys
import json
import uuid
from pathlib import Path
from datetime import datetime
import mimetypes
import shutil

# Add the backend directory to the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Import the file upload service
try:
    from services.file_upload_service import get_file_upload_service
except ImportError:
    # If running from backend directory, try direct import
    import services.file_upload_service as fus
    get_file_upload_service = fus.get_file_upload_service

def group_shapefile_components(files):
    """Group shapefile components together"""
    shapefiles = {}
    other_files = []
    
    for file_path in files:
        file_name = file_path.stem
        file_ext = file_path.suffix.lower()
        
        # Check if it's a shapefile component
        if file_ext in ['.shp', '.shx', '.dbf', '.prj', '.cpg', '.sbn', '.sbx']:
            if file_name not in shapefiles:
                shapefiles[file_name] = []
            shapefiles[file_name].append(file_path)
        else:
            other_files.append(file_path)
    
    return shapefiles, other_files

def get_file_metadata(filename, file_path):
    """Generate metadata for a file based on its name and type"""
    filename_lower = filename.lower()
    
    # Define file categories and their metadata
    file_categories = {
        'ancientwoodland': {
            'category': 'environmental',
            'description': 'Ancient woodland areas - protected environmental zones',
            'tags': ['ancient', 'woodland', 'protected', 'environmental', 'heritage']
        },
        'conservationarea': {
            'category': 'environmental', 
            'description': 'Conservation areas with special architectural or historic interest',
            'tags': ['conservation', 'heritage', 'protected', 'historic', 'architectural']
        },
        'nationalpark': {
            'category': 'environmental',
            'description': 'National park boundaries - highly protected areas',
            'tags': ['national park', 'protected', 'environmental', 'recreation', 'landscape']
        },
        'nnr': {
            'category': 'environmental',
            'description': 'National Nature Reserves - strictly protected natural areas',
            'tags': ['nature reserve', 'protected', 'wildlife', 'biodiversity', 'conservation']
        },
        'nsa': {
            'category': 'environmental',
            'description': 'National Scenic Areas - landscapes of national significance',
            'tags': ['scenic area', 'landscape', 'protected', 'visual', 'heritage']
        },
        'sssi': {
            'category': 'environmental',
            'description': 'Sites of Special Scientific Interest - protected for flora, fauna, or geology',
            'tags': ['SSSI', 'scientific', 'protected', 'wildlife', 'geology', 'flora', 'fauna']
        },
        'operationalturbinesnats': {
            'category': 'wind_data',
            'description': 'Existing operational wind turbines - NATS aviation data',
            'tags': ['turbines', 'operational', 'wind farm', 'aviation', 'NATS', 'existing']
        },
        'windfarmproposals': {
            'category': 'wind_data',
            'description': 'Proposed wind farm developments and applications',
            'tags': ['wind farm', 'proposals', 'planning', 'development', 'applications']
        },
        'railway': {
            'category': 'infrastructure',
            'description': 'Railway lines and rail infrastructure',
            'tags': ['railway', 'rail', 'transport', 'infrastructure', 'logistics']
        },
        'road': {
            'category': 'infrastructure',
            'description': 'Road network and transportation infrastructure',
            'tags': ['roads', 'transport', 'access', 'infrastructure', 'logistics']
        },
        'settlements_2020_mhw': {
            'category': 'boundaries',
            'description': 'Settlement boundaries 2020 - populated areas',
            'tags': ['settlements', 'population', 'boundaries', 'urban', 'residential', '2020']
        },
        'waterbodies': {
            'category': 'environmental',
            'description': 'Water bodies including rivers, lakes, and coastal areas',
            'tags': ['water', 'rivers', 'lakes', 'coastal', 'hydrology', 'environmental']
        },
        'highlands_wind-speed_100m': {
            'category': 'wind_data',
            'description': 'Wind speed data for Highlands region at 100m height',
            'tags': ['wind speed', 'highlands', '100m', 'resource', 'meteorological', 'raster']
        }
    }
    
    # Find matching category
    for key, metadata in file_categories.items():
        if key in filename_lower:
            return metadata
    
    # Default metadata for unrecognized files
    return {
        'category': 'general',
        'description': f'GIS data file: {filename}',
        'tags': ['gis', 'spatial', 'data']
    }

def bulk_upload_files():
    """Process all existing files in the GIS Data Upload folder"""
    
    print("🚀 Starting bulk upload of existing GIS files...")
    
    # Initialize the file upload service
    file_service = get_file_upload_service()
    
    # Get the source directory (relative to backend folder)
    source_dir = Path('../data/GIS Data Upload')
    if not source_dir.exists():
        print(f"❌ Source directory not found: {source_dir}")
        return
    
    # Get all files in the directory
    all_files = [f for f in source_dir.iterdir() if f.is_file() and not f.name.startswith('.')]
    
    print(f"📁 Found {len(all_files)} files to process")
    
    # Group shapefile components
    shapefiles, other_files = group_shapefile_components(all_files)
    
    processed_count = 0
    error_count = 0
    
    # Process shapefiles (as groups)
    print(f"\n📊 Processing {len(shapefiles)} shapefile groups...")
    for shapefile_name, components in shapefiles.items():
        try:
            # Find the main .shp file
            shp_file = None
            for component in components:
                if component.suffix.lower() == '.shp':
                    shp_file = component
                    break
            
            if not shp_file:
                print(f"⚠️  No .shp file found for {shapefile_name}")
                continue
            
            # Get metadata for this shapefile
            metadata = get_file_metadata(shapefile_name, shp_file)
            
            # Read the main shapefile
            with open(shp_file, 'rb') as f:
                file_data = f.read()
            
            # Create metadata for upload (use dummy user ID)
            file_metadata = file_service.save_uploaded_file(
                file_data=file_data,
                original_filename=shp_file.name,
                user_id='2d27b7ff-a2cc-4cd9-b88f-7698e99616ad',  # dummy@gmail.com user
                description=metadata['description'],
                tags=metadata['tags']
            )
            
            print(f"✅ Processed shapefile: {shapefile_name} -> {metadata['category']}")
            processed_count += 1
            
            # Copy all shapefile components to the category directory
            category_path = file_service.upload_base_path / metadata['category']
            file_id = file_metadata['file_id']
            
            for component in components:
                if component != shp_file:  # Main file already copied
                    try:
                        # Generate safe filename for component
                        component_ext = component.suffix
                        safe_component_name = f"{file_id}_{Path(shapefile_name).stem}{component_ext}"
                        dest_path = category_path / safe_component_name
                        
                        # Copy component file
                        with open(component, 'rb') as src, open(dest_path, 'wb') as dst:
                            dst.write(src.read())
                    except Exception as e:
                        print(f"⚠️  Warning: Could not copy component {component.name}: {str(e)}")
            
        except Exception as e:
            print(f"❌ Error processing shapefile {shapefile_name}: {str(e)}")
            error_count += 1
    
    # Process other files
    print(f"\n📄 Processing {len(other_files)} individual files...")
    for file_path in other_files:
        try:
            # Skip XML metadata files
            if file_path.suffix.lower() == '.xml':
                continue
                
            # Get metadata for this file
            metadata = get_file_metadata(file_path.stem, file_path)
            
            # Read the file
            with open(file_path, 'rb') as f:
                file_data = f.read()
            
            # Create metadata for upload (use dummy user ID)
            file_metadata = file_service.save_uploaded_file(
                file_data=file_data,
                original_filename=file_path.name,
                user_id='2d27b7ff-a2cc-4cd9-b88f-7698e99616ad',  # dummy@gmail.com user
                description=metadata['description'],
                tags=metadata['tags']
            )
            
            print(f"✅ Processed file: {file_path.name} -> {metadata['category']}")
            processed_count += 1
            
        except Exception as e:
            print(f"❌ Error processing file {file_path.name}: {str(e)}")
            error_count += 1
    
    # Print summary
    print(f"\n📊 Bulk Upload Summary:")
    print(f"✅ Successfully processed: {processed_count} files")
    print(f"❌ Errors: {error_count} files")
    
    # Show file statistics
    try:
        stats = file_service.get_file_statistics()
        print(f"\n📈 Current Statistics:")
        print(f"   Total files: {stats['total_files']}")
        print(f"   Total size: {stats['total_size_mb']} MB")
        print(f"   Categories: {len(stats['categories'])}")
        
        print(f"\n📂 Files by Category:")
        for category, count in stats['categories'].items():
            print(f"   {category}: {count} files")
            
    except Exception as e:
        print(f"⚠️  Could not retrieve statistics: {str(e)}")

if __name__ == "__main__":
    bulk_upload_files()