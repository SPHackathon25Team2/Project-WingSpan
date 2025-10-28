#!/usr/bin/env python3
"""
Debug the file service to see what's happening
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.file_upload_service import get_file_upload_service

def debug_file_service():
    print("🔍 Debugging File Upload Service...")
    
    file_service = get_file_upload_service()
    
    print(f"Upload base path: {file_service.upload_base_path}")
    print(f"Path exists: {file_service.upload_base_path.exists()}")
    
    # Get all files
    print("\n📊 Getting all files...")
    all_files = file_service.get_uploaded_files()
    print(f"Found {len(all_files)} files")
    
    if all_files:
        print("\nFirst few files:")
        for i, file_info in enumerate(all_files[:5]):
            print(f"  {i+1}. {file_info.get('original_filename', 'Unknown')}")
            print(f"     ID: {file_info.get('file_id', 'Unknown')}")
            print(f"     Category: {file_info.get('category', 'Unknown')}")
            print(f"     Path: {file_info.get('file_path', 'Unknown')}")
            print(f"     Exists: {file_info.get('exists', False)}")
            print()
    
    # Test with specific user ID
    print(f"\n📊 Getting files for user: 2d27b7ff-a2cc-4cd9-b88f-7698e99616ad")
    user_files = file_service.get_uploaded_files(user_id="2d27b7ff-a2cc-4cd9-b88f-7698e99616ad")
    print(f"Found {len(user_files)} files for this user")

if __name__ == "__main__":
    debug_file_service()