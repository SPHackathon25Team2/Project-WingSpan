import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in Leaflet with React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface ScotlandMapProps {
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

export const ScotlandMap: React.FC<ScotlandMapProps> = ({ className = '' }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map centered on Scotland
    const map = L.map(mapRef.current, {
      center: [56.4907, -4.2026], // Scotland center coordinates
      zoom: 6,
      zoomControl: false, // Remove zoom controls
      scrollWheelZoom: true,
      doubleClickZoom: true,
      dragging: true,
    });

    // Fetch Scottish Power HQ from Flask backend
    const fetchScottishPowerHQ = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/scottish-power-hq');
        const hqData: ScottishPowerHQ = await response.json();
        
        // Create special icon for Scottish Power HQ using consistent office icon
        const hqIcon = L.divIcon({
          html: `
            <div style="
              position: relative;
              width: 28px; 
              height: 28px; 
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <!-- Office Building Icon (matching sidebar) -->
              <div style="
                width: 24px;
                height: 24px;
                background: #10b981;
                border-radius: 6px;
                position: relative;
                box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <!-- Office Icon SVG -->
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                  <path d="M3 21h18"/>
                  <path d="M5 21V7l8-4v18"/>
                  <path d="M19 21V11l-6-4"/>
                  <path d="M9 9v.01"/>
                  <path d="M9 12v.01"/>
                  <path d="M9 15v.01"/>
                  <path d="M9 18v.01"/>
                </svg>
              </div>
              <!-- Pulsing ring -->
              <div style="
                position: absolute;
                top: 0;
                left: 0;
                width: 28px;
                height: 28px;
                border: 2px solid #10b981;
                border-radius: 8px;
                animation: pulse 2s infinite;
                opacity: 0.6;
              "></div>
            </div>
          `,
          className: 'scottish-power-hq-marker',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        // Add Scottish Power HQ marker
        L.marker([hqData.coordinates.lat, hqData.coordinates.lng], { icon: hqIcon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family: system-ui; font-size: 12px; min-width: 220px;">
              <div style="border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 8px;">
                <strong style="color: #1f2937; font-size: 14px;">🏢 ${hqData.name}</strong>
              </div>
              <div style="margin-bottom: 6px;">
                <span style="color: #374151; font-weight: 500;">Address:</span><br/>
                <span style="color: #6b7280; font-size: 11px;">${hqData.address}</span>
              </div>
              <div style="margin-bottom: 6px;">
                <span style="color: #374151; font-weight: 500;">Type:</span>
                <span style="color: #10b981; margin-left: 4px; font-weight: 500;">Corporate HQ</span>
              </div>
              <div style="margin-bottom: 8px;">
                <span style="color: #374151; font-weight: 500;">Coordinates:</span>
                <span style="color: #6b7280; margin-left: 4px;">${hqData.coordinates.lat.toFixed(4)}°N, ${Math.abs(hqData.coordinates.lng).toFixed(4)}°W</span>
              </div>
            </div>
          `);
      } catch (error) {
        console.error('Failed to fetch Scottish Power HQ:', error);
      }
    };

    // Add multiple tile layers for different views
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    });

    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '© Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community',
      maxZoom: 18,
    });

    const terrainLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenTopoMap contributors',
      maxZoom: 17,
    });

    // Add default layer
    osmLayer.addTo(map);

    // Create layer control
    const baseLayers = {
      'Street Map': osmLayer,
      'Satellite': satelliteLayer,
      'Terrain': terrainLayer,
    };

    L.control.layers(baseLayers).addTo(map);



    // Add Scotland boundary highlight (approximate)
    const scotlandBounds = L.latLngBounds(
      [54.6, -8.6], // Southwest corner
      [60.9, -0.7]  // Northeast corner
    );

    // Add a subtle rectangle to highlight Scotland region
    L.rectangle(scotlandBounds, {
      color: '#10b981',
      weight: 2,
      opacity: 0.3,
      fillColor: '#10b981',
      fillOpacity: 0.05,
    }).addTo(map);



    // Fetch and add Scottish Power HQ
    fetchScottishPowerHQ();

    // Store map instance
    mapInstanceRef.current = map;

    // Cleanup function
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <style>{`
        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 0.6;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.3;
          }
          100% {
            transform: scale(1);
            opacity: 0.6;
          }
        }
      `}</style>
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: '400px' }}
      />
    </div>
  );
};