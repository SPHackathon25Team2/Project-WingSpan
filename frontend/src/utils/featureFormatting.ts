// Utility functions for formatting feature properties and information

export const formatPropertyValue = (value: any): string => {
  if (value === null || value === undefined) return 'N/A';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    // Format large numbers with commas
    if (value > 1000) {
      return value.toLocaleString();
    }
    // Format decimals to 2 places if needed
    if (value % 1 !== 0) {
      return value.toFixed(2);
    }
    return value.toString();
  }
  if (typeof value === 'string') {
    // Capitalize first letter and replace underscores
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
  }
  return String(value);
};

export const formatPropertyKey = (key: string): string => {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase())
    .trim();
};

export const getRelevantProperties = (properties: Record<string, any>): Array<[string, any]> => {
  // System properties to filter out
  const systemProps = [
    'geometry', 'id', 'fid', 'objectid', 'shape_length', 'shape_area',
    'gml_id', 'ogc_fid', 'wkb_geometry', 'geom', 'the_geom'
  ];
  
  return Object.entries(properties)
    .filter(([key, value]) => 
      !systemProps.includes(key.toLowerCase()) &&
      value !== null &&
      value !== undefined &&
      value !== '' &&
      key !== 'features' // Filter out cluster features property
    )
    .slice(0, 10); // Limit to first 10 properties
};

export const formatCoordinates = (coordinates: [number, number]): string => {
  const [lng, lat] = coordinates;
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
};

export const calculateArea = (geometry: any): string | null => {
  // This would require a proper geometry calculation library
  // For now, return null - can be enhanced later
  if (geometry?.type?.includes('Polygon')) {
    return 'Area calculation available'; // Placeholder
  }
  return null;
};

export const calculateDistance = (geometry: any): string | null => {
  // This would require a proper geometry calculation library
  // For now, return null - can be enhanced later
  if (geometry?.type?.includes('LineString')) {
    return 'Distance calculation available'; // Placeholder
  }
  return null;
};

export const getGeometryInfo = (geometryType: string): { icon: string; description: string } => {
  const geometryInfo = {
    'Point': { icon: '📍', description: 'Point location' },
    'MultiPoint': { icon: '📍', description: 'Multiple points' },
    'LineString': { icon: '📏', description: 'Line feature' },
    'MultiLineString': { icon: '📏', description: 'Multiple lines' },
    'Polygon': { icon: '🔷', description: 'Area boundary' },
    'MultiPolygon': { icon: '🔷', description: 'Multiple areas' }
  };
  
  return geometryInfo[geometryType as keyof typeof geometryInfo] || 
         { icon: '📐', description: 'Geographic feature' };
};

export const getCategoryInfo = (category: string): { color: string; icon: string; name: string } => {
  const categoryInfo = {
    'wind': { color: '#10b981', icon: '💨', name: 'Wind Data' },
    'wind_infrastructure': { color: '#3b82f6', icon: '⚡', name: 'Wind Infrastructure' },
    'environmental_constraints': { color: '#ef4444', icon: '🌿', name: 'Environmental Constraints' },
    'public_infrastructure_roads': { color: '#f59e0b', icon: '🛣️', name: 'Roads' },
    'public_infrastructure_railways': { color: '#8b5cf6', icon: '🚂', name: 'Railways' },
    'public_infrastructure_settlements': { color: '#ec4899', icon: '🏘️', name: 'Settlements' },
    'water': { color: '#06b6d4', icon: '💧', name: 'Water Bodies' },
    'headquarters': { color: '#10b981', icon: '🏢', name: 'Corporate Headquarters' },
    'general': { color: '#6b7280', icon: '📊', name: 'General Data' }
  };
  
  return categoryInfo[category as keyof typeof categoryInfo] || 
         { color: '#6b7280', icon: '📊', name: 'Unknown Category' };
};