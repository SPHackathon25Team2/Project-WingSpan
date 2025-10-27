import React, { useEffect, useRef, useState } from 'react';
import { Map, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import { Feature } from 'ol';
import { Point } from 'ol/geom';
import { Style, Circle, Fill, Stroke } from 'ol/style';
import { fromLonLat } from 'ol/proj';
import { GeoJSON } from 'ol/format';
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
  const mapInstanceRef = useRef<Map | null>(null);
  const [gisLayers, setGisLayers] = useState<GISLayer[]>([]);
  const [categories, setCategories] = useState<CategorySummary>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  // Load offline GIS data
  const loadOfflineGISData = async () => {
    setLoading(true);
    setError('');
    
    try {
      console.log('🔄 Loading offline GIS data...');
      
      // Get all layers
      const layersResponse = await fetch('http://localhost:5000/api/offline-gis/layers');
      if (!layersResponse.ok) {
        throw new Error(`Failed to fetch layers: ${layersResponse.status}`);
      }
      
      const layersData = await layersResponse.json();
      if (!layersData.success) {
        throw new Error(layersData.error || 'Failed to load layers');
      }
      
      console.log(`✅ Loaded ${layersData.count} offline layers`);
      setGisLayers(layersData.layers);
      
      // Get categories summary
      const categoriesResponse = await fetch('http://localhost:5000/api/offline-gis/categories');
      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        if (categoriesData.success) {
          setCategories(categoriesData.categories);
          console.log('✅ Loaded categories summary');
        }
      }
      
    } catch (err) {
      console.error('❌ Error loading offline GIS data:', err);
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
    const map = new Map({
      target: mapRef.current,
      layers: [osmLayer, satelliteLayer, terrainLayer, vectorLayer],
      view: new View({
        center: fromLonLat([-4.2026, 56.4907]), // Scotland center
        zoom: 6,
        projection: 'EPSG:3857'
      }),
      controls: [] // Remove default controls for cleaner look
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

    // Load offline GIS data
    loadOfflineGISData();

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setTarget(undefined);
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Add GIS layers to map when data loads
  useEffect(() => {
    if (!mapInstanceRef.current || gisLayers.length === 0) return;

    const map = mapInstanceRef.current;
    console.log(`🗺️ Adding ${gisLayers.length} GIS layers to map...`);

    // Remove existing GIS layers
    const existingGISLayers = map.getLayers().getArray().filter(layer => 
      layer.get('isGISLayer')
    );
    existingGISLayers.forEach(layer => map.removeLayer(layer));

    // Add new GIS layers
    gisLayers.forEach(async (gisLayer) => {
      if (!gisLayer.visible || gisLayer.type === 'raster') {
        console.log(`⏭️ Skipping layer: ${gisLayer.name} (${gisLayer.visible ? 'raster' : 'invisible'})`);
        return;
      }

      try {
        console.log(`📍 Loading layer: ${gisLayer.name} (${gisLayer.category})`);

        // Fetch GeoJSON data
        const response = await fetch(`http://localhost:5000/api/offline-gis/layer/${gisLayer.id}/geojson`);
        if (!response.ok) {
          console.error(`❌ Failed to fetch ${gisLayer.name}: ${response.status}`);
          return;
        }

        const data = await response.json();
        if (!data.success) {
          console.error(`❌ Error loading ${gisLayer.name}: ${data.error}`);
          return;
        }

        const geojson = data.geojson;
        console.log(`✅ Loaded ${gisLayer.name}: ${data.features_count} features`);

        // Create vector source and layer
        const vectorSource = new VectorSource({
          features: new GeoJSON().readFeatures(geojson, {
            featureProjection: 'EPSG:3857'
          })
        });

        const style = getLayerStyle(gisLayer.category, gisLayer.color);
        const olLayer = new VectorLayer({
          source: vectorSource,
          style: style
        });

        // Mark as GIS layer
        olLayer.set('isGISLayer', true);
        olLayer.set('gisLayerId', gisLayer.id);
        olLayer.set('gisLayerName', gisLayer.name);
        olLayer.set('gisLayerCategory', gisLayer.category);

        // Add to map
        map.addLayer(olLayer);
        console.log(`✅ Added layer to map: ${gisLayer.name}`);

      } catch (error) {
        console.error(`❌ Error adding layer ${gisLayer.name}:`, error);
      }
    });
  }, [gisLayers]);

  // Get style based on category
  const getLayerStyle = (category: string, color: string) => {
    const hexToRgba = (hex: string, alpha: number) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    return new Style({
      fill: new Fill({ color: hexToRgba(color, 0.3) }),
      stroke: new Stroke({ color: color, width: 2 }),
      image: new Circle({
        radius: 6,
        fill: new Fill({ color: color }),
        stroke: new Stroke({ color: 'white', width: 2 })
      })
    });
  };

  // Toggle layer visibility
  const toggleLayerVisibility = (layerId: string) => {
    setGisLayers(prev => prev.map(layer => 
      layer.id === layerId 
        ? { ...layer, visible: !layer.visible }
        : layer
    ));
  };

  // Add layer controls
  const addLayerControls = () => {
    if (!mapRef.current) return;

    // Remove existing controls
    const existingControls = mapRef.current.querySelectorAll('.ol-control');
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

      // Add categories
      Object.entries(categories).forEach(([categoryKey, categoryInfo]) => {
        if (categoryInfo.count === 0) return;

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
          <span style="margin-right: 8px; font-size: 14px;">${categoryInfo.icon}</span>
          <span>${categoryInfo.name} (${categoryInfo.count})</span>
        `;

        categorySection.appendChild(categoryHeader);

        // Add layers in this category
        categoryInfo.layers.forEach(layer => {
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
            background: ${layer.visible ? '#10b981' : '#e5e7eb'};
            border: none;
            cursor: pointer;
            padding: 3px 6px;
            border-radius: 3px;
            font-size: 9px;
            color: ${layer.visible ? 'white' : '#6b7280'};
            font-weight: 500;
            transition: all 0.2s;
          `;
          toggleButton.textContent = layer.visible ? 'ON' : 'OFF';
          
          toggleButton.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleLayerVisibility(layer.id);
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
      addLayerControls();
    }
  }, [gisLayers, categories]);

  return (
    <div className={`relative ${className}`}>
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
      
      {/* Loading indicator */}
      {loading && (
        <div className="absolute top-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            <span className="text-sm font-medium">Loading offline GIS data...</span>
          </div>
        </div>
      )}

      {/* Error indicator */}
      {error && (
        <div className="absolute top-4 left-4 z-[1000] bg-red-50 border border-red-200 rounded-lg p-3 shadow-lg">
          <div className="text-sm text-red-600">
            <strong>Error:</strong> {error}
          </div>
        </div>
      )}

      {/* Data summary */}
      {!loading && !error && (
        <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <div className="text-sm">
            <div className="font-semibold mb-2">Offline GIS Layers: {gisLayers.length}</div>
            {Object.entries(categories).map(([key, cat]) => (
              cat.count > 0 && (
                <div key={key} className="flex items-center space-x-2 mb-1">
                  <span>{cat.icon}</span>
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: cat.color }}
                  ></div>
                  <span className="text-xs">{cat.name}: {cat.count}</span>
                </div>
              )
            ))}
          </div>
        </div>
      )}

      {/* Attribution */}
      <div className="absolute bottom-0 right-0 text-xs text-gray-500 bg-white/90 px-2 py-1">
        © OpenLayers | Offline GIS Data
      </div>
    </div>
  );
};