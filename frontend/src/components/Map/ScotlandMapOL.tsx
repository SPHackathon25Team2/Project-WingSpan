import React, { useEffect, useRef } from 'react';
import { Map, View } from 'ol';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import { Feature } from 'ol';
import { Point } from 'ol/geom';
import { Style, Icon, Circle, Fill, Stroke } from 'ol/style';
import { fromLonLat } from 'ol/proj';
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

    // Initialize map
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

    // Fetch and add Scottish Power HQ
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

        // Create custom style for HQ marker
        const hqStyle = new Style({
          image: new Circle({
            radius: 12,
            fill: new Fill({ color: '#10b981' }),
            stroke: new Stroke({ color: '#ffffff', width: 3 })
          })
        });

        hqFeature.setStyle(hqStyle);
        vectorSource.addFeature(hqFeature);

        // Add click handler for popup
        map.on('click', (event) => {
          const feature = map.forEachFeatureAtPixel(event.pixel, (feature) => feature);
          if (feature && feature.get('name')) {
            const geometry = feature.getGeometry();
            if (geometry && geometry instanceof Point) {
              const coordinates = geometry.getCoordinates();
              if (coordinates) {
                // Create popup overlay (simplified for now)
                console.log('Clicked on:', feature.get('name'));
                console.log('Address:', feature.get('address'));
                console.log('Coordinates:', hqData.coordinates);
              }
            }
          }
        });

      } catch (error) {
        console.error('Failed to fetch Scottish Power HQ:', error);
      }
    };

    // Add layer switcher functionality
    const addLayerSwitcher = () => {
      const layerSwitcher = document.createElement('div');
      layerSwitcher.className = 'ol-control ol-unselectable';
      layerSwitcher.style.cssText = `
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(255,255,255,0.9);
        border-radius: 6px;
        padding: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      `;

      const layers = [
        { name: 'Street Map', layer: osmLayer },
        { name: 'Satellite', layer: satelliteLayer },
        { name: 'Terrain', layer: terrainLayer }
      ];

      layers.forEach((layerInfo, index) => {
        const button = document.createElement('button');
        button.textContent = layerInfo.name;
        button.style.cssText = `
          display: block;
          width: 100%;
          padding: 4px 8px;
          margin: 2px 0;
          border: none;
          background: ${index === 0 ? '#10b981' : '#f3f4f6'};
          color: ${index === 0 ? 'white' : '#374151'};
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        `;

        button.addEventListener('click', () => {
          // Hide all layers
          layers.forEach(l => l.layer.setVisible(false));
          // Show selected layer
          layerInfo.layer.setVisible(true);
          
          // Update button styles
          layerSwitcher.querySelectorAll('button').forEach((btn, i) => {
            btn.style.background = i === index ? '#10b981' : '#f3f4f6';
            btn.style.color = i === index ? 'white' : '#374151';
          });
        });

        layerSwitcher.appendChild(button);
      });

      mapRef.current?.appendChild(layerSwitcher);
    };

    fetchScottishPowerHQ();
    addLayerSwitcher();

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

  return (
    <div className={`relative ${className}`}>
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
      
      {/* OpenLayers Attribution */}
      <div className="absolute bottom-2 right-2 text-xs text-gray-500 bg-white/80 px-2 py-1 rounded">
        Powered by OpenLayers
      </div>
    </div>
  );
};