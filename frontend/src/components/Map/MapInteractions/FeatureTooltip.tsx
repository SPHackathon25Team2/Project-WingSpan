import React, { useState, useEffect } from 'react';
import { HoveredFeature, PopupPosition } from '../../../types/mapInteraction';
import { getCategoryInfo, getGeometryInfo } from '../../../utils/featureFormatting';

interface FeatureTooltipProps {
  feature: HoveredFeature | null;
  position: PopupPosition | null;
  delay?: number;
}

export const FeatureTooltip: React.FC<FeatureTooltipProps> = ({
  feature,
  position,
  delay = 500
}) => {
  const [isVisible, setIsVisible] = useState(false);

  // Handle hover delay to prevent flickering
  useEffect(() => {
    if (feature && position) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, delay);

      return () => {
        clearTimeout(timer);
        setIsVisible(false);
      };
    } else {
      setIsVisible(false);
    }
  }, [feature, position, delay]);

  if (!feature || !position || !isVisible) return null;

  // Calculate tooltip positioning to stay within viewport
  const getTooltipStyle = (): React.CSSProperties => {
    const tooltipWidth = 200;
    const tooltipHeight = 60;
    
    let left = position.x;
    let top = position.y - tooltipHeight - 10; // Position above cursor
    
    // Adjust horizontal position if too close to edges
    if (left + tooltipWidth > window.innerWidth) {
      left = window.innerWidth - tooltipWidth - 10;
    }
    if (left < 10) {
      left = 10;
    }
    
    // Adjust vertical position if too close to top
    if (top < 10) {
      top = position.y + 20; // Position below cursor instead
    }

    return {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      zIndex: 1500,
      width: `${tooltipWidth}px`,
      pointerEvents: 'none', // Don't interfere with mouse events
    };
  };

  return (
    <div
      style={getTooltipStyle()}
      className="bg-black/80 text-white px-3 py-2 rounded-lg text-xs shadow-lg"
    >
      <div className="flex items-center space-x-1 font-semibold truncate">
        <span>{getGeometryInfo(feature.geometryType).icon}</span>
        <span>{feature.layerName}</span>
      </div>
      <div className="text-gray-300">
        {getGeometryInfo(feature.geometryType).description}
        {feature.featureCount && feature.featureCount > 1 && (
          <span> • {feature.featureCount} features</span>
        )}
      </div>
      <div className="text-gray-400 text-xs flex items-center space-x-1">
        <span>{getCategoryInfo(feature.category).icon}</span>
        <span>{getCategoryInfo(feature.category).name}</span>
      </div>
      
      {/* Tooltip arrow */}
      <div 
        className="absolute w-2 h-2 bg-black/80 transform rotate-45"
        style={{
          left: '50%',
          bottom: '-4px',
          marginLeft: '-4px',
        }}
      />
    </div>
  );
};