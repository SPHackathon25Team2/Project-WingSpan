import React, { useState, useRef, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useMap } from '../../contexts/MapContext';

interface UploadedFile {
  file_id: string;
  original_filename: string;
  category: string;
  description: string;
  tags: string[];
  file_size_mb: number;
  file_type: string;
  uploaded_at: string;
  status: string;
  exists: boolean;
}

interface UploadStatistics {
  total_files: number;
  total_size_mb: number;
  categories: Record<string, number>;
  file_types: Record<string, number>;
  recent_uploads: number;
}

export const DataUploadPanel: React.FC = () => {
  const { token } = useAuth();
  const { plotUploadedFiles, clearAllLayers, saveMapSession, loadMapSession, gisLayers } = useMap();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [statistics, setStatistics] = useState<UploadStatistics | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'scan' | 'cleanse' | 'plot'>('scan');

  const API_BASE_URL = 'http://localhost:5000/api/upload';

  // Fetch uploaded files
  const fetchUploadedFiles = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/files`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setUploadedFiles(data.files || []);
      }
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  }, [token]);

  // Fetch statistics
  const fetchStatistics = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/statistics`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStatistics(data.statistics);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  }, [token]);

  // Load data on component mount
  React.useEffect(() => {
    if (token) {
      fetchUploadedFiles();
      fetchStatistics();
      loadMapSession(); // Load saved session on mount
    }
  }, [token, fetchUploadedFiles, fetchStatistics, loadMapSession]);

  // Handle file selection
  const handleFileSelect = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setSelectedFiles(fileArray);
      setError('');
    }
  };

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  // Clear all files
  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to delete all uploaded files? This action cannot be undone.')) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      
      // Delete all files one by one
      const deletePromises = uploadedFiles.map(file => 
        fetch(`${API_BASE_URL}/files/${file.file_id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      );

      await Promise.all(deletePromises);
      
      // Clear layers from map
      clearAllLayers();
      
      setSuccess('All files cleared successfully!');
      await fetchUploadedFiles();
      await fetchStatistics();
      
    } catch (error) {
      setError('Error clearing files. Please try again.');
    }
  };

  // Plot all files on map
  const handlePlotAll = async () => {
    if (uploadedFiles.length === 0) {
      setError('No files to plot. Upload some GIS data first.');
      return;
    }
    
    try {
      console.log('🗺️ Starting to plot files:', uploadedFiles);
      console.log('📊 Current GIS layers before plotting:', gisLayers);
      
      // Plot all uploaded files on the map
      await plotUploadedFiles(uploadedFiles);
      
      console.log('✅ Plot function completed');
      console.log('📊 Current GIS layers after plotting:', gisLayers);
      
      setSuccess(`Successfully plotted ${uploadedFiles.length} layers on the map!`);
      
      // Clear any existing errors
      setError('');
    } catch (error) {
      console.error('❌ Error plotting files:', error);
      setError('Error plotting files on map. Please try again.');
    }
  };

  // Upload files
  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError('Please select files to upload');
      return;
    }

    setIsUploading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      
      selectedFiles.forEach(file => {
        formData.append('files', file);
      });
      
      if (description) {
        formData.append('description', description);
      }
      
      if (tags) {
        formData.append('tags', tags);
      }

      const response = await fetch(`${API_BASE_URL}/files`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(`Successfully uploaded ${data.uploaded_files.length} file(s)`);
        setSelectedFiles([]);
        setDescription('');
        setTags('');
        
        // Refresh file list and statistics
        await fetchUploadedFiles();
        await fetchStatistics();
      } else {
        setError(data.error || 'Upload failed');
      }
    } catch (error) {
      setError('Network error during upload');
    } finally {
      setIsUploading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons = {
      wind_data: '🌪️',
      environmental: '🌿',
      infrastructure: '⚡',
      terrain: '🏔️',
      boundaries: '🗺️',
      constraints: '🚫',
      general: '📄'
    };
    return icons[category as keyof typeof icons] || '📄';
  };

  const getCategoryName = (category: string) => {
    const names = {
      wind_data: 'Wind Data',
      environmental: 'Environmental',
      infrastructure: 'Infrastructure',
      terrain: 'Terrain',
      boundaries: 'Boundaries',
      constraints: 'Constraints',
      general: 'General'
    };
    return names[category as keyof typeof names] || 'General';
  };

  return (
    <div className="p-4 space-y-4">
      {/* Clean Vertical Statistics */}
      {statistics && (
        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">GIS Data Overview</h2>
          
          {/* Vertical Stats Layout */}
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-gray-200">
              <span className="text-sm text-gray-600">Total Files</span>
              <span className="text-lg font-bold text-blue-600">{statistics.total_files}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200">
              <span className="text-sm text-gray-600">Total Size</span>
              <span className="text-lg font-bold text-green-600">{statistics.total_size_mb} MB</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-200">
              <span className="text-sm text-gray-600">Categories</span>
              <span className="text-lg font-bold text-purple-600">{Object.keys(statistics.categories).length}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-gray-600">Recent Uploads</span>
              <span className="text-lg font-bold text-orange-600">{statistics.recent_uploads}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
            <div className="flex space-x-3">
              <button 
                onClick={handleClearAll}
                disabled={uploadedFiles.length === 0}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center"
              >
                Clear All
              </button>
              <button 
                onClick={() => {
                  // Trigger map reload by dispatching a custom event
                  window.dispatchEvent(new CustomEvent('reloadGISData'));
                  setSuccess('GIS data reload triggered!');
                }}
                disabled={uploadedFiles.length === 0}
                className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center"
              >
                🗺️ Plot on Map ({uploadedFiles.length})
              </button>
            </div>
            <button 
              onClick={() => saveMapSession(gisLayers)}
              disabled={gisLayers.length === 0}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              Save Session ({gisLayers.length} layers)
            </button>
            <div className="flex space-x-2">
              <button 
                onClick={async () => {
                  console.log('🧪 Testing GIS API directly...');
                  const token = localStorage.getItem('token');
                  if (uploadedFiles.length > 0) {
                    const firstFile = uploadedFiles[0];
                    console.log('Testing with file:', firstFile);
                    try {
                      const response = await fetch(`http://localhost:5000/api/gis/vector/${firstFile.file_id}`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                      });
                      const data = await response.json();
                      console.log('✅ GIS API Response:', data);
                      console.log('📊 Features count:', data.features?.length || 0);
                    } catch (error) {
                      console.error('❌ GIS API Error:', error);
                    }
                  }
                }}
                disabled={uploadedFiles.length === 0}
                className="flex-1 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
              >
                🧪 Test API
              </button>
              <button 
                onClick={async () => {
                  console.log('🎯 Plotting only working layers...');
                  // Only plot known working files (shapefiles that loaded successfully)
                  const workingFiles = uploadedFiles.filter(file => 
                    file.original_filename.includes('WINDFARMPROPOSALS') || 
                    file.original_filename.includes('SSSI')
                  );
                  console.log('Working files to plot:', workingFiles);
                  if (workingFiles.length > 0) {
                    await plotUploadedFiles(workingFiles);
                    setSuccess(`Plotted ${workingFiles.length} working layers!`);
                  } else {
                    setError('No working layers found');
                  }
                }}
                disabled={uploadedFiles.length === 0}
                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
              >
                🎯 Plot Working
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Professional Tab Navigation */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('scan')}
              className={`flex-1 py-3 px-4 text-sm font-medium text-center transition-colors ${
                activeTab === 'scan'
                  ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Scan
            </button>
            <button
              onClick={() => setActiveTab('cleanse')}
              className={`flex-1 py-3 px-4 text-sm font-medium text-center transition-colors ${
                activeTab === 'cleanse'
                  ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Cleanse
            </button>
            <button
              onClick={() => setActiveTab('plot')}
              className={`flex-1 py-3 px-4 text-sm font-medium text-center transition-colors ${
                activeTab === 'plot'
                  ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Plot
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-4">
          {activeTab === 'scan' && (
            <div className="space-y-4">
              <h3 className="text-md font-semibold text-gray-800">Scan Existing Data</h3>
              <p className="text-sm text-gray-600 mb-4">
                Upload and scan your GIS data files for analysis and visualization.
              </p>

              {/* Upload Area moved here */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-gray-700">Upload New Files</h4>
                <div
                  className={`border-2 border-dashed rounded-lg p-6 text-center transition-all ${
                    isDragging
                      ? 'border-blue-400 bg-blue-50 scale-105'
                      : 'border-gray-300 hover:border-blue-300 hover:bg-gray-50'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <div className="text-3xl mb-2">📁</div>
                  <p className="text-gray-600 mb-3">
                    Drop files here or{' '}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-blue-600 hover:text-blue-700 font-medium underline"
                    >
                      browse
                    </button>
                  </p>
                  <p className="text-xs text-gray-500">
                    .shp, .geojson, .kml, .csv, .tif supported
                  </p>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                    accept=".shp,.shx,.dbf,.prj,.geojson,.json,.kml,.kmz,.csv,.tif,.tiff,.gpx"
                  />
                </div>

                {/* Selected Files - Compact */}
                {selectedFiles.length > 0 && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-blue-800 mb-2">
                      {selectedFiles.length} file(s) selected
                    </div>
                    <div className="space-y-1 max-h-20 overflow-y-auto">
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between text-xs">
                          <span className="text-gray-700 truncate">{file.name}</span>
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-500">({(file.size / 1024 / 1024).toFixed(1)}MB)</span>
                            <button
                              onClick={() => setSelectedFiles(files => files.filter((_, i) => i !== index))}
                              className="text-red-500 hover:text-red-700"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Simplified Metadata */}
                {selectedFiles.length > 0 && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add description (optional)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                    <input
                      type="text"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      placeholder="Add tags: wind, scotland, 2024"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                )}

                {/* Upload Button & Messages */}
                {selectedFiles.length > 0 && (
                  <div>
                    <button
                      onClick={handleUpload}
                      disabled={isUploading}
                      className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
                    >
                      {isUploading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Uploading...
                        </div>
                      ) : (
                        'Upload Files'
                      )}
                    </button>
                  </div>
                )}

                {/* Compact Messages */}
                {error && (
                  <div className="bg-red-50 border-l-4 border-red-400 text-red-700 px-3 py-2 text-sm">
                    {error}
                  </div>
                )}
                
                {success && (
                  <div className="bg-green-50 border-l-4 border-green-400 text-green-700 px-3 py-2 text-sm">
                    {success}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'cleanse' && (
            <div className="space-y-4">
              <h3 className="text-md font-semibold text-gray-800">Data Cleansing & ML Prep</h3>
              <p className="text-sm text-gray-600 mb-4">
                Remove duplicates, handle outliers, and prepare data for machine learning analysis.
              </p>
              
              <div className="space-y-3">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-yellow-800 mb-2">Data Quality Check</h4>
                  <p className="text-xs text-yellow-700">Scan for missing values, duplicates, and inconsistencies</p>
                  <button className="mt-2 bg-yellow-500 text-white px-3 py-1 rounded text-xs hover:bg-yellow-600">
                    Run Quality Check
                  </button>
                </div>
                
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-orange-800 mb-2">Remove Duplicates</h4>
                  <p className="text-xs text-orange-700">Identify and remove duplicate spatial features</p>
                  <button className="mt-2 bg-orange-500 text-white px-3 py-1 rounded text-xs hover:bg-orange-600">
                    Remove Duplicates
                  </button>
                </div>
                
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-purple-800 mb-2">ML Preparation</h4>
                  <p className="text-xs text-purple-700">Normalize data and prepare features for analysis</p>
                  <button className="mt-2 bg-purple-500 text-white px-3 py-1 rounded text-xs hover:bg-purple-600">
                    Prepare for ML
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'plot' && (
            <div className="space-y-4">
              <h3 className="text-md font-semibold text-gray-800">Plot & Visualize</h3>
              <p className="text-sm text-gray-600 mb-4">
                Visualize your GIS data on interactive maps and create analysis plots.
              </p>
              
              <div className="space-y-3">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-green-800 mb-2">Map Visualization</h4>
                  <p className="text-xs text-green-700">Display all layers on the interactive map</p>
                  <button 
                    onClick={handlePlotAll}
                    disabled={uploadedFiles.length === 0}
                    className="mt-2 bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600 disabled:bg-gray-300"
                  >
                    Plot on Map
                  </button>
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-800 mb-2">Statistical Plots</h4>
                  <p className="text-xs text-blue-700">Generate charts and statistical visualizations</p>
                  <button className="mt-2 bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600">
                    Create Charts
                  </button>
                </div>
                
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-indigo-800 mb-2">Export Results</h4>
                  <p className="text-xs text-indigo-700">Export processed data and visualizations</p>
                  <button className="mt-2 bg-indigo-500 text-white px-3 py-1 rounded text-xs hover:bg-indigo-600">
                    Export Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>



      {/* Clean Files List */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
          Your Files ({uploadedFiles.length})
        </h3>

        {uploadedFiles.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <div className="text-2xl mb-2">📄</div>
            <p className="text-sm">No files yet - upload your first GIS dataset!</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {uploadedFiles.map((file) => (
              <div key={file.file_id} className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center mb-1">
                      <span className="text-sm mr-2">{getCategoryIcon(file.category)}</span>
                      <h4 className="font-medium text-gray-900 text-sm truncate">{file.original_filename}</h4>
                    </div>
                    
                    <div className="flex items-center space-x-3 text-xs text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded text-xs">{getCategoryName(file.category)}</span>
                      <span>{file.file_size_mb}MB</span>
                      <span>{new Date(file.uploaded_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};