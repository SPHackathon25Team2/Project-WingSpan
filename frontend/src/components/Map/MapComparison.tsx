import React, { useState } from 'react';
import { OfflineGISMap } from './OfflineGISMap';
import { MapLibreGISMap } from './MapLibreGISMap';

interface MapComparisonProps {
  className?: string;
}

export const MapComparison: React.FC<MapComparisonProps> = ({ className = '' }) => {
  const [activeMap, setActiveMap] = useState<'openlayers' | 'maplibre'>('maplibre');

  return (
    <div className={`relative ${className}`}>
      {/* Map Toggle Controls */}
      <div className="absolute top-4 left-4 z-[1200] bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 p-2">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveMap('maplibre')}
            className={`px-3 py-2 text-xs font-medium rounded transition-colors ${
              activeMap === 'maplibre'
                ? 'bg-green-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            🚀 MapLibre (WebGL)
          </button>
          <button
            onClick={() => setActiveMap('openlayers')}
            className={`px-3 py-2 text-xs font-medium rounded transition-colors ${
              activeMap === 'openlayers'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            🗺️ OpenLayers (Canvas)
          </button>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          {activeMap === 'maplibre' 
            ? 'High-performance WebGL rendering' 
            : 'Traditional Canvas rendering'
          }
        </div>
      </div>

      {/* Render active map */}
      {activeMap === 'maplibre' ? (
        <MapLibreGISMap className="w-full h-full" />
      ) : (
        <OfflineGISMap className="w-full h-full" />
      )}
    </div>
  );
};