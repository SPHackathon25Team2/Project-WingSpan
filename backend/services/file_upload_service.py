import os
import uuid
import shutil
from datetime import datetime
from typing import List, Dict, Optional, Tuple
import json
from pathlib import Path
import mimetypes

class FileUploadService:
    """Service for handling GIS data file uploads"""
    
    def __init__(self):
        # Path from backend/ to data/ folder
        self.upload_base_path = Path('../data/GIS Data Upload')
        self.allowed_extensions = {
            # Shapefile formats
            '.shp', '.shx', '.dbf', '.prj', '.cpg', '.sbn', '.sbx',
            # GeoJSON and JSON
            '.geojson', '.json',
            # KML/KMZ
            '.kml', '.kmz',
            # CSV with coordinates
            '.csv',
            # Raster formats
            '.tif', '.tiff', '.png', '.jpg', '.jpeg',
            # Other GIS formats
            '.gpx', '.gml', '.tab', '.mif', '.mid'
        }
        
        self.file_categories = {
            'wind_data': ['wind', 'speed', 'direction', 'resource', 'turbine'],
            'environmental': ['protected', 'habitat', 'wildlife', 'conservation', 'natura'],
            'infrastructure': ['grid', 'transmission', 'substation', 'road', 'access'],
            'terrain': ['elevation', 'slope', 'dem', 'contour', 'topography'],
            'boundaries': ['boundary', 'administrative', 'council', 'region', 'district'],
            'constraints': ['constraint', 'exclusion', 'buffer', 'setback', 'restriction']
        }
        
        # Ensure upload directory exists
        self.upload_base_path.mkdir(parents=True, exist_ok=True)
    
    def categorize_file(self, filename: str, description: str = '') -> str:
        """Automatically categorize file based on filename and description"""
        filename_lower = filename.lower()
        description_lower = description.lower()
        
        for category, keywords in self.file_categories.items():
            for keyword in keywords:
                if keyword in filename_lower or keyword in description_lower:
                    return category
        
        return 'general'
    
    def validate_file(self, filename: str, file_size: int) -> Tuple[bool, str]:
        """Validate uploaded file"""
        # Check file extension
        file_ext = Path(filename).suffix.lower()
        if file_ext not in self.allowed_extensions:
            return False, f"File type {file_ext} not supported. Allowed types: {', '.join(self.allowed_extensions)}"
        
        # Check file size (100MB limit)
        max_size = 100 * 1024 * 1024  # 100MB
        if file_size > max_size:
            return False, f"File size ({file_size / 1024 / 1024:.1f}MB) exceeds maximum allowed size (100MB)"
        
        return True, "File is valid"
    
    def save_uploaded_file(self, file_data: bytes, original_filename: str, 
                          user_id: str, description: str = '', 
                          tags: List[str] = None) -> Dict:
        """Save uploaded file with metadata"""
        
        # Generate unique file ID
        file_id = str(uuid.uuid4())
        
        # Validate file
        is_valid, validation_message = self.validate_file(original_filename, len(file_data))
        if not is_valid:
            raise ValueError(validation_message)
        
        # Categorize file
        category = self.categorize_file(original_filename, description)
        
        # Create category directory
        category_path = self.upload_base_path / category
        category_path.mkdir(exist_ok=True)
        
        # Generate safe filename
        file_ext = Path(original_filename).suffix
        safe_filename = f"{file_id}_{Path(original_filename).stem}{file_ext}"
        file_path = category_path / safe_filename
        
        # Save file
        with open(file_path, 'wb') as f:
            f.write(file_data)
        
        # Create metadata
        metadata = {
            'file_id': file_id,
            'original_filename': original_filename,
            'safe_filename': safe_filename,
            'category': category,
            'description': description,
            'tags': tags or [],
            'file_size': len(file_data),
            'file_type': file_ext,
            'mime_type': mimetypes.guess_type(original_filename)[0],
            'uploaded_by': user_id,
            'uploaded_at': datetime.now().isoformat(),
            'file_path': str(file_path),
            'status': 'uploaded',
            'processed': False,
            'plot_ready': False
        }
        
        # Save metadata file
        metadata_path = category_path / f"{file_id}_metadata.json"
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)
        
        return metadata
    
    def get_uploaded_files(self, user_id: str = None, category: str = None) -> List[Dict]:
        """Get list of uploaded files with metadata"""
        files = []
        
        # Search through all category directories
        for category_dir in self.upload_base_path.iterdir():
            if not category_dir.is_dir():
                continue
                
            if category and category_dir.name != category:
                continue
            
            # Find metadata files
            for metadata_file in category_dir.glob('*_metadata.json'):
                try:
                    with open(metadata_file, 'r') as f:
                        metadata = json.load(f)
                    
                    # Filter by user if specified
                    if user_id and metadata.get('uploaded_by') != user_id:
                        continue
                    
                    # Check if actual file exists
                    file_path = Path(metadata['file_path'])
                    if file_path.exists():
                        metadata['exists'] = True
                        metadata['file_size_mb'] = round(metadata['file_size'] / 1024 / 1024, 2)
                    else:
                        metadata['exists'] = False
                    
                    files.append(metadata)
                    
                except (json.JSONDecodeError, KeyError, FileNotFoundError):
                    continue
        
        # Sort by upload date (newest first)
        files.sort(key=lambda x: x.get('uploaded_at', ''), reverse=True)
        return files
    
    def delete_file(self, file_id: str, user_id: str) -> bool:
        """Delete uploaded file and its metadata"""
        # Find the file by ID
        for category_dir in self.upload_base_path.iterdir():
            if not category_dir.is_dir():
                continue
            
            metadata_file = category_dir / f"{file_id}_metadata.json"
            if metadata_file.exists():
                try:
                    with open(metadata_file, 'r') as f:
                        metadata = json.load(f)
                    
                    # Check ownership
                    if metadata.get('uploaded_by') != user_id:
                        return False
                    
                    # Delete actual file
                    file_path = Path(metadata['file_path'])
                    if file_path.exists():
                        file_path.unlink()
                    
                    # Delete metadata
                    metadata_file.unlink()
                    
                    return True
                    
                except (json.JSONDecodeError, KeyError, FileNotFoundError):
                    continue
        
        return False
    
    def update_file_metadata(self, file_id: str, user_id: str, 
                           description: str = None, tags: List[str] = None) -> bool:
        """Update file metadata"""
        # Find the file by ID
        for category_dir in self.upload_base_path.iterdir():
            if not category_dir.is_dir():
                continue
            
            metadata_file = category_dir / f"{file_id}_metadata.json"
            if metadata_file.exists():
                try:
                    with open(metadata_file, 'r') as f:
                        metadata = json.load(f)
                    
                    # Check ownership
                    if metadata.get('uploaded_by') != user_id:
                        return False
                    
                    # Update metadata
                    if description is not None:
                        metadata['description'] = description
                    if tags is not None:
                        metadata['tags'] = tags
                    
                    metadata['updated_at'] = datetime.now().isoformat()
                    
                    # Save updated metadata
                    with open(metadata_file, 'w') as f:
                        json.dump(metadata, f, indent=2)
                    
                    return True
                    
                except (json.JSONDecodeError, KeyError, FileNotFoundError):
                    continue
        
        return False
    
    def get_file_statistics(self) -> Dict:
        """Get upload statistics"""
        stats = {
            'total_files': 0,
            'total_size_mb': 0,
            'categories': {},
            'file_types': {},
            'recent_uploads': 0  # Last 24 hours
        }
        
        files = self.get_uploaded_files()
        recent_cutoff = datetime.now().timestamp() - 86400  # 24 hours ago
        
        for file_info in files:
            stats['total_files'] += 1
            stats['total_size_mb'] += file_info.get('file_size_mb', 0)
            
            # Category stats
            category = file_info.get('category', 'unknown')
            stats['categories'][category] = stats['categories'].get(category, 0) + 1
            
            # File type stats
            file_type = file_info.get('file_type', 'unknown')
            stats['file_types'][file_type] = stats['file_types'].get(file_type, 0) + 1
            
            # Recent uploads
            try:
                upload_time = datetime.fromisoformat(file_info['uploaded_at']).timestamp()
                if upload_time > recent_cutoff:
                    stats['recent_uploads'] += 1
            except (ValueError, KeyError):
                pass
        
        stats['total_size_mb'] = round(stats['total_size_mb'], 2)
        return stats

# Global service instance
file_upload_service = None

def get_file_upload_service():
    """Get or create file upload service instance"""
    global file_upload_service
    if file_upload_service is None:
        file_upload_service = FileUploadService()
    return file_upload_service