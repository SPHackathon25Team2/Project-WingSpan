import React, { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import { useMap } from '../../contexts/MapContext';
import { QuickLogin } from '../auth/QuickLogin';
import { FeaturePopup, FeatureTooltip, useMapInteractions } from './MapInteractions';
import { SelectedFeature, HoveredFeature, PopupPosition } from '../../types/mapInteraction';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapLibreGISMapProps {
  className?: string;
}

interface GISLayer {
  id: string;
  name: string;
  filename: string;
  category: string;
  type: 'vector' | 'raster';
  visible: boolean;
  color: string;
  icon: string;
  description: string;
}

interface CategorySummary {
  [key: string]: {
    name: string;
    color: string;
    icon: string;
    description: string;
    count: number;
    layers: GISLayer[];
  };
}

// Layer Controls Dropdown Component
interface LayerControlsDropdownProps {
  categories: CategorySummary;
  onToggleLayer: (layerId: string) => void;
}

const LayerControlsDropdown: React.FC<LayerControlsDropdownProps> = ({ categories, onToggleLayer }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  };

  const totalLayers = Object.values(categories).reduce((sum, cat) => sum + cat.count, 0);
  const visibleLayers = Object.values(categories).reduce((sum, cat) => 
    sum + cat.layers.filter(layer => layer.visible).length, 0
  );

  return (
    <div className="absolute top-4 right-4 z-[999]">
      {/* Dropdown Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 p-3 hover:bg-white transition-colors"
      >
        <div className="flex items-center space-x-2">
          <span className="text-sm font-semibold text-gray-800">GIS Layers</span>
          <div className="flex items-center space-x-1">
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
              {visibleLayers}/{totalLayers}
            </span>
            <svg 
              className={`w-4 h-4 text-gray-600 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 bg-white/95 backdrop-blur-sm rounded-lg shadow-xl border border-gray-200 min-w-80 max-w-sm max-h-96 overflow-hidden">
          <div className="p-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800">Layer Controls</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          <div className="max-h-80 overflow-y-auto">
            {Object.entries(categories).map(([, categoryInfo]) => {
              if (categoryInfo.count === 0) return null;
              
              const isExpanded = expandedCategories.has(categoryInfo.name);
              const visibleInCategory = categoryInfo.layers.filter(layer => layer.visible).length;
              
              return (
                <div key={categoryInfo.name} className="border-b border-gray-100 last:border-b-0">
                  {/* Category Header */}
                  <button
                    onClick={() => toggleCategory(categoryInfo.name)}
                    className="w-full p-3 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <svg 
                          className={`w-3 h-3 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="text-sm mr-2">{categoryInfo.icon}</span>
                        <span className="text-sm font-medium text-gray-700">
                          {categoryInfo.name}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                          {visibleInCategory}/{categoryInfo.count}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Category Layers */}
                  {isExpanded && (
                    <div className="bg-gray-50/50 px-3 pb-3">
                      <div className="space-y-2">
                        {categoryInfo.layers.map(layer => (
                          <div key={layer.id} className="flex items-center justify-between py-1">
                            <div className="flex items-center space-x-2 flex-1 min-w-0">
                              <div 
                                className="w-3 h-3 rounded-full flex-shrink-0 border border-gray-300"
                                style={{ backgroundColor: layer.color }}
                              />
                              <span className="text-xs text-gray-600 truncate">
                                {layer.name}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLayer(layer.id);
                              }}
                              className={`text-xs px-2 py-1 rounded transition-all ${
                                layer.visible 
                                  ? 'bg-green-500 text-white shadow-sm' 
                                  : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                              }`}
                            >
                              {layer.visible ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const MapLibreGISMap: React.FC<MapLibreGISMapProps> = ({ className = '' }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const [gisLayers, setGisLayers] = useState<GISLayer[]>([]);
  const [categories, setCategories] = useState<CategorySummary>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [performanceMode, setPerformanceMode] = useState<'high' | 'balanced' | 'quality'>('balanced');
  const [totalFeatures, setTotalFeatures] = useState(0);
  const [renderTime, setRenderTime] = useState<number>(0);
  const layerCacheRef = useRef(new Map<string, any>());
  
  // Status panel state
  const [layersLoading, setLayersLoading] = useState(false);
  const [loadedLayersCount, setLoadedLayersCount] = useState(0);
  const [totalLayersToLoad, setTotalLayersToLoad] = useState(0);
  const [boundariesLoaded, setBoundariesLoaded] = useState(false);
  const [showStatusPanel, setShowStatusPanel] = useState(true);

  // Interaction state
  const [selectedFeature, setSelectedFeature] = useState<SelectedFeature | null>(null);
  const [hoveredFeature, setHoveredFeature] = useState<HoveredFeature | null>(null);
  const [popupPosition, setPopupPosition] = useState<PopupPosition | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<PopupPosition | null>(null);

  // Connect to MapContext to listen for plot button clicks
  const { gisLayers: contextLayers, setMapInstance } = useMap();

  // Interaction handlers
  const handleFeatureClick = useCallback((feature: SelectedFeature, position: PopupPosition) => {
    setSelectedFeature(feature);
    setPopupPosition(position);
    setHoveredFeature(null); // Clear hover when clicking
  }, []);

  const handleFeatureHover = useCallback((feature: HoveredFeature | null, position: PopupPosition | null) => {
    if (!selectedFeature) { // Only show hover tooltip when no popup is open
      setHoveredFeature(feature);
      setTooltipPosition(position);
    }
  }, [selectedFeature]);

  const handlePopupClose = useCallback(() => {
    setSelectedFeature(null);
    setPopupPosition(null);
  }, []);

  // Initialize map interactions
  useMapInteractions({
    mapInstance: mapInstanceRef.current,
    mapType: 'maplibre',
    onFeatureClick: handleFeatureClick,
    onFeatureHover: handleFeatureHover
  });

  // Load offline GIS data
  const loadOfflineGISData = async () => {
    setLoading(true);
    setError('');
    
    try {
      console.log('🔄 Loading GIS data from uploaded files...');
      
      // Get authentication token
      const token = localStorage.getItem('wingspan_token');
      if (!token) {
        throw new Error('Authentication required');
      }
      
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };
      
      // Get all layers
      const layersResponse = await fetch('http://localhost:5000/api/offline-gis/layers', { headers });
      if (!layersResponse.ok) {
        throw new Error(`Failed to fetch layers: ${layersResponse.status}`);
      }
      
      const layersData = await layersResponse.json();
      if (!layersData.success) {
        throw new Error(layersData.error || 'Failed to load layers');
      }
      
      console.log(`✅ Loaded ${layersData.count} layers from uploaded files`);
      setGisLayers(layersData.layers);
      
      // Get categories summary
      const categoriesResponse = await fetch('http://localhost:5000/api/offline-gis/categories', { headers });
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        if (categoriesData.success) {
          setCategories(categoriesData.categories);
          console.log('✅ Loaded categories summary');
        }
      }
      
    } catch (err) {
      console.error('❌ Error loading GIS data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  // Initialize MapLibre map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    console.log('🗺️ Initializing MapLibre GL map...');

    // Initialize map with OpenStreetMap style
    const map = new maplibregl.Map({
      container: mapRef.current,
      style: {
        version: 8,
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors'
          }
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm-tiles'
          }
        ]
      },
      center: [-4.2026, 56.4907], // Scotland center
      zoom: 6,
      maxZoom: 18
    });

    // Register map instance with MapContext
    setMapInstance(map);

    // Navigation controls removed for cleaner UI
    // map.addControl(new maplibregl.NavigationControl(), 'top-left');

    // Add Scottish Power HQ marker when map loads
    map.on('load', () => {
      // Add HQ marker source
      map.addSource('hq-marker', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [-4.2518, 55.8642] // Glasgow coordinates
          },
          properties: {
            name: 'Scottish Power HQ',
            address: 'Glasgow, Scotland',
            type: 'headquarters'
          }
        }
      });

      // Add HQ marker layer
      map.addLayer({
        id: 'hq-marker',
        type: 'circle',
        source: 'hq-marker',
        paint: {
          'circle-radius': 12,
          'circle-color': '#10b981',
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 3
        },
        metadata: {
          gisLayerName: 'Scottish Power HQ',
          gisLayerCategory: 'headquarters',
          isGISLayer: true
        }
      });

      // Add HQ text label
      map.addLayer({
        id: 'hq-marker-text',
        type: 'symbol',
        source: 'hq-marker',
        layout: {
          'text-field': 'HQ',
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': 10,
          'text-anchor': 'center'
        },
        paint: {
          'text-color': '#ffffff'
        },
        metadata: {
          gisLayerName: 'Scottish Power HQ',
          gisLayerCategory: 'headquarters',
          isGISLayer: true
        }
      });

      // Load offline GIS data
      loadOfflineGISData();
    });

    mapInstanceRef.current = map;

    // Listen for reload events from upload panel
    const handleReload = () => {
      console.log('🔄 Reload triggered from upload panel');
      loadOfflineGISData();
    };

    window.addEventListener('reloadGISData', handleReload);

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      window.removeEventListener('reloadGISData', handleReload);
    };
  }, []);

  // Listen for changes in MapContext (when plot button is clicked)
  useEffect(() => {
    if (contextLayers.length > 0) {
      console.log('🗺️ MapContext layers changed, reloading map data:', contextLayers);
      loadOfflineGISData();
    }
  }, [contextLayers.length]);

  // Performance-optimized layer loading with MapLibre
  const loadLayersOptimized = useCallback(async (visibleLayers: GISLayer[]) => {
    if (!mapInstanceRef.current) return;
    
    const map = mapInstanceRef.current;
    const startTime = performance.now();
    
    console.log(`🚀 Loading ${visibleLayers.length} layers with MapLibre optimizations...`);
    
    // Get authentication token once
    const token = localStorage.getItem('wingspan_token');
    const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};

    // Performance settings based on mode
    const perfSettings = {
      high: { maxFeatures: 100000, simplifyTolerance: 100 },
      balanced: { maxFeatures: 250000, simplifyTolerance: 50 },
      quality: { maxFeatures: 1000000, simplifyTolerance: 10 }
    };
    
    const settings = perfSettings[performanceMode];
    let totalLoadedFeatures = 0;

    // Load layers sequentially for better control
    for (const gisLayer of visibleLayers) {
      try {
        console.log(`📍 Loading layer: ${gisLayer.name} (${gisLayer.category})`);

        // Check cache first
        const cacheKey = `${gisLayer.id}_${performanceMode}`;
        if (layerCacheRef.current.has(cacheKey)) {
          const cachedData = layerCacheRef.current.get(cacheKey);
          await addLayerToMap(map, gisLayer, cachedData.geojson, cachedData.featureCount);
          totalLoadedFeatures += cachedData.featureCount;
          console.log(`✅ Loaded ${gisLayer.name} from cache`);
          continue;
        }

        // Fetch with performance parameters
        const url = new URL(`http://localhost:5000/api/offline-gis/layer/${gisLayer.id}/geojson`);
        url.searchParams.set('max_features', settings.maxFeatures.toString());
        url.searchParams.set('simplify_tolerance', settings.simplifyTolerance.toString());

        const response = await fetch(url.toString(), { headers });
        if (!response.ok) {
          console.error(`❌ Failed to fetch ${gisLayer.name}: ${response.status}`);
          continue;
        }

        const data = await response.json();
        if (!data.success) {
          console.error(`❌ Error loading ${gisLayer.name}: ${data.error}`);
          continue;
        }

        const geojson = data.geojson;
        const featureCount = data.features_count || 0;
        console.log(`✅ Loaded ${gisLayer.name}: ${featureCount} features`);
        console.log('GeoJSON sample:', geojson.features?.[0]); // Debug: show first feature
        if (geojson.features?.[0]?.geometry?.coordinates) {
          console.log('Sample coordinates:', geojson.features[0].geometry.coordinates[0]?.[0] || geojson.features[0].geometry.coordinates);
        }

        // Cache the data
        layerCacheRef.current.set(cacheKey, { geojson, featureCount });

        // Add to map
        console.log(`🗺️ Adding ${gisLayer.name} to map...`);
        await addLayerToMap(map, gisLayer, geojson, featureCount);
        console.log(`✅ Successfully added ${gisLayer.name} to map`);
        totalLoadedFeatures += featureCount;

        // Small delay to prevent blocking
        await new Promise(resolve => setTimeout(resolve, 10));

      } catch (error) {
        console.error(`❌ Error loading layer ${gisLayer.name}:`, error);
      }
    }

    const endTime = performance.now();
    const elapsed = endTime - startTime;
    setRenderTime(elapsed);
    setTotalFeatures(totalLoadedFeatures);
    
    console.log(`🎉 MapLibre finished loading ${visibleLayers.length} layers in ${elapsed.toFixed(2)}ms`);
  }, [performanceMode]);

  // Add layer to MapLibre map
  const addLayerToMap = async (map: maplibregl.Map, gisLayer: GISLayer, geojson: any, featureCount: number) => {
    const sourceId = `gis-source-${gisLayer.id}`;
    const layerId = `gis-layer-${gisLayer.id}`;
    
    console.log(`🔧 Adding layer ${gisLayer.name} with ${featureCount} features`);
    
    // Safety check
    if (!geojson || !geojson.features || geojson.features.length === 0) {
      console.warn(`⚠️ No features found for layer ${gisLayer.name}`);
      return;
    }

    // Remove existing layer and source if they exist
    if (map.getLayer(layerId)) {
      map.removeLayer(layerId);
    }
    if (map.getSource(sourceId)) {
      map.removeSource(sourceId);
    }

    // Add source
    console.log(`📊 Adding source ${sourceId} with data:`, geojson);
    map.addSource(sourceId, {
      type: 'geojson',
      data: geojson,
      // Enable clustering for point data with many features
      cluster: featureCount > 10000 && geojson.features?.[0]?.geometry?.type === 'Point',
      clusterMaxZoom: 14,
      clusterRadius: 50
    });
    console.log(`✅ Source ${sourceId} added successfully`);

    // Determine layer type and styling
    const firstFeature = geojson.features?.[0];
    const geometryType = firstFeature?.geometry?.type;
    console.log(`🔍 Geometry type for ${gisLayer.name}: ${geometryType}`);

    if (geometryType === 'Point' || geometryType === 'MultiPoint') {
      // Handle clustered points
      if (featureCount > 10000) {
        // Cluster circles
        map.addLayer({
          id: `${layerId}-clusters`,
          type: 'circle',
          source: sourceId,
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': [
              'step',
              ['get', 'point_count'],
              gisLayer.color,
              100, '#f1f075',
              750, '#f28cb1'
            ],
            'circle-radius': [
              'step',
              ['get', 'point_count'],
              20, 100, 30, 750, 40
            ],
            'circle-opacity': 0.8
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });

        // Cluster count labels
        map.addLayer({
          id: `${layerId}-cluster-count`,
          type: 'symbol',
          source: sourceId,
          filter: ['has', 'point_count'],
          layout: {
            'text-field': '{point_count_abbreviated}',
            'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
            'text-size': 12
          },
          paint: {
            'text-color': '#ffffff'
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });

        // Unclustered points
        map.addLayer({
          id: layerId,
          type: 'circle',
          source: sourceId,
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': gisLayer.color,
            'circle-radius': 6,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.8
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });
      } else {
        // Regular points
        map.addLayer({
          id: layerId,
          type: 'circle',
          source: sourceId,
          paint: {
            'circle-color': gisLayer.color,
            'circle-radius': 6,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.8
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });
      }
    } else {
      // Polygon/LineString layers
      const isPublicInfra = gisLayer.category.startsWith('public_infrastructure_');
      let fillOpacity = featureCount > 50000 ? 0.1 : 0.3;
      if (isPublicInfra) {
        fillOpacity = featureCount > 50000 ? 0.4 : 0.6; // Higher opacity for public infrastructure
      }
      const strokeWidth = featureCount > 50000 ? 1 : 2;

      if (geometryType?.includes('Polygon')) {
        map.addLayer({
          id: layerId,
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': gisLayer.color,
            'fill-opacity': fillOpacity
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });

        map.addLayer({
          id: `${layerId}-stroke`,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': gisLayer.color,
            'line-width': strokeWidth,
            'line-opacity': 0.8
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });
      } else {
        map.addLayer({
          id: layerId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': gisLayer.color,
            'line-width': strokeWidth,
            'line-opacity': 0.8
          },
          metadata: {
            gisLayerName: gisLayer.name,
            gisLayerCategory: gisLayer.category,
            isGISLayer: true
          }
        });
      }
    }

    // Store layer metadata
    map.setLayoutProperty(layerId, 'visibility', gisLayer.visible ? 'visible' : 'none');
  };

  // Add GIS layers to map when data loads
  useEffect(() => {
    if (!mapInstanceRef.current || gisLayers.length === 0) return;

    const map = mapInstanceRef.current;
    
    // Make sure map is loaded before adding layers
    if (!map.isStyleLoaded()) {
      console.log('⏳ Map style not loaded yet, waiting...');
      map.once('styledata', () => {
        console.log('✅ Map style loaded, adding layers...');
        // Re-trigger this effect
        setGisLayers(prev => [...prev]);
      });
      return;
    }
    
    console.log(`🗺️ Adding ${gisLayers.length} GIS layers to MapLibre map...`);

    // Remove existing GIS layers
    const mapStyle = map.getStyle();
    const existingLayers = mapStyle?.layers?.filter(layer => 
      layer.id.startsWith('gis-layer-') || layer.id.includes('-clusters') || layer.id.includes('-cluster-count')
    ) || [];
    
    existingLayers.forEach(layer => {
      if (map.getLayer(layer.id)) {
        map.removeLayer(layer.id);
      }
    });

    // Remove existing sources
    const mapSources = mapStyle?.sources || {};
    Object.keys(mapSources).forEach(sourceId => {
      if (sourceId.startsWith('gis-source-')) {
        map.removeSource(sourceId);
      }
    });

    setTotalFeatures(0);

    // Filter and prioritize visible layers
    const visibleLayers = gisLayers.filter(layer => layer.visible && layer.type !== 'raster');
    
    // Prioritize layers by importance
    const layerPriority: Record<string, number> = { 
      'wind_data': 1, 'environmental': 2, 'water': 3, 'infrastructure': 4, 'general': 5 
    };
    visibleLayers.sort((a, b) => (layerPriority[a.category] || 6) - (layerPriority[b.category] || 6));

    if (visibleLayers.length === 0) {
      console.log('⏭️ No visible vector layers to load');
      return;
    }

    // Load layers with MapLibre optimizations
    loadLayersOptimized(visibleLayers);
  }, [gisLayers, loadLayersOptimized]);

  // Toggle layer visibility
  const toggleLayerVisibility = (layerId: string) => {
    setGisLayers(prev => prev.map(layer => {
      if (layer.id === layerId) {
        const newVisibility = !layer.visible;
        
        // Update MapLibre layer visibility
        if (mapInstanceRef.current) {
          const map = mapInstanceRef.current;
          const mapLayerId = `gis-layer-${layerId}`;
          const clusterLayerId = `${mapLayerId}-clusters`;
          const clusterCountLayerId = `${mapLayerId}-cluster-count`;
          const strokeLayerId = `${mapLayerId}-stroke`;
          
          const visibility = newVisibility ? 'visible' : 'none';
          
          if (map.getLayer(mapLayerId)) {
            map.setLayoutProperty(mapLayerId, 'visibility', visibility);
          }
          if (map.getLayer(clusterLayerId)) {
            map.setLayoutProperty(clusterLayerId, 'visibility', visibility);
          }
          if (map.getLayer(clusterCountLayerId)) {
            map.setLayoutProperty(clusterCountLayerId, 'visibility', visibility);
          }
          if (map.getLayer(strokeLayerId)) {
            map.setLayoutProperty(strokeLayerId, 'visibility', visibility);
          }
        }
        
        return { ...layer, visible: newVisibility };
      }
      return layer;
    }));

    // Also update the categories state to keep UI in sync
    setCategories(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(categoryKey => {
        updated[categoryKey] = {
          ...updated[categoryKey],
          layers: updated[categoryKey].layers.map(layer =>
            layer.id === layerId ? { ...layer, visible: !layer.visible } : layer
          )
        };
      });
      return updated;
    });
  };

  return (
    <div className={`relative ${className}`}>
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
      
      {/* Performance Status Indicator - Commented out for cleaner UI */}
      {/* 
      <div className="absolute top-4 right-16 z-[1000]">
        {loading ? (
          <div className="bg-white/90 backdrop-blur-sm rounded-lg p-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
              <span className="text-xs font-medium">Loading...</span>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-2 shadow-lg">
            <div className="text-xs text-red-600">
              <strong>Error</strong>
            </div>
          </div>
        ) : gisLayers.length > 0 ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-2 shadow-lg">
            <div className="flex items-center justify-between space-x-2 mb-1">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-xs font-medium text-green-700">
                  MapLibre: {gisLayers.length} layers
                </span>
              </div>
            </div>
            {totalFeatures > 0 && (
              <div className="text-xs text-gray-600 mb-1">
                {totalFeatures.toLocaleString()} features
              </div>
            )}
            {renderTime > 0 && (
              <div className="text-xs text-blue-600 mb-1">
                ⚡ Rendered in {renderTime.toFixed(0)}ms
              </div>
            )}
            <div className="flex items-center justify-between">
              <select 
                value={performanceMode} 
                onChange={(e) => setPerformanceMode(e.target.value as any)}
                className="text-xs bg-transparent border-none outline-none text-green-700 font-medium cursor-pointer"
              >
                <option value="high">⚡ High Perf</option>
                <option value="balanced">⚖️ Balanced</option>
                <option value="quality">🎨 Quality</option>
              </select>
              <div className="text-xs text-gray-500">
                Cache: {layerCacheRef.current.size}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 shadow-lg">
            <div className="text-xs text-gray-600">
              No data
            </div>
          </div>
        )}
      </div>
      */}

      {/* Layer Controls Dropdown - Top Right */}
      {Object.keys(categories).length > 0 && (
        <LayerControlsDropdown 
          categories={categories} 
          onToggleLayer={toggleLayerVisibility}
        />
      )}

      {/* Quick Login for Authentication Issues */}
      {error && error.includes('Authentication') && (
        <div className="absolute top-4 right-72 z-[2000]">
          <QuickLogin onLoginSuccess={() => {
            setError('');
            loadOfflineGISData();
          }} />
        </div>
      )}

      {/* Feature Interaction Components */}
      <FeaturePopup
        feature={selectedFeature}
        position={popupPosition}
        onClose={handlePopupClose}
        mapBounds={mapRef.current?.getBoundingClientRect()}
      />
      
      <FeatureTooltip
        feature={hoveredFeature}
        position={tooltipPosition}
      />

      {/* Compact Status - Only show when loading */}
      {loading && (
        <div className="absolute top-20 right-4 z-[1000] bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg px-3 py-2 shadow-lg">
          <div className="flex items-center text-xs">
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500 mr-2"></div>
            <span className="text-gray-600">Loading layers...</span>
          </div>
        </div>
      )}

      {/* Attribution - Commented out for cleaner UI */}
      {/* 
      <div className="absolute bottom-0 right-0 text-xs text-gray-500 bg-white/90 px-2 py-1">
        © OpenStreetMap | MapLibre GL | Offline GIS Data
      </div>
      */}
    </div>
  );
};