import React, { createContext, useContext, useState, ReactNode } from 'react';
import maplibregl from 'maplibre-gl';

interface GISLayer {
  id: string;
  name: string;
  category: string;
  visible: boolean;
  type: 'vector' | 'raster';
  source: string;
  style?: any;
  metadata?: {
    description?: string;
    tags?: string[];
    uploaded_at?: string;
  };
}

interface SiteMarker {
  id: string;
  coordinates: [number, number];
  suitabilityScore: number;
  windSpeed: number;
  maxTurbines: number;
  energyYield: number;
  totalCost: number;
  district: string;
}

interface MapContextType {
  gisLayers: GISLayer[];
  siteMarkers: SiteMarker[];
  availableSites: SiteMarker[];
  selectedSiteForReport: SiteMarker | null;
  mapInstance: any;
  addGISLayer: (layer: GISLayer) => void;
  removeGISLayer: (layerId: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  clearAllLayers: () => void;
  plotUploadedFiles: (files: any[]) => Promise<void>;
  saveMapSession: (layers: GISLayer[]) => Promise<void>;
  loadMapSession: () => Promise<void>;
  setMapInstance: (map: any) => void;
  zoomToDistrict: (district: string) => void;
  addSiteMarkers: (sites: SiteMarker[]) => void;
  clearSiteMarkers: () => void;
  showDistrictBoundary: (district: string) => void;
  hideDistrictBoundary: () => void;
  setAvailableSites: (sites: SiteMarker[]) => void;
  setSelectedSiteForReport: (site: SiteMarker | null) => void;
}

const MapContext = createContext<MapContextType | undefined>(undefined);

export const useMap = () => {
  const context = useContext(MapContext);
  if (context === undefined) {
    throw new Error('useMap must be used within a MapProvider');
  }
  return context;
};

interface MapProviderProps {
  children: ReactNode;
}

export const MapProvider: React.FC<MapProviderProps> = ({ children }) => {
  const [gisLayers, setGisLayers] = useState<GISLayer[]>([]);
  const [siteMarkers, setSiteMarkers] = useState<SiteMarker[]>([]);
  const [availableSites, setAvailableSites] = useState<SiteMarker[]>([]);
  const [selectedSiteForReport, setSelectedSiteForReport] = useState<SiteMarker | null>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);

  const addGISLayer = (layer: GISLayer) => {
    setGisLayers(prev => [...prev, layer]);
  };

  const removeGISLayer = (layerId: string) => {
    setGisLayers(prev => prev.filter(layer => layer.id !== layerId));
  };

  const toggleLayerVisibility = (layerId: string) => {
    setGisLayers(prev => 
      prev.map(layer => 
        layer.id === layerId 
          ? { ...layer, visible: !layer.visible }
          : layer
      )
    );
  };

  const clearAllLayers = () => {
    setGisLayers([]);
  };

  const plotUploadedFiles = async (files: any[]) => {
    try {
      console.log('🗺️ MapContext: Starting to plot files:', files);
      
      // Filter files to only include supported formats
      const supportedFiles = files.filter(file => {
        const fileType = file.file_type.toLowerCase();
        const isSupported = ['.shp', '.geojson', '.json', '.tif', '.tiff'].includes(fileType);
        if (!isSupported) {
          console.warn('⚠️ Skipping unsupported file type:', file.original_filename, fileType);
        }
        return isSupported;
      });
      
      console.log(`📊 Filtered ${supportedFiles.length} supported files from ${files.length} total`);
      
      // Convert uploaded files to GIS layers
      const newLayers: GISLayer[] = supportedFiles.map(file => {
        const layerType = getLayerType(file.file_type);
        const source = layerType === 'raster' 
          ? `http://localhost:5000/api/gis/raster/${file.file_id}`
          : `http://localhost:5000/api/gis/vector/${file.file_id}`;
          
        return {
          id: file.file_id,
          name: file.original_filename,
          category: file.category,
          visible: true,
          type: layerType,
          source: source,
          metadata: {
            description: file.description,
            tags: file.tags,
            uploaded_at: file.uploaded_at
          }
        };
      });

      console.log('📊 MapContext: New layers created:', newLayers);

      // Add all new layers
      setGisLayers(prev => {
        const updated = [...prev, ...newLayers];
        console.log('📊 MapContext: Updated layers state:', updated);
        console.log('📊 MapContext: Total layers now:', updated.length);
        return updated;
      });
      
      // Save session after plotting
      await saveMapSession([...gisLayers, ...newLayers]);
      
    } catch (error) {
      console.error('❌ MapContext: Error plotting files:', error);
    }
  };

  const saveMapSession = async (layers: GISLayer[]) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping session save');
        return;
      }

      console.log('Saving session with layers:', layers);

      const sessionData = {
        layers: layers,
        timestamp: new Date().toISOString()
      };

      const response = await fetch('http://localhost:5000/api/gis/save-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sessionData)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Session saved successfully:', result);
      } else {
        console.error('Failed to save session:', response.status);
      }
    } catch (error) {
      console.error('Error saving session:', error);
    }
  };

  const loadMapSession = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping session load');
        return;
      }

      console.log('Loading saved session...');

      const response = await fetch('http://localhost:5000/api/gis/load-session', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Session data received:', data);
        
        if (data.session && data.session.layers) {
          console.log('Restoring layers from session:', data.session.layers);
          setGisLayers(data.session.layers);
        } else {
          console.log('No saved session found');
        }
      } else {
        console.error('Failed to load session:', response.status);
      }
    } catch (error) {
      console.error('Error loading session:', error);
    }
  };

  const getLayerType = (fileType: string): 'vector' | 'raster' => {
    const rasterTypes = ['.tif', '.tiff', '.png', '.jpg', '.jpeg'];
    return rasterTypes.includes(fileType.toLowerCase()) ? 'raster' : 'vector';
  };

  // District coordinates for zooming (approximate centers)
  const districtCoordinates: { [key: string]: { center: [number, number], zoom: number } } = {
    'Highland': { center: [-4.5, 57.5], zoom: 8 },
    'Moray': { center: [-3.2, 57.6], zoom: 9 },
    'Aberdeenshire': { center: [-2.5, 57.2], zoom: 8 },
    'Angus': { center: [-2.8, 56.7], zoom: 9 },
    'Perth and Kinross': { center: [-3.8, 56.5], zoom: 8 }
  };

  const zoomToDistrict = (district: string) => {
    if (!mapInstance) return;
    
    const districtInfo = districtCoordinates[district];
    if (districtInfo) {
      mapInstance.flyTo({
        center: districtInfo.center,
        zoom: districtInfo.zoom,
        duration: 2000
      });
    }
  };

  const addSiteMarkers = (sites: SiteMarker[]) => {
    setSiteMarkers(sites);
    
    if (!mapInstance) return;

    // Remove existing site markers
    if (mapInstance.getSource('site-markers')) {
      mapInstance.removeLayer('site-markers');
      mapInstance.removeLayer('site-markers-labels');
      mapInstance.removeSource('site-markers');
    }

    // Add new site markers
    const geojsonData = {
      type: 'FeatureCollection',
      features: sites.map((site, index) => ({
        type: 'Feature',
        properties: {
          id: site.id,
          rank: index + 1,
          suitabilityScore: site.suitabilityScore,
          windSpeed: site.windSpeed,
          maxTurbines: site.maxTurbines,
          energyYield: site.energyYield,
          totalCost: site.totalCost,
          district: site.district
        },
        geometry: {
          type: 'Point',
          coordinates: site.coordinates
        }
      }))
    };

    mapInstance.addSource('site-markers', {
      type: 'geojson',
      data: geojsonData
    });

    // Add marker circles
    mapInstance.addLayer({
      id: 'site-markers',
      type: 'circle',
      source: 'site-markers',
      paint: {
        'circle-radius': 12,
        'circle-color': '#10B981', // Green color for suitable sites
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff'
      }
    });

    // Add rank labels
    mapInstance.addLayer({
      id: 'site-markers-labels',
      type: 'symbol',
      source: 'site-markers',
      layout: {
        'text-field': ['get', 'rank'],
        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        'text-size': 12,
        'text-anchor': 'center'
      },
      paint: {
        'text-color': '#ffffff'
      }
    });

    // Add click handlers for markers
    mapInstance.on('click', 'site-markers', (e: any) => {
      const properties = e.features[0].properties;
      const coordinates = e.features[0].geometry.coordinates.slice();

      // Create enhanced popup content
      const popupContent = `
        <div class="p-4 min-w-64">
          <div class="flex items-center mb-3">
            <div class="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center font-bold text-sm mr-2">
              ${properties.rank}
            </div>
            <h3 class="font-bold text-gray-900 text-lg">Site #${properties.rank}</h3>
            <span class="ml-auto text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium">
              Score: ${properties.suitabilityScore}
            </span>
          </div>
          
          <div class="grid grid-cols-2 gap-2 text-sm mb-3">
            <div class="bg-blue-50 p-2 rounded">
              <div class="text-blue-600 font-medium text-xs">Wind Speed</div>
              <div class="font-bold text-blue-800">${properties.windSpeed} m/s</div>
            </div>
            <div class="bg-purple-50 p-2 rounded">
              <div class="text-purple-600 font-medium text-xs">Max Turbines</div>
              <div class="font-bold text-purple-800">${properties.maxTurbines}</div>
            </div>
            <div class="bg-orange-50 p-2 rounded">
              <div class="text-orange-600 font-medium text-xs">Energy Yield</div>
              <div class="font-bold text-orange-800">${(properties.energyYield / 1000000).toFixed(1)} GWh</div>
            </div>
            <div class="bg-red-50 p-2 rounded">
              <div class="text-red-600 font-medium text-xs">Total Cost</div>
              <div class="font-bold text-red-800">£${(properties.totalCost / 1000000).toFixed(1)}M</div>
            </div>
          </div>
          
          <div class="border-t pt-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-gray-600">District: ${properties.district}</span>
              <span class="text-green-600 font-medium flex items-center">
                <span class="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                Outside red zones
              </span>
            </div>
          </div>
        </div>
      `;

      new maplibregl.Popup()
        .setLngLat(coordinates)
        .setHTML(popupContent)
        .addTo(mapInstance);
    });

    // Add hover tooltip
    let hoverPopup: any = null;

    mapInstance.on('mouseenter', 'site-markers', (e: any) => {
      mapInstance.getCanvas().style.cursor = 'pointer';
      
      const properties = e.features[0].properties;
      const coordinates = e.features[0].geometry.coordinates.slice();

      // Create hover tooltip
      const tooltipContent = `
        <div class="p-2 text-sm">
          <div class="font-bold text-gray-900 mb-1">Site #${properties.rank}</div>
          <div class="text-gray-600">Score: ${properties.suitabilityScore} | Wind: ${properties.windSpeed} m/s</div>
          <div class="text-xs text-gray-500 mt-1">Click for details</div>
        </div>
      `;

      hoverPopup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        className: 'hover-popup'
      })
        .setLngLat(coordinates)
        .setHTML(tooltipContent)
        .addTo(mapInstance);
    });

    mapInstance.on('mouseleave', 'site-markers', () => {
      mapInstance.getCanvas().style.cursor = '';
      
      if (hoverPopup) {
        hoverPopup.remove();
        hoverPopup = null;
      }
    });
  };

  const clearSiteMarkers = () => {
    setSiteMarkers([]);
    
    if (!mapInstance) return;

    if (mapInstance.getSource('site-markers')) {
      mapInstance.removeLayer('site-markers');
      mapInstance.removeLayer('site-markers-labels');
      mapInstance.removeSource('site-markers');
    }
  };

  // District boundary polygons (simplified for demo)
  const districtBoundaries: { [key: string]: any } = {
    'Highland': {
      type: 'Feature',
      properties: { name: 'Highland' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-5.8, 56.8], [-3.0, 56.8], [-3.0, 58.6], [-5.8, 58.6], [-5.8, 56.8]
        ]]
      }
    },
    'Moray': {
      type: 'Feature',
      properties: { name: 'Moray' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-3.8, 57.3], [-2.8, 57.3], [-2.8, 57.8], [-3.8, 57.8], [-3.8, 57.3]
        ]]
      }
    },
    'Aberdeenshire': {
      type: 'Feature',
      properties: { name: 'Aberdeenshire' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-3.5, 56.8], [-1.8, 56.8], [-1.8, 57.7], [-3.5, 57.7], [-3.5, 56.8]
        ]]
      }
    },
    'Angus': {
      type: 'Feature',
      properties: { name: 'Angus' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-3.2, 56.4], [-2.4, 56.4], [-2.4, 56.9], [-3.2, 56.9], [-3.2, 56.4]
        ]]
      }
    },
    'Perth and Kinross': {
      type: 'Feature',
      properties: { name: 'Perth and Kinross' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [-4.8, 56.1], [-3.0, 56.1], [-3.0, 56.9], [-4.8, 56.9], [-4.8, 56.1]
        ]]
      }
    }
  };

  const showDistrictBoundary = (district: string) => {
    if (!mapInstance || !districtBoundaries[district]) return;

    // Remove existing boundary
    hideDistrictBoundary();

    const boundary = districtBoundaries[district];

    // Add district boundary source
    mapInstance.addSource('district-boundary', {
      type: 'geojson',
      data: boundary
    });

    // Add boundary fill layer
    mapInstance.addLayer({
      id: 'district-boundary-fill',
      type: 'fill',
      source: 'district-boundary',
      paint: {
        'fill-color': '#3B82F6',
        'fill-opacity': 0.1
      }
    });

    // Add boundary stroke layer
    mapInstance.addLayer({
      id: 'district-boundary-stroke',
      type: 'line',
      source: 'district-boundary',
      paint: {
        'line-color': '#3B82F6',
        'line-width': 2,
        'line-dasharray': [5, 5]
      }
    });

    // Add district label
    mapInstance.addLayer({
      id: 'district-boundary-label',
      type: 'symbol',
      source: 'district-boundary',
      layout: {
        'text-field': district,
        'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        'text-size': 14,
        'text-anchor': 'center'
      },
      paint: {
        'text-color': '#1E40AF',
        'text-halo-color': '#ffffff',
        'text-halo-width': 2
      }
    });
  };

  const hideDistrictBoundary = () => {
    if (!mapInstance) return;

    // Remove district boundary layers and source
    const layersToRemove = ['district-boundary-fill', 'district-boundary-stroke', 'district-boundary-label'];
    
    layersToRemove.forEach(layerId => {
      if (mapInstance.getLayer(layerId)) {
        mapInstance.removeLayer(layerId);
      }
    });

    if (mapInstance.getSource('district-boundary')) {
      mapInstance.removeSource('district-boundary');
    }
  };

  const value: MapContextType = {
    gisLayers,
    siteMarkers,
    availableSites,
    selectedSiteForReport,
    mapInstance,
    addGISLayer,
    removeGISLayer,
    toggleLayerVisibility,
    clearAllLayers,
    plotUploadedFiles,
    saveMapSession,
    loadMapSession,
    setMapInstance,
    zoomToDistrict,
    addSiteMarkers,
    clearSiteMarkers,
    showDistrictBoundary,
    hideDistrictBoundary,
    setAvailableSites,
    setSelectedSiteForReport
  };

  return (
    <MapContext.Provider value={value}>
      {children}
    </MapContext.Provider>
  );
};