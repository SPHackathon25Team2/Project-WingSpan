import React, { useEffect, useRef, useState } from 'react';
import { SelectedFeature, PopupPosition } from '../../../types/mapInteraction';
import { LoadingSpinner } from './LoadingSpinner';
import { 
  formatPropertyValue, 
  formatPropertyKey, 
  getRelevantProperties, 
  formatCoordinates,
  getGeometryInfo,
  getCategoryInfo 
} from '../../../utils/featureFormatting';

interface FeaturePopupProps {
  feature: SelectedFeature | null;
  position: PopupPosition | null;
  onClose: () => void;
  mapBounds?: DOMRect;
  isLoading?: boolean;
}

export const FeaturePopup: React.FC<FeaturePopupProps> = ({
  feature,
  position,
  onClose,
  mapBounds,
  isLoading = false
}) => {
  const popupRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (feature && position) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [feature, position, onClose]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (feature && position) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [feature, position, onClose]);

  if (!feature || !position) return null;

  // Calculate popup positioning to avoid screen edges
  const getPopupStyle = (): React.CSSProperties => {
    const popupWidth = 280;
    const popupMaxHeight = 320;
    
    let left = position.x;
    let top = position.y;
    let transform = 'translate(-50%, -100%)';
    
    // Adjust horizontal position if too close to edges
    if (mapBounds) {
      if (left - popupWidth / 2 < mapBounds.left) {
        left = mapBounds.left + popupWidth / 2 + 10;
      } else if (left + popupWidth / 2 > mapBounds.right) {
        left = mapBounds.right - popupWidth / 2 - 10;
      }
      
      // Adjust vertical position if too close to top
      if (top - popupMaxHeight < mapBounds.top) {
        transform = 'translate(-50%, 10px)';
      }
    }

    return {
      position: 'absolute',
      left: `${left}px`,
      top: `${top}px`,
      transform,
      zIndex: 2000,
      width: `${popupWidth}px`,
      maxHeight: `${popupMaxHeight}px`,
    };
  };

  // Utility functions are now imported from featureFormatting.ts

  return (
    <div
      ref={popupRef}
      style={getPopupStyle()}
      className="bg-white rounded-lg shadow-xl border border-green-200 overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-green-500 to-green-600 p-2 text-white">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-1">
              <span className="text-sm">{getGeometryInfo(feature.geometryType).icon}</span>
              <h3 className="font-semibold text-xs truncate">{feature.layerName}</h3>
            </div>
            <p className="text-xs opacity-90">
              {getCategoryInfo(feature.category).name} • {getGeometryInfo(feature.geometryType).description}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-2 text-white hover:text-gray-200 transition-colors flex-shrink-0"
            aria-label="Close popup"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 max-h-64 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <LoadingSpinner size="sm" />
            <span className="ml-2 text-xs text-gray-600">Loading...</span>
          </div>
        ) : hasError ? (
          <div className="text-center py-4">
            <div className="text-red-500 mb-1">⚠️</div>
            <div className="text-xs text-red-600">Failed to load details</div>
            <button 
              onClick={() => setHasError(false)}
              className="text-xs text-green-600 hover:text-green-700 mt-1"
            >
              Try again
            </button>
          </div>
        ) : feature.type === 'cluster' ? (
          <div>
            <div className="text-sm text-gray-600 mb-2">
              <span className="font-medium text-green-600">{feature.clusterSize} features</span> clustered here
            </div>
            <div className="text-xs text-gray-500 mb-2">
              Zoom in to see individual features
            </div>
            {feature.clusterFeatures && feature.clusterFeatures.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-gray-700 mb-1">Sample Features:</h4>
                <div className="space-y-1">
                  {feature.clusterFeatures.slice(0, 2).map((clusterFeature, index) => (
                    <div key={index} className="bg-green-50 rounded p-1">
                      <div className="text-xs font-medium text-gray-800">
                        {clusterFeature.geometryType} Feature
                      </div>
                      {getRelevantProperties(clusterFeature.properties).slice(0, 1).map(([key, value]) => (
                        <div key={key} className="text-xs text-gray-600">
                          <span className="capitalize">{formatPropertyKey(key)}:</span> {formatPropertyValue(value)}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Coordinates for points */}
            {feature.coordinates && (
              <div className="mb-2 p-2 bg-green-50 rounded">
                <div className="text-xs font-medium text-green-800 mb-1">📍 Location</div>
                <div className="text-xs text-green-700 font-mono">
                  {formatCoordinates(feature.coordinates)}
                </div>
              </div>
            )}

            {/* Area for polygons */}
            {feature.geometryType.includes('Polygon') && (
              <div className="mb-2 p-2 bg-green-50 rounded">
                <div className="text-xs font-medium text-green-800 mb-1">🔷 Area</div>
                <div className="text-xs text-green-700">
                  Area calculation available
                </div>
              </div>
            )}

            {/* Feature Properties */}
            {feature.properties && Object.keys(feature.properties).length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-gray-700 mb-1">Properties</h4>
                <div className="space-y-1">
                  {getRelevantProperties(feature.properties).slice(0, 6).map(([key, value]) => (
                    <div key={key} className="flex justify-between items-start text-xs">
                      <span className="text-gray-600 font-medium mr-2 flex-shrink-0">
                        {formatPropertyKey(key)}:
                      </span>
                      <span className="text-gray-900 text-right break-words">
                        {formatPropertyValue(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No properties message */}
            {(!feature.properties || Object.keys(feature.properties).length === 0) && (
              <div className="text-xs text-gray-500 italic">
                No additional properties available for this feature.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};