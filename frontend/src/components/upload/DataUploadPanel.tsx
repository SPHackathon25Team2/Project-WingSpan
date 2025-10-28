import React, { useState, useRef, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useMap } from '../../contexts/MapContext';

interface UploadedFile {
  file_id: string;
  original_filename: string;
  safe_filename?: string;
  filename?: string;
  name?: string;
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
  const { plotUploadedFiles, clearAllLayers, loadMapSession } = useMap();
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
      
      // Plot all uploaded files on the map using MapContext
      await plotUploadedFiles(uploadedFiles);
      
      // Also trigger the OfflineGISMap to reload its data
      window.dispatchEvent(new CustomEvent('reloadGISData'));
      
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



  const getCategoryName = (category: string) => {
    const names = {
      environmental_constraints: 'Environmental Constraints',
      public_infrastructure_roads: 'Roads',
      public_infrastructure_railways: 'Railways', 
      public_infrastructure_settlements: 'Settlements',
      wind_infrastructure: 'Wind Infrastructure',
      water: 'Water Bodies',
      wind: 'Wind Resource Data',
      general: 'General'
    };
    return names[category as keyof typeof names] || 'General';
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      environmental_constraints: 'bg-red-100 text-red-800 border-red-200',
      public_infrastructure_roads: 'bg-yellow-50 text-yellow-700 border-yellow-100',
      public_infrastructure_railways: 'bg-purple-50 text-purple-700 border-purple-100',
      public_infrastructure_settlements: 'bg-pink-50 text-pink-700 border-pink-100',
      wind_infrastructure: 'bg-green-100 text-green-800 border-green-200',
      water: 'bg-blue-100 text-blue-800 border-blue-200',
      wind: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      general: 'bg-purple-100 text-purple-800 border-purple-200'
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <div className="p-4 space-y-4">
      {/* Compact Statistics */}
      {statistics && (
        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-800 mb-2">GIS Data Overview</h3>
          <div className="grid grid-cols-2 gap-4 text-center mb-3">
            <div>
              <div className="text-lg font-bold text-blue-600">{statistics.total_files}</div>
              <div className="text-xs text-gray-500">Total Files</div>
            </div>
            <div>
              <div className="text-lg font-bold text-green-600">{statistics.total_size_mb}</div>
              <div className="text-xs text-gray-500">Total Size (MB)</div>
            </div>
            <div>
              <div className="text-lg font-bold text-purple-600">{Object.keys(statistics.categories).length}</div>
              <div className="text-xs text-gray-500">Categories</div>
            </div>
            <div>
              <div className="text-lg font-bold text-orange-600">{statistics.recent_uploads}</div>
              <div className="text-xs text-gray-500">Recent Uploads</div>
            </div>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={handleClearAll}
              disabled={uploadedFiles.length === 0}
              className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white py-1.5 px-3 rounded text-xs font-medium"
            >
              Clear
            </button>
            <button 
              onClick={handlePlotAll}
              disabled={uploadedFiles.length === 0}
              className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-1.5 px-3 rounded text-xs font-medium"
            >
              Plot ({statistics?.total_files || uploadedFiles.length})
            </button>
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
              Prep
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-4">
          {activeTab === 'scan' && (
            <div className="space-y-4">
              <h3 className="text-md font-semibold text-gray-800">Scan Data</h3>
              
              {/* Scan Existing Files Button */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-800 mb-3">Scan Existing Files</h4>
                <button 
                  onClick={() => {
                    setSuccess('Refreshing file list...');
                    fetchUploadedFiles();
                    fetchStatistics();
                  }}
                  disabled={uploadedFiles.length === 0}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white px-4 py-2 rounded text-sm font-medium"
                >
                  Refresh Files ({statistics?.total_files || uploadedFiles.length})
                </button>
              </div>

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
                  <p className="text-xs text-gray-400 mt-1">
                    Files with same names will be replaced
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
              <h3 className="text-md font-semibold text-gray-800">Data Cleansing</h3>
              <p className="text-sm text-gray-600 mb-4">
                Remove duplicates and handle outliers in your GIS data.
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
              </div>
            </div>
          )}

          {activeTab === 'plot' && (
            <div className="space-y-4">
              <h3 className="text-md font-semibold text-gray-800">ML Feature Engineering</h3>
              <p className="text-sm text-gray-600 mb-4">
                Generate features for wind farm site suitability ML model training.
              </p>
              
              <div className="space-y-3">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-blue-800 mb-1">Proximity Analysis</h4>
                  <p className="text-xs text-blue-700 mb-2">Calculate distances to constraint areas, settlements, and water bodies</p>
                  <button className="bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600">
                    Calculate Proximities
                  </button>
                </div>
                
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-green-800 mb-1">Wind Resource Scoring</h4>
                  <p className="text-xs text-green-700 mb-2">Score sites based on wind speed, direction consistency, and turbulence</p>
                  <button className="bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600">
                    Score Wind Resources
                  </button>
                </div>
                
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-purple-800 mb-1">Terrain Features</h4>
                  <p className="text-xs text-purple-700 mb-2">Extract slope, elevation, aspect, and roughness features</p>
                  <button className="bg-purple-500 text-white px-3 py-1 rounded text-xs hover:bg-purple-600">
                    Extract Terrain
                  </button>
                </div>
                
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-orange-800 mb-1">Constraint Scoring</h4>
                  <p className="text-xs text-orange-700 mb-2">Score environmental and regulatory constraints for each site</p>
                  <button className="bg-orange-500 text-white px-3 py-1 rounded text-xs hover:bg-orange-600">
                    Score Constraints
                  </button>
                </div>
                
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-indigo-800 mb-1">Generate Training Data</h4>
                  <p className="text-xs text-indigo-700 mb-2">Create X (features) and y (suitability scores) for ML model</p>
                  <button className="bg-indigo-500 text-white px-3 py-1 rounded text-xs hover:bg-indigo-600">
                    Export Training Set
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>



      {/* Compact Files List */}
      <div className="bg-white border border-gray-200 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-800">
            Your Files ({uploadedFiles.length}{statistics && statistics.total_files !== uploadedFiles.length ? ` of ${statistics.total_files}` : ''})
          </h3>
          {statistics && statistics.total_files !== uploadedFiles.length && (
            <button 
              onClick={() => {
                fetchUploadedFiles();
                fetchStatistics();
              }}
              className="text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Refresh
            </button>
          )}
        </div>



        {uploadedFiles.length === 0 ? (
          <div className="text-center py-4 text-gray-500">
            <div className="text-lg mb-1">📄</div>
            <p className="text-xs">No files yet</p>
          </div>
        ) : (
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {uploadedFiles.map((file, index) => {
              // Try multiple possible filename fields
              const displayName = file.original_filename || 
                                file.safe_filename || 
                                file.filename || 
                                file.name || 
                                `File ${index + 1}`;
              
              return (
                <div key={file.file_id} className="flex items-center py-2 px-3 hover:bg-gray-50 rounded-lg text-xs border border-gray-200 mb-1">
                  <div className="flex-1 min-w-0 mr-3">
                    <div className="font-semibold text-gray-900 text-sm truncate" title={displayName}>
                      {displayName}
                    </div>
                  </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap mr-2 flex-shrink-0 border ${getCategoryColor(file.category)}`}>
                  {getCategoryName(file.category)}
                </span>
                <span className="text-xs text-gray-500 mr-2 flex-shrink-0 min-w-[40px] text-right">
                  {file.file_size_mb}MB
                </span>
                <span className="text-xs text-gray-500 flex-shrink-0 min-w-[70px] text-right">
                  {new Date(file.uploaded_at).toLocaleDateString('en-GB')}
                </span>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};