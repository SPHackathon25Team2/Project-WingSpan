import React, { useEffect, useRef } from 'react';
import { Map, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import ImageLayer from 'ol/layer/Image';
import VectorSource from 'ol/source/Vector';
import ImageWMS from 'ol/source/ImageWMS';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import { Feature } from 'ol';
import { Point, Polygon } from 'ol/geom';
import { Style, Icon, Circle, Fill, Stroke } from 'ol/style';
import { fromLonLat } from 'ol/proj';
import { GeoJSON } from 'ol/format';
import { useMap } from '../../contexts/MapContext';
import 'ol/ol.css';

interface UKMapOLProps {
  className?: string;
}

interface ScottishPowerHQ {
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: string;
  description: string;
}

export const UKMapOL: React.FC<UKMapOLProps> = ({ className = '' }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const { gisLayers, toggleLayerVisibility, removeGISLayer } = useMap();

  // Debug: Log when gisLayers change
  React.useEffect(() => {
    console.log('🗺️ UKMapOL: gisLayers changed:', gisLayers);
  }, [gisLayers]);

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

  // Separate layer controls function
  const addSeparateLayerControls = () => {
    if (!mapRef.current || !mapInstanceRef.current) return;

    // 1. BASE MAP SELECTOR (Top Right)
    const mapSelector = document.createElement('div');
    mapSelector.className = 'ol-control ol-unselectable';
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

    const baseLayers = [
      { name: 'Street Map', layer: mapInstanceRef.current.getLayers().getArray()[0] },
      { name: 'Satellite', layer: mapInstanceRef.current.getLayers().getArray()[1] },
      { name: 'Terrain', layer: mapInstanceRef.current.getLayers().getArray()[2] }
    ];

    // Create map selector button
    const mapButton = document.createElement('button');
    mapButton.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border: none;
      background: white;
      color: #374151;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    `;

    mapButton.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="12,2 2,7 12,12 22,7"></polygon>
        <polyline points="2,17 12,22 22,17"></polyline>
        <polyline points="2,12 12,17 22,12"></polyline>
      </svg>
    `;

    // Create map dropdown menu
    const mapDropdown = document.createElement('div');
    mapDropdown.style.cssText = `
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
      min-width: 140px;
      overflow: hidden;
    `;

    baseLayers.forEach((layerInfo, index) => {
      const option = document.createElement('button');
      option.style.cssText = `
        display: flex;
        align-items: center;
        width: 100%;
        padding: 10px 12px;
        border: none;
        background: ${index === 0 ? '#f0fdf4' : 'white'};
        color: ${index === 0 ? '#10b981' : '#374151'};
        text-align: left;
        cursor: pointer;
        font-size: 13px;
        font-weight: ${index === 0 ? '600' : '500'};
        transition: all 0.2s;
        border-bottom: ${index < baseLayers.length - 1 ? '1px solid #f3f4f6' : 'none'};
      `;

      const getLayerIcon = (layerName: string) => {
        switch(layerName) {
          case 'Street Map':
            return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>`;
          case 'Satellite':
            return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
              <path d="M4 4l16 16"></path>
              <path d="m6.5 6.5 10 10"></path>
              <path d="m9 9 6 6"></path>
              <circle cx="12" cy="12" r="2"></circle>
            </svg>`;
          case 'Terrain':
            return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
              <path d="m8 3 4 8 5-5 5 15H2L8 3z"></path>
            </svg>`;
          default:
            return '';
        }
      };

      option.innerHTML = `${getLayerIcon(layerInfo.name)}<span>${layerInfo.name}</span>`;

      option.addEventListener('click', () => {
        baseLayers.forEach(l => l.layer?.setVisible(false));
        layerInfo.layer?.setVisible(true);
        
        mapDropdown.querySelectorAll('button').forEach((btn, i) => {
          btn.style.background = i === index ? '#f0fdf4' : 'white';
          btn.style.color = i === index ? '#10b981' : '#374151';
          btn.style.fontWeight = i === index ? '600' : '500';
        });
        
        mapDropdown.style.display = 'none';
      });

      mapDropdown.appendChild(option);
    });

    // Map selector events
    mapButton.addEventListener('click', (e) => {
      e.stopPropagation();
      mapDropdown.style.display = mapDropdown.style.display === 'none' ? 'block' : 'none';
      // Close GIS layers if open
      const gisDropdown = mapRef.current?.querySelector('.gis-layers-control .gis-dropdown') as HTMLElement;
      if (gisDropdown) gisDropdown.style.display = 'none';
    });

    mapSelector.appendChild(mapButton);
    mapSelector.appendChild(mapDropdown);
    mapRef.current.appendChild(mapSelector);

    // 2. GIS LAYERS CONTROL (Below Map Selector)
    if (gisLayers.length > 0) {
      const gisControl = document.createElement('div');
      gisControl.className = 'ol-control ol-unselectable gis-layers-control';
      gisControl.style.cssText = `
        position: absolute;
        top: 60px;
        right: 10px;
        background: rgba(255,255,255,0.95);
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        border: 1px solid rgba(0,0,0,0.1);
        font-family: system-ui, -apple-system, sans-serif;
      `;

      // Create GIS layers button
      const gisButton = document.createElement('button');
      gisButton.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: none;
        background: white;
        color: #374151;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        position: relative;
      `;

      gisButton.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
        </svg>
        <span style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; border-radius: 50%; width: 16px; height: 16px; font-size: 10px; display: flex; align-items: center; justify-content: center; font-weight: bold;">
          ${gisLayers.length}
        </span>
      `;

      // Create GIS dropdown menu
      const gisDropdown = document.createElement('div');
      gisDropdown.className = 'gis-dropdown';
      gisDropdown.style.cssText = `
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
        min-width: 220px;
        max-width: 280px;
        overflow: hidden;
      `;

      // GIS layers header
      const gisHeader = document.createElement('div');
      gisHeader.style.cssText = `
        padding: 12px;
        background: #f8fafc;
        border-bottom: 1px solid #f1f5f9;
        font-size: 12px;
        font-weight: 600;
        color: #475569;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      `;
      gisHeader.textContent = `GIS Layers (${gisLayers.length})`;
      gisDropdown.appendChild(gisHeader);

      // Add each GIS layer
      gisLayers.forEach((gisLayer) => {
        const layerOption = document.createElement('div');
        layerOption.style.cssText = `
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px;
          border-bottom: 1px solid #f8fafc;
          transition: all 0.2s;
        `;

        const layerInfo = document.createElement('div');
        layerInfo.style.cssText = `
          display: flex;
          align-items: center;
          flex: 1;
          min-width: 0;
        `;

        const categoryIcon = getCategoryIcon(gisLayer.category);
        const layerName = document.createElement('span');
        layerName.style.cssText = `
          font-size: 12px;
          color: #374151;
          margin-left: 8px;
          font-weight: 500;
        `;
        layerName.textContent = gisLayer.name.length > 18 
          ? gisLayer.name.substring(0, 18) + '...' 
          : gisLayer.name;

        layerInfo.innerHTML = `<span style="font-size: 14px;">${categoryIcon}</span>`;
        layerInfo.appendChild(layerName);

        const controls = document.createElement('div');
        controls.style.cssText = `
          display: flex;
          align-items: center;
          gap: 6px;
        `;

        // Visibility toggle
        const visibilityBtn = document.createElement('button');
        visibilityBtn.style.cssText = `
          background: ${gisLayer.visible ? '#10b981' : '#e5e7eb'};
          border: none;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
          transition: all 0.2s;
          font-size: 10px;
          color: ${gisLayer.visible ? 'white' : '#6b7280'};
          font-weight: 500;
        `;
        visibilityBtn.textContent = gisLayer.visible ? 'ON' : 'OFF';
        
        visibilityBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleLayerVisibility(gisLayer.id);
        });

        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.style.cssText = `
          background: #fee2e2;
          border: none;
          cursor: pointer;
          padding: 4px 6px;
          border-radius: 4px;
          transition: all 0.2s;
          color: #dc2626;
          font-size: 12px;
          font-weight: 500;
        `;
        removeBtn.innerHTML = '×';
        
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeGISLayer(gisLayer.id);
        });

        controls.appendChild(visibilityBtn);
        controls.appendChild(removeBtn);

        layerOption.appendChild(layerInfo);
        layerOption.appendChild(controls);

        layerOption.addEventListener('mouseenter', () => {
          layerOption.style.background = '#f8fafc';
        });

        layerOption.addEventListener('mouseleave', () => {
          layerOption.style.background = 'white';
        });

        gisDropdown.appendChild(layerOption);
      });

      // GIS button events
      gisButton.addEventListener('click', (e) => {
        e.stopPropagation();
        gisDropdown.style.display = gisDropdown.style.display === 'none' ? 'block' : 'none';
        // Close map selector if open
        mapDropdown.style.display = 'none';
      });

      gisControl.appendChild(gisButton);
      gisControl.appendChild(gisDropdown);
      mapRef.current.appendChild(gisControl);
    }

    // Close dropdowns when clicking outside
    document.addEventListener('click', () => {
      mapDropdown.style.display = 'none';
      const gisDropdown = mapRef.current?.querySelector('.gis-dropdown') as HTMLElement;
      if (gisDropdown) gisDropdown.style.display = 'none';
    });
  };

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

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

    // Create vector layer for markers and data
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

    // Initialize map centered on UK
    const map = new Map({
      target: mapRef.current,
      layers: [osmLayer, satelliteLayer, terrainLayer, vectorLayer],
      view: new View({
        center: fromLonLat([-2.5, 54.5]), // UK center (covers England, Scotland, Wales, N. Ireland)
        zoom: 5.5,
        projection: 'EPSG:3857'
      }),
      controls: [] // Remove default controls for cleaner look
    });

    // Fetch and add Scottish Power HQ (Scotland data focus)
    const fetchScottishPowerHQ = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/scottish-power-hq');
        const hqData: ScottishPowerHQ = await response.json();
        
        // Create HQ marker feature
        const hqFeature = new Feature({
          geometry: new Point(fromLonLat([hqData.coordinates.lng, hqData.coordinates.lat])),
          name: hqData.name,
          address: hqData.address,
          type: hqData.type,
          description: hqData.description
        });

        // Create custom style for HQ marker using HiOutlineBuildingOffice2 icon
        const createHQIcon = () => {
          const svg = `
            <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <!-- Background circle with gradient -->
              <defs>
                <radialGradient id="bgGradient" cx="50%" cy="30%" r="70%">
                  <stop offset="0%" style="stop-color:#34d399;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#10b981;stop-opacity:1" />
                </radialGradient>
                <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.3"/>
                </filter>
              </defs>
              
              <!-- Main circle with shadow -->
              <circle cx="16" cy="16" r="14" fill="url(#bgGradient)" stroke="#ffffff" stroke-width="2" filter="url(#shadow)"/>
              
              <!-- HiOutlineBuildingOffice2 icon path (scaled and centered) -->
              <g transform="translate(8, 8) scale(0.67)">
                <path d="M3 21h18" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M5 21V7l8-4v18" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M19 21V11l-6-4" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M9 9v.01" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M9 12v.01" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M9 15v.01" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
                <path d="M9 18v.01" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
              </g>
              
              <!-- Pulsing ring animation -->
              <circle cx="16" cy="16" r="15" fill="none" stroke="#10b981" stroke-width="1" opacity="0.6">
                <animate attributeName="r" values="15;18;15" dur="2s" repeatCount="indefinite"/>
                <animate attributeName="opacity" values="0.6;0.2;0.6" dur="2s" repeatCount="indefinite"/>
              </circle>
            </svg>
          `;
          
          const blob = new Blob([svg], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(blob);
          
          return new Icon({
            src: url,
            size: [32, 32],
            anchor: [0.5, 0.5],
            scale: 1
          });
        };

        const hqStyle = new Style({
          image: createHQIcon()
        });

        hqFeature.setStyle(hqStyle);
        vectorSource.addFeature(hqFeature);

        // Create popup overlay
        const createPopupOverlay = () => {
          const popupElement = document.createElement('div');
          popupElement.className = 'ol-popup';
          popupElement.style.cssText = `
            position: absolute;
            background: white;
            border-radius: 10px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.12);
            border: 1px solid rgba(0,0,0,0.08);
            padding: 0;
            width: 240px;
            font-family: system-ui, -apple-system, sans-serif;
            z-index: 1000;
            display: none;
          `;

          const popupContent = document.createElement('div');
          popupContent.style.cssText = `
            padding: 12px;
          `;

          const closeButton = document.createElement('button');
          closeButton.innerHTML = '×';
          closeButton.style.cssText = `
            position: absolute;
            top: 6px;
            right: 6px;
            background: none;
            border: none;
            font-size: 16px;
            color: #9ca3af;
            cursor: pointer;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
          `;

          closeButton.addEventListener('mouseenter', () => {
            closeButton.style.background = '#f3f4f6';
          });

          closeButton.addEventListener('mouseleave', () => {
            closeButton.style.background = 'none';
          });

          closeButton.addEventListener('click', () => {
            popupElement.style.display = 'none';
          });

          popupElement.appendChild(closeButton);
          popupElement.appendChild(popupContent);
          mapRef.current?.appendChild(popupElement);

          return { element: popupElement, content: popupContent };
        };

        const popup = createPopupOverlay();

        // Add click handler for popup
        map.on('click', (event) => {
          const feature = map.forEachFeatureAtPixel(event.pixel, (feature) => feature);
          if (feature && feature.get('name')) {
            const geometry = feature.getGeometry();
            if (geometry && geometry instanceof Point) {
              const coordinates = geometry.getCoordinates();
              if (coordinates) {
                // Show compact popup with HQ information
                popup.content.innerHTML = `
                  <div style="display: flex; align-items: center; margin-bottom: 10px;">
                    <div style="width: 24px; height: 24px; background: linear-gradient(135deg, #34d399, #10b981); border-radius: 6px; display: flex; align-items: center; justify-content: center; margin-right: 10px; flex-shrink: 0;">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
                        <path d="M3 21h18"/>
                        <path d="M5 21V7l8-4v18"/>
                        <path d="M19 21V11l-6-4"/>
                      </svg>
                    </div>
                    <div style="min-width: 0;">
                      <h3 style="margin: 0; font-size: 14px; font-weight: 600; color: #1f2937; line-height: 1.2;">${feature.get('name')}</h3>
                      <p style="margin: 0; font-size: 11px; color: #10b981; font-weight: 500;">Corporate HQ</p>
                    </div>
                  </div>
                  
                  <div style="space-y: 6px;">
                    <div style="display: flex; align-items: start; margin-bottom: 6px;">
                      <span style="font-size: 11px; color: #6b7280; margin-right: 6px; flex-shrink: 0;">📍</span>
                      <span style="font-size: 11px; color: #6b7280; line-height: 1.3;">${feature.get('address')}</span>
                    </div>
                    
                    <div style="display: flex; align-items: center; margin-bottom: 6px;">
                      <span style="font-size: 11px; color: #6b7280; margin-right: 6px;">🗺️</span>
                      <span style="font-size: 11px; color: #6b7280;">${hqData.coordinates.lat.toFixed(4)}°N, ${Math.abs(hqData.coordinates.lng).toFixed(4)}°W</span>
                    </div>
                  </div>
                  
                  <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #f3f4f6;">
                    <div style="font-size: 10px; color: #9ca3af; text-align: center;">
                      Scotland Wind Data Source
                    </div>
                  </div>
                `;

                // Position popup near the click
                const pixel = map.getPixelFromCoordinate(coordinates);
                popup.element.style.left = `${pixel[0] + 10}px`;
                popup.element.style.top = `${pixel[1] - 10}px`;
                popup.element.style.display = 'block';
              }
            }
          } else {
            // Hide popup when clicking elsewhere
            popup.element.style.display = 'none';
          }
        });

      } catch (error) {
        console.error('Failed to fetch Scottish Power HQ:', error);
      }
    };

    // Add separate map selection and GIS layers controls
    const addSeparateLayerControls = () => {
      // 1. BASE MAP SELECTOR (Top Right)
      const mapSelector = document.createElement('div');
      mapSelector.className = 'ol-control ol-unselectable';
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

      const baseLayers = [
        { name: 'Street Map', layer: osmLayer },
        { name: 'Satellite', layer: satelliteLayer },
        { name: 'Terrain', layer: terrainLayer }
      ];

      let currentLayerIndex = 0;

      // Create map selector button
      const mapButton = document.createElement('button');
      mapButton.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: none;
        background: white;
        color: #374151;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      `;

      mapButton.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12,2 2,7 12,12 22,7"></polygon>
          <polyline points="2,17 12,22 22,17"></polyline>
          <polyline points="2,12 12,17 22,12"></polyline>
        </svg>
      `;

      // Create map dropdown menu
      const mapDropdown = document.createElement('div');
      mapDropdown.style.cssText = `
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
        min-width: 140px;
        overflow: hidden;
      `;

      baseLayers.forEach((layerInfo, index) => {
        const option = document.createElement('button');
        option.style.cssText = `
          display: flex;
          align-items: center;
          width: 100%;
          padding: 10px 12px;
          border: none;
          background: ${index === 0 ? '#f0fdf4' : 'white'};
          color: ${index === 0 ? '#10b981' : '#374151'};
          text-align: left;
          cursor: pointer;
          font-size: 13px;
          font-weight: ${index === 0 ? '600' : '500'};
          transition: all 0.2s;
          border-bottom: ${index < baseLayers.length - 1 ? '1px solid #f3f4f6' : 'none'};
        `;

        const getLayerIcon = (layerName: string) => {
          switch(layerName) {
            case 'Street Map':
              return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>`;
            case 'Satellite':
              return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
                <path d="M4 4l16 16"></path>
                <path d="m6.5 6.5 10 10"></path>
                <path d="m9 9 6 6"></path>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>`;
            case 'Terrain':
              return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 8px;">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z"></path>
              </svg>`;
            default:
              return '';
          }
        };

        option.innerHTML = `${getLayerIcon(layerInfo.name)}<span>${layerInfo.name}</span>`;

        option.addEventListener('click', () => {
          baseLayers.forEach(l => l.layer.setVisible(false));
          layerInfo.layer.setVisible(true);
          currentLayerIndex = index;
          
          mapDropdown.querySelectorAll('button').forEach((btn, i) => {
            btn.style.background = i === index ? '#f0fdf4' : 'white';
            btn.style.color = i === index ? '#10b981' : '#374151';
            btn.style.fontWeight = i === index ? '600' : '500';
          });
          
          mapDropdown.style.display = 'none';
        });

        mapDropdown.appendChild(option);
      });

      // Map selector events
      mapButton.addEventListener('click', (e) => {
        e.stopPropagation();
        mapDropdown.style.display = mapDropdown.style.display === 'none' ? 'block' : 'none';
        // Close GIS layers if open
        if (gisDropdown) gisDropdown.style.display = 'none';
      });

      mapSelector.appendChild(mapButton);
      mapSelector.appendChild(mapDropdown);
      mapRef.current?.appendChild(mapSelector);

      // 2. GIS LAYERS CONTROL (Below Map Selector)
      let gisControl: HTMLElement | null = null;
      let gisDropdown: HTMLElement | null = null;

      if (gisLayers.length > 0) {
        gisControl = document.createElement('div');
        gisControl.className = 'ol-control ol-unselectable gis-layers-control';
        gisControl.style.cssText = `
          position: absolute;
          top: 60px;
          right: 10px;
          background: rgba(255,255,255,0.95);
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          border: 1px solid rgba(0,0,0,0.1);
          font-family: system-ui, -apple-system, sans-serif;
        `;

        // Create GIS layers button
        const gisButton = document.createElement('button');
        gisButton.style.cssText = `
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border: none;
          background: white;
          color: #374151;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          position: relative;
        `;

        gisButton.innerHTML = `
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
            <polyline points="14,2 14,8 20,8"></polyline>
          </svg>
          <span style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: white; border-radius: 50%; width: 16px; height: 16px; font-size: 10px; display: flex; align-items: center; justify-content: center; font-weight: bold;">
            ${gisLayers.length}
          </span>
        `;

        // Create GIS dropdown menu
        gisDropdown = document.createElement('div');
        gisDropdown.style.cssText = `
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
          min-width: 220px;
          max-width: 280px;
          overflow: hidden;
        `;

        // GIS layers header
        const gisHeader = document.createElement('div');
        gisHeader.style.cssText = `
          padding: 12px;
          background: #f8fafc;
          border-bottom: 1px solid #f1f5f9;
          font-size: 12px;
          font-weight: 600;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        `;
        gisHeader.textContent = `GIS Layers (${gisLayers.length})`;
        gisDropdown.appendChild(gisHeader);

        // Add each GIS layer
        gisLayers.forEach((gisLayer) => {
          const layerOption = document.createElement('div');
          layerOption.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 12px;
            border-bottom: 1px solid #f8fafc;
            transition: all 0.2s;
          `;

          const layerInfo = document.createElement('div');
          layerInfo.style.cssText = `
            display: flex;
            align-items: center;
            flex: 1;
            min-width: 0;
          `;

          const categoryIcon = getCategoryIcon(gisLayer.category);
          const layerName = document.createElement('span');
          layerName.style.cssText = `
            font-size: 12px;
            color: #374151;
            margin-left: 8px;
            font-weight: 500;
          `;
          layerName.textContent = gisLayer.name.length > 18 
            ? gisLayer.name.substring(0, 18) + '...' 
            : gisLayer.name;

          layerInfo.innerHTML = `<span style="font-size: 14px;">${categoryIcon}</span>`;
          layerInfo.appendChild(layerName);

          const controls = document.createElement('div');
          controls.style.cssText = `
            display: flex;
            align-items: center;
            gap: 6px;
          `;

          // Visibility toggle
          const visibilityBtn = document.createElement('button');
          visibilityBtn.style.cssText = `
            background: ${gisLayer.visible ? '#10b981' : '#e5e7eb'};
            border: none;
            cursor: pointer;
            padding: 4px 8px;
            border-radius: 4px;
            transition: all 0.2s;
            font-size: 10px;
            color: ${gisLayer.visible ? 'white' : '#6b7280'};
            font-weight: 500;
          `;
          visibilityBtn.textContent = gisLayer.visible ? 'ON' : 'OFF';
          
          visibilityBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleLayerVisibility(gisLayer.id);
          });

          // Remove button
          const removeBtn = document.createElement('button');
          removeBtn.style.cssText = `
            background: #fee2e2;
            border: none;
            cursor: pointer;
            padding: 4px 6px;
            border-radius: 4px;
            transition: all 0.2s;
            color: #dc2626;
            font-size: 12px;
            font-weight: 500;
          `;
          removeBtn.innerHTML = '×';
          
          removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeGISLayer(gisLayer.id);
          });

          controls.appendChild(visibilityBtn);
          controls.appendChild(removeBtn);

          layerOption.appendChild(layerInfo);
          layerOption.appendChild(controls);

          layerOption.addEventListener('mouseenter', () => {
            layerOption.style.background = '#f8fafc';
          });

          layerOption.addEventListener('mouseleave', () => {
            layerOption.style.background = 'white';
          });

          if (gisDropdown) gisDropdown.appendChild(layerOption);
        });

        // GIS button events
        gisButton.addEventListener('click', (e) => {
          e.stopPropagation();
          gisDropdown!.style.display = gisDropdown!.style.display === 'none' ? 'block' : 'none';
          // Close map selector if open
          mapDropdown.style.display = 'none';
        });

        gisControl.appendChild(gisButton);
        gisControl.appendChild(gisDropdown);
        mapRef.current?.appendChild(gisControl);
      }

      // Close dropdowns when clicking outside
      document.addEventListener('click', () => {
        mapDropdown.style.display = 'none';
        if (gisDropdown) gisDropdown.style.display = 'none';
      });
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

    fetchScottishPowerHQ();
    addSeparateLayerControls();

    // Store map instance
    mapInstanceRef.current = map;

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setTarget(undefined);
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Effect to handle GIS layer changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Remove existing layer controls
    const existingControls = mapRef.current?.querySelectorAll('.ol-control');
    if (existingControls) {
      existingControls.forEach(control => control.remove());
    }

    // Re-add separate layer controls with updated GIS layers
    addSeparateLayerControls();
  }, [gisLayers, toggleLayerVisibility, removeGISLayer]);

  // Effect to add/remove actual GIS layers on the map
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    
    console.log('GIS layers changed, updating map:', gisLayers);
    
    // Remove existing GIS layers from map
    const existingGISLayers = map.getLayers().getArray().filter(layer => 
      layer.get('isGISLayer')
    );
    existingGISLayers.forEach(layer => {
      console.log('Removing existing GIS layer:', layer.get('gisLayerName'));
      map.removeLayer(layer);
    });

    // Add new GIS layers to map
    gisLayers.forEach(async (gisLayer) => {
      if (!gisLayer.visible) {
        console.log('⏭️ Skipping invisible layer:', gisLayer.name);
        return;
      }

      console.log('🗺️ Adding GIS layer to map:', gisLayer.name, gisLayer.type);

      try {
        let olLayer;
        
        if (gisLayer.type === 'raster') {
          // Create raster layer (for .tif files)
          console.log('🖼️ Creating raster layer for:', gisLayer.name);
          olLayer = new ImageLayer({
            source: new ImageWMS({
              url: `http://localhost:5000/api/gis/raster/${gisLayer.id}`,
              params: {'LAYERS': gisLayer.id},
              serverType: 'geoserver'
            }),
            opacity: 0.7
          });
        } else {
          // Create vector layer (for shapefiles, geojson, etc.)
          console.log('📍 Creating vector layer for:', gisLayer.name);
          console.log('🔗 Fetching data from:', `http://localhost:5000/api/gis/vector/${gisLayer.id}`);
          
          // Create vector source with authentication
          const vectorSource = new VectorSource({
            format: new GeoJSON(),
            loader: async (extent, resolution, projection) => {
              try {
                const token = localStorage.getItem('token');
                console.log('🔐 Fetching GIS data with token for:', gisLayer.name);
                
                const response = await fetch(`http://localhost:5000/api/gis/vector/${gisLayer.id}`, {
                  headers: {
                    'Authorization': `Bearer ${token}`
                  }
                });
                
                if (!response.ok) {
                  console.error('❌ Failed to fetch GIS data for', gisLayer.name, ':', response.status, response.statusText);
                  const errorText = await response.text();
                  console.error('❌ Error details:', errorText);
                  return;
                }
                
                const geojsonData = await response.json();
                console.log('✅ Received GeoJSON data for:', gisLayer.name, 'Features:', geojsonData.features?.length || 0);
                
                if (!geojsonData.features || geojsonData.features.length === 0) {
                  console.warn('⚠️ No features found for:', gisLayer.name);
                  return;
                }
                
                const features = new GeoJSON().readFeatures(geojsonData, {
                  featureProjection: projection
                });
                
                console.log('📍 Parsed features for map:', features.length);
                vectorSource.addFeatures(features);
                
                // Log extent of features for debugging
                if (features.length > 0) {
                  const extent = vectorSource.getExtent();
                  console.log('📐 Layer extent:', extent);
                }
                
              } catch (error) {
                console.error('❌ Error loading GIS data for:', gisLayer.name, error);
              }
            }
          });

          // Add loading and error handlers
          vectorSource.on('featuresloadstart', () => {
            console.log('⏳ Started loading features for:', gisLayer.name);
          });

          vectorSource.on('featuresloadend', () => {
            console.log('✅ Finished loading features for:', gisLayer.name);
            const features = vectorSource.getFeatures();
            console.log('📊 Total features loaded:', features.length);
          });

          vectorSource.on('featuresloaderror', (event) => {
            console.error('❌ Error loading features for:', gisLayer.name, event);
          });

          // Style based on category
        const style = getGISLayerStyle(gisLayer.category);
        
        olLayer = new VectorLayer({
          source: vectorSource,
          style: style
        });
      }

        // Mark as GIS layer and set metadata
        olLayer.set('isGISLayer', true);
        olLayer.set('gisLayerId', gisLayer.id);
        olLayer.set('gisLayerName', gisLayer.name);
        olLayer.set('gisLayerCategory', gisLayer.category);
        
        // Add to map
        console.log('✅ Adding layer to map:', gisLayer.name);
        map.addLayer(olLayer);
        
      } catch (error) {
        console.error('❌ Failed to create layer for:', gisLayer.name, error);
      }
    });
  }, [gisLayers]);

  // Function to get style based on GIS layer category
  const getGISLayerStyle = (category: string) => {
    const styles = {
      wind_data: new Style({
        fill: new Fill({ color: 'rgba(59, 130, 246, 0.3)' }),
        stroke: new Stroke({ color: '#3b82f6', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#3b82f6' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      environmental: new Style({
        fill: new Fill({ color: 'rgba(34, 197, 94, 0.3)' }),
        stroke: new Stroke({ color: '#22c55e', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#22c55e' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      infrastructure: new Style({
        fill: new Fill({ color: 'rgba(249, 115, 22, 0.3)' }),
        stroke: new Stroke({ color: '#f97316', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#f97316' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      terrain: new Style({
        fill: new Fill({ color: 'rgba(168, 85, 247, 0.3)' }),
        stroke: new Stroke({ color: '#a855f7', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#a855f7' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      boundaries: new Style({
        fill: new Fill({ color: 'rgba(239, 68, 68, 0.3)' }),
        stroke: new Stroke({ color: '#ef4444', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#ef4444' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      constraints: new Style({
        fill: new Fill({ color: 'rgba(107, 114, 128, 0.3)' }),
        stroke: new Stroke({ color: '#6b7280', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#6b7280' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      }),
      general: new Style({
        fill: new Fill({ color: 'rgba(156, 163, 175, 0.3)' }),
        stroke: new Stroke({ color: '#9ca3af', width: 2 }),
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#9ca3af' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      })
    };
    
    return styles[category as keyof typeof styles] || styles.general;
  };

  return (
    <div className={`relative ${className}`}>
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
      
      {/* OpenLayers Attribution */}
      <div className="absolute bottom-0 right-0 text-xs text-gray-500 bg-white/90 px-2 py-1 flex items-center space-x-1">
        <span>© OpenLayers</span>
      </div>
      

    </div>
  );
};