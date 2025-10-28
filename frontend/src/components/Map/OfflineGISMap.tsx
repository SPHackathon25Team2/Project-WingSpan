import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Map as OLMap, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import { Feature } from 'ol';
import { Point } from 'ol/geom';
import { Style, Circle, Fill, Stroke, Text } from 'ol/style';
import { fromLonLat } from 'ol/proj';
import { GeoJSON } from 'ol/format';
import { Cluster } from 'ol/source';
import { useMap } from '../../contexts/MapContext';
import { QuickLogin } from '../auth/QuickLogin';
import { FeaturePopup, FeatureTooltip, useMapInteractions } from './MapInteractions';
import { SelectedFeature, HoveredFeature, PopupPosition } from '../../types/mapInteraction';
import { BoundaryVisualization } from './BoundaryVisualization';
import 'ol/ol.css';

interface OfflineGISMapProps {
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

export const OfflineGISMap: React.FC<OfflineGISMapProps> = ({ className = '' }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<OLMap | null>(null);
  const [gisLayers, setGisLayers] = useState<GISLayer[]>([]);
  const [categories, setCategories] = useState<CategorySummary>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [performanceMode, setPerformanceMode] = useState<'high' | 'balanced' | 'quality'>('balanced');
  const [totalFeatures, setTotalFeatures] = useState(0);
  const [hoveredFeature, setHoveredFeature] = useState<any>(null);
  const [clickedFeature, setClickedFeature] = useState<any>(null);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | null>(null);
  const layerCacheRef = useRef(new Map<string, any>());
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>('');
  const [layersLoading, setLayersLoading] = useState(false);
  const [loadedLayersCount, setLoadedLayersCount] = useState(0);
  const [totalLayersToLoad, setTotalLayersToLoad] = useState(0);
  const [boundariesLoaded, setBoundariesLoaded] = useState(false);
  const [showStatusPanel, setShowStatusPanel] = useState(true);

  // Connect to MapContext to listen for plot button clicks
  const { gisLayers: contextLayers } = useMap();

  // Status panel logic removed - no longer needed

  // Debug: Log the status panel state
  console.log('Status Panel Debug:', {
    showStatusPanel,
    loading,
    layersLoading,
    boundariesLoaded,
    gisLayersCount: gisLayers.length
  });

  // Handle district selection
  const handleDistrictSelect = useCallback(async (districtId: string, districtName: string) => {
    if (selectedDistrict === districtId) {
      // Deselect if clicking the same district
      setSelectedDistrict(null);
      setSelectedDistrictName('');
      console.log('🔄 District deselected - showing all sites');
      
      // Reload all GIS layers to show all sites
      // Note: We'll trigger a reload by updating the state, which will cause useEffect to reload data
      window.dispatchEvent(new CustomEvent('reloadGISData'));
    } else {
      // Select new district
      setSelectedDistrict(districtId);
      setSelectedDistrictName(districtName);
      console.log(`🎯 District selected: ${districtName} - filtering sites...`);
      
      // Filter sites to show only top 3 within this district
      try {
        const token = localStorage.getItem('wingspan_token');
        const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};
        
        const response = await fetch(`http://localhost:5000/api/boundaries/district/${districtId}/sites?limit=3`, { headers });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            console.log(`✅ Found ${result.count} sites in ${districtName}:`, result.sites);
            
            // TODO: Update map to show only these filtered sites
            // For now, we'll just log the results
            // In a full implementation, we'd update the map layers to show only these sites
          } else {
            console.error('❌ Failed to filter sites:', result.error);
          }
        }
      } catch (error) {
        console.error('❌ Error filtering sites by district:', error);
      }
    }
  }, [selectedDistrict]);

  // Add map interactions for hover and click
  const addMapInteractions = useCallback((map: OLMap) => {
    // Hover interaction
    map.on('pointermove', (evt) => {
      const pixel = map.getEventPixel(evt.originalEvent);
      const feature = map.forEachFeatureAtPixel(pixel, (feature, layer) => {
        // Only interact with GIS layers, not base layers or HQ marker
        if (layer && layer.get('isGISLayer')) {
          return { feature, layer };
        }
        return null;
      });

      if (feature) {
        const { feature: olFeature, layer } = feature;
        
        // Handle clustered features
        const features = olFeature.get('features');
        if (features && features.length > 1) {
          setHoveredFeature({
            type: 'cluster',
            count: features.length,
            layerName: layer.get('gisLayerName'),
            category: layer.get('gisLayerCategory'),
            coordinate: evt.coordinate
          });
        } else {
          // Single feature or non-clustered
          const actualFeature = features ? features[0] : olFeature;
          const properties = actualFeature.getProperties();
          
          setHoveredFeature({
            type: 'feature',
            properties: properties,
            layerName: layer.get('gisLayerName'),
            category: layer.get('gisLayerCategory'),
            coordinate: evt.coordinate,
            geometry: actualFeature.getGeometry()?.getType()
          });
        }
        
        // Change cursor to pointer
        map.getTargetElement().style.cursor = 'pointer';
      } else {
        setHoveredFeature(null);
        map.getTargetElement().style.cursor = '';
      }
    });

    // Click interaction
    map.on('singleclick', (evt) => {
      const pixel = map.getEventPixel(evt.originalEvent);
      const feature = map.forEachFeatureAtPixel(pixel, (feature, layer) => {
        if (layer && layer.get('isGISLayer')) {
          return { feature, layer };
        }
        return null;
      });

      if (feature) {
        const { feature: olFeature, layer } = feature;
        
        // Handle clustered features
        const features = olFeature.get('features');
        if (features && features.length > 1) {
          setClickedFeature({
            type: 'cluster',
            count: features.length,
            layerName: layer.get('gisLayerName'),
            category: layer.get('gisLayerCategory'),
            features: features.map((f: any) => ({
              properties: f.getProperties(),
              geometry: f.getGeometry()?.getType()
            }))
          });
        } else {
          // Single feature
          const actualFeature = features ? features[0] : olFeature;
          const properties = actualFeature.getProperties();
          
          setClickedFeature({
            type: 'feature',
            properties: properties,
            layerName: layer.get('gisLayerName'),
            category: layer.get('gisLayerCategory'),
            geometry: actualFeature.getGeometry()?.getType()
          });
        }
        
        // Set popup position
        const mapSize = map.getSize();
        if (mapSize) {
          const pixelPos = map.getPixelFromCoordinate(evt.coordinate);
          setPopupPosition({ x: pixelPos[0], y: pixelPos[1] });
        }
      } else {
        setClickedFeature(null);
        setPopupPosition(null);
      }
    });
  }, []);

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

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    console.log('🗺️ Initializing OpenLayers map...');

    // Create base layers
    const osmLayer = new TileLayer({
      source: new OSM(),
      properties: { name: 'OpenStreetMap' }
    });

    const satelliteLayer = new TileLayer({
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attributions: '© Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community'
      }),
      properties: { name: 'Satellite' },
      visible: false
    });

    const terrainLayer = new TileLayer({
      source: new XYZ({
        url: 'https://{a-c}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attributions: '© OpenTopoMap contributors'
      }),
      properties: { name: 'Terrain' },
      visible: false
    });

    // Create vector layer for markers
    const vectorSource = new VectorSource();
    const vectorLayer = new VectorLayer({
      source: vectorSource,
      style: new Style({
        image: new Circle({
          radius: 8,
          fill: new Fill({ color: '#10b981' }),
          stroke: new Stroke({ color: '#ffffff', width: 2 })
        })
      })
    });

    // Initialize map centered on Scotland
    const map = new OLMap({
      target: mapRef.current,
      layers: [osmLayer, satelliteLayer, terrainLayer, vectorLayer],
      view: new View({
        center: fromLonLat([-4.2026, 56.4907]), // Scotland center
        zoom: 6,
        projection: 'EPSG:3857'
      }),
      controls: [] // Remove default controls for cleaner look
    });

    // Add zoom-based performance optimization
    map.getView().on('change:resolution', () => {
      const zoom = map.getView().getZoom() || 6;
      const layers = map.getLayers().getArray().filter(layer => layer.get('isGISLayer'));

      layers.forEach(layer => {
        const featureCount = layer.get('featureCount') || 0;

        // Hide high-density layers at low zoom levels for performance
        if (featureCount > 100000 && zoom < 7) {
          layer.setVisible(false);
        } else if (featureCount > 50000 && zoom < 6) {
          layer.setVisible(false);
        } else {
          layer.setVisible(true);
        }
      });
    });

    // Add Scottish Power HQ marker
    const addHQMarker = () => {
      const hqFeature = new Feature({
        geometry: new Point(fromLonLat([-4.2518, 55.8642])), // Glasgow coordinates
        name: 'Scottish Power HQ',
        address: 'Glasgow, Scotland',
        type: 'headquarters'
      });

      const hqStyle = new Style({
        image: new Circle({
          radius: 12,
          fill: new Fill({ color: '#10b981' }),
          stroke: new Stroke({ color: '#ffffff', width: 3 })
        })
      });

      hqFeature.setStyle(hqStyle);
      vectorSource.addFeature(hqFeature);
    };

    addHQMarker();
    mapInstanceRef.current = map;

    // Add map interactions for hover and click
    addMapInteractions(map);

    // Load offline GIS data
    loadOfflineGISData();

    // Listen for reload events from upload panel
    const handleReload = () => {
      console.log('🔄 Reload triggered from upload panel');
      loadOfflineGISData();
    };

    window.addEventListener('reloadGISData', handleReload);

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setTarget(undefined);
        mapInstanceRef.current = null;
      }
      window.removeEventListener('reloadGISData', handleReload);
    };
  }, []);

  // Listen for changes in MapContext (when plot button is clicked)
  useEffect(() => {
    if (contextLayers.length > 0) {
      console.log('🗺️ MapContext layers changed, reloading map data:', contextLayers);
      // Only reload once, then clear the context to prevent loop
      loadOfflineGISData();
    }
  }, [contextLayers]); // Trigger on contextLayers change

  // Performance-optimized layer loading with chunking and LOD
  const loadLayersOptimized = useCallback(async (visibleLayers: GISLayer[]) => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const view = map.getView();
    const currentZoom = view.getZoom() || 6;

    console.log(`🚀 Loading ${visibleLayers.length} layers with performance optimizations...`);
    
    // Set loading state
    setLayersLoading(true);
    setTotalLayersToLoad(visibleLayers.length);
    setLoadedLayersCount(0);

    // Get authentication token once
    const token = localStorage.getItem('wingspan_token');
    const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};

    // Performance settings based on mode
    const perfSettings = {
      high: { maxFeatures: 50000, simplifyTolerance: 100, clusterDistance: 50, chunkSize: 5000 },
      balanced: { maxFeatures: 100000, simplifyTolerance: 50, clusterDistance: 30, chunkSize: 10000 },
      quality: { maxFeatures: 500000, simplifyTolerance: 10, clusterDistance: 0, chunkSize: 25000 }
    };

    const settings = perfSettings[performanceMode];

    // Load layers with chunking and progressive enhancement
    for (const gisLayer of visibleLayers) {
      try {
        console.log(`�o Loading layer: ${gisLayer.name} (${gisLayer.category})`);

        // Check cache first
        const cacheKey = `${gisLayer.id}_${currentZoom}_${performanceMode}`;
        if (layerCacheRef.current.has(cacheKey)) {
          const cachedLayer = layerCacheRef.current.get(cacheKey);
          map.addLayer(cachedLayer);
          console.log(`✅ Loaded ${gisLayer.name} from cache`);
          continue;
        }

        // Fetch with performance parameters
        const url = new URL(`http://localhost:5000/api/offline-gis/layer/${gisLayer.id}/geojson`);
        url.searchParams.set('max_features', settings.maxFeatures.toString());
        url.searchParams.set('simplify_tolerance', settings.simplifyTolerance.toString());
        url.searchParams.set('zoom_level', currentZoom.toString());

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

        // Create optimized vector source
        const vectorSource = new VectorSource({
          features: new GeoJSON().readFeatures(geojson, {
            featureProjection: 'EPSG:3857'
          }),
          wrapX: false
        });

        // Apply clustering for point data with many features
        let finalSource = vectorSource;
        if (featureCount > 10000 && settings.clusterDistance > 0) {
          const clusterSource = new Cluster({
            distance: settings.clusterDistance,
            source: vectorSource,
            minDistance: 20
          });
          finalSource = clusterSource;
          console.log(`🔗 Applied clustering to ${gisLayer.name}`);
        }

        // Create optimized style function
        const style = getOptimizedLayerStyle(gisLayer.category, gisLayer.color, featureCount);

        const olLayer = new VectorLayer({
          source: finalSource,
          style: style as any,
          renderBuffer: 100,
          updateWhileAnimating: false,
          updateWhileInteracting: false
        });

        // Mark as GIS layer
        olLayer.set('isGISLayer', true);
        olLayer.set('gisLayerId', gisLayer.id);
        olLayer.set('gisLayerName', gisLayer.name);
        olLayer.set('gisLayerCategory', gisLayer.category);
        olLayer.set('featureCount', featureCount);

        // Cache the layer
        layerCacheRef.current.set(cacheKey, olLayer);

        // Add to map
        map.addLayer(olLayer);
        console.log(`✅ Added optimized layer: ${gisLayer.name}`);

        // Update total feature count
        setTotalFeatures(prev => prev + featureCount);
        
        // Update loaded layers count
        setLoadedLayersCount(prev => prev + 1);

        // Yield control to prevent blocking
        await new Promise(resolve => setTimeout(resolve, 10));

      } catch (error) {
        console.error(`❌ Error loading layer ${gisLayer.name}:`, error);
      }
    }

    console.log(`🎉 Finished loading optimized layers`);
    
    // Set loading complete
    setLayersLoading(false);
  }, [performanceMode]);

  // Add GIS layers to map when data loads
  useEffect(() => {
    if (!mapInstanceRef.current || gisLayers.length === 0) return;

    const map = mapInstanceRef.current;
    console.log(`🗺️ Adding ${gisLayers.length} GIS layers to map...`);

    // Remove existing GIS layers and reset feature count
    const existingGISLayers = map.getLayers().getArray().filter(layer =>
      layer.get('isGISLayer')
    );
    existingGISLayers.forEach(layer => map.removeLayer(layer));
    setTotalFeatures(0);

    // Filter and prioritize visible layers
    const visibleLayers = gisLayers.filter(layer => layer.visible && layer.type !== 'raster');

    // Prioritize layers by importance (wind infrastructure first, then environmental constraints, etc.)
    const layerPriority: Record<string, number> = {
      'wind_infrastructure': 1, 'wind': 2, 'environmental_constraints': 3, 'water': 4,
      'public_infrastructure_roads': 5, 'public_infrastructure_railways': 6,
      'public_infrastructure_settlements': 7, 'general': 8
    };
    visibleLayers.sort((a, b) => (layerPriority[a.category] || 6) - (layerPriority[b.category] || 6));

    if (visibleLayers.length === 0) {
      console.log('⏭️ No visible vector layers to load');
      return;
    }

    // Load layers with performance optimizations
    loadLayersOptimized(visibleLayers);
  }, [gisLayers, loadLayersOptimized]);

  // Get optimized style based on category and feature count
  const getOptimizedLayerStyle = useCallback((category: string, color: string, featureCount: number) => {
    const hexToRgba = (hex: string, alpha: number) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    // Optimize style based on feature count and performance mode
    const isHighDensity = featureCount > 50000;
    const strokeWidth = isHighDensity ? 1 : 2;
    
    // Increase opacity for public infrastructure layers to make them more visible
    const isPublicInfra = category.startsWith('public_infrastructure_');
    let fillAlpha = isHighDensity ? 0.1 : 0.3;
    if (isPublicInfra) {
      fillAlpha = isHighDensity ? 0.4 : 0.6; // Higher opacity for public infrastructure
    }
    
    const pointRadius = isHighDensity ? 3 : 6;

    // Create style function for dynamic styling
    return (feature: any) => {
      const zoom = mapInstanceRef.current?.getView().getZoom() || 6;

      // Skip rendering at high zoom out for performance
      if (isHighDensity && zoom < 8) {
        return null;
      }

      // Handle clustered features
      const features = feature.get('features');
      if (features && features.length > 1) {
        const size = features.length;
        const radius = Math.min(Math.max(8, Math.log(size) * 3), 20);

        return new Style({
          image: new Circle({
            radius: radius,
            fill: new Fill({ color: hexToRgba(color, 0.8) }),
            stroke: new Stroke({ color: 'white', width: 2 })
          }),
          text: new Text({
            text: size.toString(),
            fill: new Fill({ color: 'white' }),
            font: '12px sans-serif'
          })
        });
      }

      // Regular feature styling with LOD
      const geometry = feature.getGeometry();
      const geomType = geometry?.getType();

      if (geomType === 'Point' || geomType === 'MultiPoint') {
        return new Style({
          image: new Circle({
            radius: pointRadius,
            fill: new Fill({ color: color }),
            stroke: new Stroke({ color: 'white', width: strokeWidth })
          })
        });
      } else {
        return new Style({
          fill: new Fill({ color: hexToRgba(color, fillAlpha) }),
          stroke: new Stroke({ color: color, width: strokeWidth })
        });
      }
    };
  }, []);



  // Toggle layer visibility
  const toggleLayerVisibility = (layerId: string) => {
    setGisLayers(prev => {
      const updated = prev.map(layer =>
        layer.id === layerId
          ? { ...layer, visible: !layer.visible }
          : layer
      );

      // Update categories summary as well
      const newCategories = { ...categories };
      Object.keys(newCategories).forEach(categoryKey => {
        newCategories[categoryKey].layers = newCategories[categoryKey].layers.map(layer =>
          layer.id === layerId
            ? { ...layer, visible: !layer.visible }
            : layer
        );
      });
      setCategories(newCategories);

      return updated;
    });
  };

  // Add functional layer controls
  const addLayerControls = () => {
    if (!mapRef.current) return;

    // Remove existing custom controls (keep OpenLayers default controls)
    const existingControls = mapRef.current.querySelectorAll('.custom-ol-control');
    existingControls.forEach(control => control.remove());

    // Base map selector
    const mapSelector = document.createElement('div');
    mapSelector.className = 'ol-control';
    mapSelector.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      background: rgba(255,255,255,0.95);
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      border: 1px solid rgba(0,0,0,0.1);
      font-family: system-ui, -apple-system, sans-serif;
    `;

    const mapButton = document.createElement('button');
    mapButton.style.cssText = `
      width: 40px;
      height: 40px;
      border: none;
      background: white;
      color: #374151;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    mapButton.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="12,2 2,7 12,12 22,7"></polygon>
        <polyline points="2,17 12,22 22,17"></polyline>
        <polyline points="2,12 12,17 22,12"></polyline>
      </svg>
    `;

    mapSelector.appendChild(mapButton);
    mapRef.current.appendChild(mapSelector);

    // Categories control
    if (Object.keys(categories).length > 0) {
      const categoriesControl = document.createElement('div');
      categoriesControl.className = 'ol-control';
      categoriesControl.style.cssText = `
        position: absolute;
        top: 60px;
        right: 10px;
        background: rgba(255,255,255,0.95);
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        border: 1px solid rgba(0,0,0,0.1);
        font-family: system-ui, -apple-system, sans-serif;
        max-width: 280px;
      `;

      const categoriesButton = document.createElement('button');
      categoriesButton.style.cssText = `
        width: 40px;
        height: 40px;
        border: none;
        background: white;
        color: #374151;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
      `;
      categoriesButton.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
        </svg>
        <span style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; border-radius: 50%; width: 16px; height: 16px; font-size: 10px; display: flex; align-items: center; justify-content: center; font-weight: bold;">
          ${gisLayers.length}
        </span>
      `;

      const categoriesDropdown = document.createElement('div');
      categoriesDropdown.style.cssText = `
        position: absolute;
        top: 100%;
        right: 0;
        background: white;
        border-radius: 8px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.12);
        border: 1px solid rgba(0,0,0,0.08);
        margin-top: 8px;
        display: none;
        z-index: 1000;
        min-width: 250px;
        max-height: 400px;
        overflow-y: auto;
      `;

      // Group public infrastructure categories
      const groupedCategories: Record<string, any> = {};
      const publicInfraLayers: GISLayer[] = [];
      
      Object.entries(categories).forEach(([categoryKey, categoryInfo]) => {
        if (categoryInfo.count === 0) return;
        
        if (categoryKey.startsWith('public_infrastructure_')) {
          publicInfraLayers.push(...categoryInfo.layers);
        } else {
          groupedCategories[categoryKey] = categoryInfo;
        }
      });
      
      // Add Public Infra as a grouped category if there are any public infrastructure layers
      if (publicInfraLayers.length > 0) {
        groupedCategories['public_infrastructure'] = {
          name: 'Public Infrastructure',
          color: '#6b7280',
          icon: '',
          description: 'Roads, railways, and settlements',
          count: publicInfraLayers.length,
          layers: publicInfraLayers
        };
      }

      // Add categories
      Object.entries(groupedCategories).forEach(([, categoryInfo]) => {
        const categorySection = document.createElement('div');
        categorySection.style.cssText = `
          border-bottom: 1px solid #f3f4f6;
        `;

        const categoryHeader = document.createElement('div');
        categoryHeader.style.cssText = `
          padding: 12px;
          background: #f8fafc;
          font-size: 12px;
          font-weight: 600;
          color: #475569;
          display: flex;
          align-items: center;
        `;
        categoryHeader.innerHTML = `
          <span>${categoryInfo.name} (${categoryInfo.count})</span>
        `;

        categorySection.appendChild(categoryHeader);

        // Add layers in this category
        categoryInfo.layers.forEach((layer: GISLayer) => {
          const layerItem = document.createElement('div');
          layerItem.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            border-bottom: 1px solid #f8fafc;
            transition: background-color 0.2s;
          `;

          const layerInfo = document.createElement('div');
          layerInfo.style.cssText = `
            display: flex;
            align-items: center;
            flex: 1;
            min-width: 0;
          `;

          const colorDot = document.createElement('div');
          colorDot.style.cssText = `
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: ${layer.color};
            margin-right: 8px;
            flex-shrink: 0;
          `;

          const layerName = document.createElement('span');
          layerName.style.cssText = `
            font-size: 11px;
            color: #374151;
            font-weight: 500;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          `;
          layerName.textContent = layer.name;

          layerInfo.appendChild(colorDot);
          layerInfo.appendChild(layerName);

          const toggleButton = document.createElement('button');
          toggleButton.style.cssText = `
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 4px;
            border-radius: 4px;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
            color: ${layer.visible ? '#10b981' : '#9ca3af'};
          `;
          toggleButton.innerHTML = layer.visible
            ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                 <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                 <circle cx="12" cy="12" r="3"></circle>
               </svg>`
            : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                 <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                 <line x1="1" y1="1" x2="23" y2="23"></line>
               </svg>`;

          toggleButton.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleLayerVisibility(layer.id);
          });

          toggleButton.addEventListener('mouseenter', () => {
            toggleButton.style.background = '#f3f4f6';
          });

          toggleButton.addEventListener('mouseleave', () => {
            toggleButton.style.background = 'transparent';
          });

          layerItem.appendChild(layerInfo);
          layerItem.appendChild(toggleButton);

          layerItem.addEventListener('mouseenter', () => {
            layerItem.style.background = '#f8fafc';
          });

          layerItem.addEventListener('mouseleave', () => {
            layerItem.style.background = 'white';
          });

          categorySection.appendChild(layerItem);
        });

        categoriesDropdown.appendChild(categorySection);
      });

      categoriesButton.addEventListener('click', (e) => {
        e.stopPropagation();
        categoriesDropdown.style.display = categoriesDropdown.style.display === 'none' ? 'block' : 'none';
      });

      categoriesControl.appendChild(categoriesButton);
      categoriesControl.appendChild(categoriesDropdown);
      mapRef.current.appendChild(categoriesControl);

      // Close dropdown when clicking outside
      document.addEventListener('click', () => {
        categoriesDropdown.style.display = 'none';
      });
    }
  };

  // Update controls when data changes
  useEffect(() => {
    if (gisLayers.length > 0 && Object.keys(categories).length > 0) {
      // Add a small delay to ensure state is updated
      setTimeout(() => {
        addLayerControls();
      }, 100);
    }
  }, [gisLayers, categories]);

  return (
    <div className={`relative ${className}`}>
      <div
        ref={mapRef}
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />

      {/* Status Indicator with Performance Mode - Top Right Corner */}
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
                  {gisLayers.length} layers
                </span>
              </div>
            </div>
            {totalFeatures > 0 && (
              <div className="text-xs text-gray-600 mb-1">
                {totalFeatures.toLocaleString()} features
              </div>
            )}
            <div className="flex items-center justify-between">
              <select
                value={performanceMode}
                onChange={(e) => setPerformanceMode(e.target.value as any)}
                className="text-xs bg-transparent border-none outline-none text-green-700 font-medium cursor-pointer"
              >
                <option value="high">High Perf</option>
                <option value="balanced">Balanced</option>
                <option value="quality">Quality</option>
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

      {/* Quick Login for Authentication Issues - Positioned to the left of status indicator */}
      {error && error.includes('Authentication') && (
        <div className="absolute top-4 right-72 z-[2000]">
          <QuickLogin onLoginSuccess={() => {
            setError('');
            loadOfflineGISData();
          }} />
        </div>
      )}

      {/* Hover Tooltip */}
      {hoveredFeature && (
        <div 
          className="absolute pointer-events-none z-[1500] bg-black/80 text-white px-2 py-1 rounded text-xs max-w-xs"
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -100%)',
            marginTop: '-10px'
          }}
        >
          {hoveredFeature.type === 'cluster' ? (
            <div>
              <div className="font-semibold">{hoveredFeature.layerName}</div>
              <div>{hoveredFeature.count} features clustered</div>
              <div className="text-gray-300 capitalize">{hoveredFeature.category.replace(/_/g, ' ')}</div>
            </div>
          ) : (
            <div>
              <div className="font-semibold">{hoveredFeature.layerName}</div>
              <div className="text-gray-300 capitalize">{hoveredFeature.geometry} feature</div>
              <div className="text-gray-300 capitalize">{hoveredFeature.category.replace(/_/g, ' ')}</div>
            </div>
          )}
        </div>
      )}

      {/* Click Popup */}
      {clickedFeature && popupPosition && (
        <div 
          className="absolute z-[2000] bg-white rounded-lg shadow-xl border border-gray-200 max-w-sm"
          style={{
            left: popupPosition.x,
            top: popupPosition.y,
            transform: 'translate(-50%, -100%)',
            marginTop: '-10px'
          }}
        >
          {/* Close button */}
          <button
            onClick={() => {
              setClickedFeature(null);
              setPopupPosition(null);
            }}
            className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 w-6 h-6 flex items-center justify-center"
          >
            ×
          </button>

          <div className="p-4">
            {clickedFeature.type === 'cluster' ? (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">{clickedFeature.layerName}</h3>
                <div className="text-sm text-gray-600 mb-2">
                  <span className="font-medium">{clickedFeature.count} features</span> clustered at this location
                </div>
                <div className="text-xs text-gray-500 capitalize mb-3">
                  Category: {clickedFeature.category.replace(/_/g, ' ')}
                </div>
                <div className="text-xs text-gray-600">
                  Click on individual features or zoom in to see details
                </div>
              </div>
            ) : (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">{clickedFeature.layerName}</h3>
                <div className="text-sm text-gray-600 mb-2">
                  <span className="capitalize">{clickedFeature.geometry}</span> feature
                </div>
                <div className="text-xs text-gray-500 capitalize mb-3">
                  Category: {clickedFeature.category.replace(/_/g, ' ')}
                </div>
                
                {/* Feature Properties */}
                {clickedFeature.properties && Object.keys(clickedFeature.properties).length > 0 && (
                  <div className="border-t pt-3">
                    <h4 className="text-xs font-medium text-gray-700 mb-2">Properties:</h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {Object.entries(clickedFeature.properties)
                        .filter(([key, value]) => 
                          key !== 'geometry' && 
                          value !== null && 
                          value !== undefined && 
                          value !== ''
                        )
                        .slice(0, 8) // Limit to first 8 properties
                        .map(([key, value]) => (
                          <div key={key} className="flex justify-between text-xs">
                            <span className="text-gray-600 capitalize font-medium">
                              {key.replace(/_/g, ' ')}:
                            </span>
                            <span className="text-gray-900 ml-2 truncate max-w-32">
                              {String(value)}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Boundary Visualization */}
      <BoundaryVisualization
        mapInstance={mapInstanceRef.current}
        onDistrictSelect={handleDistrictSelect}
        selectedDistrict={selectedDistrict}
        onBoundariesLoaded={() => setBoundariesLoaded(true)}
      />

      {/* Comprehensive Loading Status - REMOVED - Not needed, causes white space issues */}

      {/* District Selection Info - REMOVED - Not needed, causes white space issues */}



      {/* Attribution */}
      <div className="absolute bottom-0 right-0 text-xs text-gray-500 bg-white/90 px-2 py-1">
        © OpenLayers | Offline GIS Data
      </div>
    </div>
  );
};