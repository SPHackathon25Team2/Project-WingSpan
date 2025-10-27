import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './leaflet-fix.css';

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface GISData {
  id: string;
  name: string;
  category: string;
  geojson: any;
}

interface SimpleGISMapProps {
  className?: string;
}

export const SimpleGISMap: React.FC<SimpleGISMapProps> = ({ className = '' }) => {
  const [gisData, setGisData] = useState<GISData[]>([]);
  const [loading, setLoading] = useState(false);

  // Category colors
  const getCategoryColor = (category: string) => {
    const colors = {
      wind_data: '#3b82f6',      // Blue
      environmental: '#22c55e',   // Green
      infrastructure: '#f97316',  // Orange
      terrain: '#a855f7',        // Purple
      boundaries: '#ef4444',     // Red
      constraints: '#6b7280',    // Gray
      general: '#9ca3af'         // Light Gray
    };
    return colors[category as keyof typeof colors] || '#9ca3af';
  };

  // Style function for GeoJSON layers
  const getLayerStyle = (category: string) => ({
    color: getCategoryColor(category),
    weight: 2,
    opacity: 0.8,
    fillOpacity: 0.3
  });

  // Load GIS data from backend
  const loadGISData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No token found');
        return;
      }

      console.log('🗺️ Loading GIS data...');

      // Get list of uploaded files
      const filesResponse = await fetch('http://localhost:5000/api/upload/files', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!filesResponse.ok) {
        console.error('Failed to fetch files');
        return;
      }

      const filesData = await filesResponse.json();
      const files = filesData.files || [];
      
      console.log(`📊 Found ${files.length} files`);

      // Filter to only shapefiles that we know work
      const shapefiles = files.filter((file: any) => 
        file.file_type === '.shp' && 
        (file.original_filename.includes('WINDFARMPROPOSALS') || 
         file.original_filename.includes('SSSI') ||
         file.original_filename.includes('NNR') ||
         file.original_filename.includes('NATIONALPARK'))
      );

      console.log(`📍 Processing ${shapefiles.length} shapefiles`);

      // Load GeoJSON data for each shapefile
      const gisDataPromises = shapefiles.map(async (file: any) => {
        try {
          console.log(`🔄 Loading ${file.original_filename}...`);
          
          const response = await fetch(`http://localhost:5000/api/gis/vector/${file.file_id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (!response.ok) {
            console.error(`❌ Failed to load ${file.original_filename}:`, response.status);
            return null;
          }

          const geojson = await response.json();
          console.log(`✅ Loaded ${file.original_filename}: ${geojson.features?.length || 0} features`);

          return {
            id: file.file_id,
            name: file.original_filename,
            category: file.category,
            geojson: geojson
          };
        } catch (error) {
          console.error(`❌ Error loading ${file.original_filename}:`, error);
          return null;
        }
      });

      const results = await Promise.all(gisDataPromises);
      const validData = results.filter(data => data !== null) as GISData[];
      
      console.log(`🎉 Successfully loaded ${validData.length} GIS layers`);
      setGisData(validData);

    } catch (error) {
      console.error('❌ Error loading GIS data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount and when triggered
  useEffect(() => {
    loadGISData();

    // Listen for reload events from upload panel
    const handleReload = () => {
      console.log('🔄 Reload triggered from upload panel');
      loadGISData();
    };

    window.addEventListener('reloadGISData', handleReload);
    return () => window.removeEventListener('reloadGISData', handleReload);
  }, []);

  return (
    <div className={`relative ${className}`}>
      {/* Loading indicator */}
      {loading && (
        <div className="absolute top-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            <span className="text-sm font-medium">Loading GIS data...</span>
          </div>
        </div>
      )}

      {/* Reload button */}
      <div className="absolute top-4 right-4 z-[1000]">
        <button
          onClick={loadGISData}
          disabled={loading}
          className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-3 py-2 rounded-lg text-sm font-medium shadow-lg transition-colors"
        >
          {loading ? 'Loading...' : 'Reload GIS Data'}
        </button>
      </div>

      {/* Map */}
      <MapContainer
        center={[56.4907, -4.2026]} // Scotland center
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        className="rounded-lg"
      >
        <LayersControl position="topright">
          {/* Base layers */}
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
          
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>

          {/* GIS data layers */}
          {gisData.map((data) => (
            <LayersControl.Overlay 
              key={data.id} 
              checked 
              name={`${getCategoryIcon(data.category)} ${data.name}`}
            >
              <GeoJSON
                data={data.geojson}
                style={() => getLayerStyle(data.category)}
                onEachFeature={(feature, layer) => {
                  // Add popup with feature properties
                  const properties = feature.properties || {};
                  const popupContent = Object.entries(properties)
                    .slice(0, 5) // Show first 5 properties
                    .map(([key, value]) => `<strong>${key}:</strong> ${value}`)
                    .join('<br>');
                  
                  if (popupContent) {
                    layer.bindPopup(`
                      <div>
                        <h4 style="margin: 0 0 8px 0; color: ${getCategoryColor(data.category)}">
                          ${data.name}
                        </h4>
                        ${popupContent}
                      </div>
                    `);
                  }
                }}
              />
            </LayersControl.Overlay>
          ))}
        </LayersControl>
      </MapContainer>

      {/* Data summary */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
        <div className="text-sm">
          <div className="font-semibold mb-1">GIS Layers Loaded:</div>
          {gisData.length === 0 ? (
            <div className="text-gray-500">No data loaded</div>
          ) : (
            gisData.map((data) => (
              <div key={data.id} className="flex items-center space-x-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: getCategoryColor(data.category) }}
                ></div>
                <span className="text-xs">{data.name}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// Helper function for category icons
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