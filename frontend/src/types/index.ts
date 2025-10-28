// User types
export interface User {
  id: string;
  username: string;
  role: 'analyst' | 'engineer' | 'manager';
  projects: string[];
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// GIS types
export interface GISLayer {
  id: string;
  name: string;
  type: 'vector' | 'raster';
  category: DataCategory;
  visible: boolean;
  data: any; // GeoJSON data
  style: LayerStyle;
}

export interface LayerStyle {
  color: string;
  fillColor: string;
  fillOpacity: number;
  weight: number;
}

export interface FilterState {
  windSpeed: [number, number];
  proximityToSettlements: number;
  proximityToRoads: number;
  proximityToRailway: number;
  proximityToEnvConstraints: number;
  proximityToWaterbodies: number;
  terrainSlope: [number, number];
  landTypes: string[];
}

// Data upload types
export interface UploadedFile {
  id: string;
  filename: string;
  category: DataCategory;
  status: 'processing' | 'completed' | 'error';
  metadata: FileMetadata;
}

export type DataCategory = 'environmental_constraints' | 'public_infrastructure_roads' | 'public_infrastructure_railways' | 'public_infrastructure_settlements' | 'wind_infrastructure' | 'water' | 'wind' | 'general';

export interface FileMetadata {
  size: number;
  uploadedAt: string;
  processedAt?: string;
  recordCount?: number;
}

// Site and analysis types
export interface Site {
  id: string;
  geometry: any; // GeoJSON geometry
  suitabilityScore: number;
  windSpeedAvg: number;
  landType: string;
  distanceToGrid: number;
  distanceToRoads: number;
  terrainSlope: number;
  environmentalConstraints: boolean;
}

export interface TurbineSpecs {
  model: string;
  height: number;
  rotorDiameter: number;
  capacity: number; // MW
  minSpacing: number; // meters
}

export interface TurbineLayout {
  turbineCount: number;
  positions: Array<{ lat: number; lng: number }>;
  totalCapacity: number;
  estimatedCost: number;
  estimatedYield: number;
}