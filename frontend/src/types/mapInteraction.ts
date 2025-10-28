// Feature interaction types for GIS map interactivity

export interface FeatureInfo {
  id: string;
  layerId: string;
  layerName: string;
  category: string;
  geometryType: 'Point' | 'Polygon' | 'LineString' | 'MultiPoint' | 'MultiPolygon' | 'MultiLineString';
  properties: Record<string, any>;
  coordinates?: [number, number]; // For points
  bounds?: [[number, number], [number, number]]; // For polygons
}

export interface SelectedFeature extends FeatureInfo {
  type: 'feature' | 'cluster';
  clusterSize?: number;
  clusterFeatures?: FeatureInfo[];
}

export interface HoveredFeature {
  layerName: string;
  category: string;
  geometryType: string;
  featureCount?: number; // For clusters
  coordinate?: [number, number];
}

export interface PopupPosition {
  x: number;
  y: number;
}

export interface MapInteractionState {
  selectedFeature: SelectedFeature | null;
  hoveredFeature: HoveredFeature | null;
  popupPosition: PopupPosition | null;
  isLoading: boolean;
}

export interface MapInteractionHandlers {
  onFeatureClick: (feature: SelectedFeature, position: PopupPosition) => void;
  onFeatureHover: (feature: HoveredFeature | null, position: PopupPosition | null) => void;
  onPopupClose: () => void;
}