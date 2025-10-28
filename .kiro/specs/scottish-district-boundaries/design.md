# Design Document

## Overview

The Scottish District Boundary Visualization feature will extend the existing GIS mapping system to display Scottish regional boundaries and enable district-based site selection. The system will convert CSV boundary data to GeoJSON format, render interactive polygons on the map, and filter the top 3 wind farm sites within selected district boundaries.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React/TypeScript)              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Boundary        │  │ District        │  │ Map          │ │
│  │ Visualization   │  │ Selection       │  │ Integration  │ │
│  │ Component       │  │ Controls        │  │ Layer        │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Boundary        │  │ CSV Data        │  │ Coordinate   │ │
│  │ Data Service    │  │ Parser          │  │ Transform    │ │
│  │                 │  │                 │  │ Utils        │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    Backend (Python/Flask)                   │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Boundary        │  │ Site Selection  │  │ Data         │ │
│  │ Data API        │  │ Filter Service  │  │ Storage      │ │
│  │                 │  │                 │  │              │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### Integration Points

- **Existing GIS Map Components**: Integrate with current map rendering system (MapLibre/OpenLayers)
- **Wind Farm Analyzer**: Connect with site selection algorithms for district-filtered analysis
- **Data Upload System**: Leverage existing file handling infrastructure for boundary data
- **Report Generation**: Include boundary information in existing report workflows

## Components and Interfaces

### Frontend Components

#### 1. BoundaryVisualizationComponent

**Purpose**: Main component for rendering district boundaries and filtering sites

**Props Interface**:
```typescript
interface BoundaryVisualizationProps {
  mapInstance: MapInstance;
  geoJsonData: GeoJSON.FeatureCollection;
  selectedDistrict: string | null;
  onDistrictSelect: (districtId: string) => void;
  onSitesFiltered: (sites: WindFarmSite[]) => void;
}
```

**Key Methods**:
- `loadGeoJsonData()`: Load processed GeoJSON boundary data
- `renderBoundaries()`: Add GeoJSON layer to map
- `handleDistrictClick()`: Process district selection and filter sites
- `filterTopSites()`: Return top 3 sites within selected district

#### 2. DistrictSelectionControls

**Purpose**: UI controls for district selection and filtering

**Props Interface**:
```typescript
interface DistrictSelectionProps {
  availableDistricts: DistrictInfo[];
  selectedDistricts: string[];
  onSelectionChange: (districts: string[]) => void;
  selectionMode: 'single' | 'multiple';
}
```

**Features**:
- Dropdown/checkbox interface for district selection
- Search and filter capabilities
- Selection summary display
- Clear all/select all functionality

#### 3. GeoJsonConverterService

**Purpose**: Service for converting CSV to GeoJSON and site filtering

**Interface**:
```typescript
interface GeoJsonConverterService {
  convertCsvToGeoJson(csvPath: string): Promise<GeoJSON.FeatureCollection>;
  filterSitesByDistrict(sites: WindFarmSite[], districtId: string): WindFarmSite[];
  getTopThreeSites(sites: WindFarmSite[]): WindFarmSite[];
  isPointInDistrict(point: [number, number], districtId: string): boolean;
}
```

### Backend Components

#### 1. Boundary Data API

**Endpoints**:
- `GET /api/boundaries/districts`: Retrieve all district boundary data
- `GET /api/boundaries/districts/{id}`: Get specific district information
- `POST /api/boundaries/validate`: Validate boundary data integrity

**Response Format**:
```json
{
  "districts": [
    {
      "id": "S17000011",
      "name": "Highlands and Islands",
      "coordinates": {
        "bng": {"e": 244281, "n": 863126},
        "wgs84": {"lng": -4.60963, "lat": 57.63108}
      },
      "area": 40126955263.4891,
      "perimeter": 8790966.42678494,
      "polygon": [[lng, lat], ...]
    }
  ]
}
```

#### 2. Site Selection Filter Service

**Purpose**: Filter wind farm sites based on district boundaries

**Interface**:
```python
class SiteSelectionFilterService:
    def filter_sites_by_districts(self, sites: List[Site], district_ids: List[str]) -> List[Site]
    def check_point_in_district(self, point: Coordinate, district_id: str) -> bool
    def get_district_constraints(self, district_id: str) -> DistrictConstraints
```

## Data Models

### DistrictBoundary

```typescript
interface DistrictBoundary {
  id: string;                    // SPR22CD from CSV
  name: string;                  // SPR22NM from CSV
  coordinates: {
    bng: { e: number; n: number };    // British National Grid
    wgs84: { lng: number; lat: number }; // WGS84 coordinates
  };
  area: number;                  // Shape__Area from CSV
  perimeter: number;             // Shape__Length from CSV
  polygon: [number, number][];   // Processed polygon coordinates
  globalId: string;              // GlobalID from CSV
}
```

### BoundaryStyle

```typescript
interface BoundaryStyle {
  strokeColor: string;
  strokeWidth: number;
  fillColor: string;
  fillOpacity: number;
  selectedStrokeColor: string;
  selectedFillColor: string;
  selectedFillOpacity: number;
  hoverStrokeColor: string;
  hoverFillOpacity: number;
}
```

### DistrictSelection

```typescript
interface DistrictSelection {
  selectedDistricts: string[];
  selectionMode: 'single' | 'multiple';
  lastSelected: string | null;
  selectionTimestamp: Date;
}
```

## Error Handling

### Data Loading Errors

- **CSV Parse Errors**: Validate CSV structure and provide detailed error messages
- **Coordinate Validation**: Check for invalid or missing coordinate data
- **Memory Management**: Handle large boundary datasets efficiently

### Runtime Errors

- **Map Integration**: Graceful fallback when map instance is unavailable
- **Selection State**: Maintain consistent selection state across components
- **Performance**: Optimize rendering for large polygon datasets

### Error Recovery

```typescript
interface ErrorRecovery {
  retryDataLoad(): Promise<void>;
  fallbackToDefaultBoundaries(): void;
  reportDataQualityIssues(issues: ValidationIssue[]): void;
}
```

## Testing Strategy

### Unit Tests

1. **CSV Data Parser**
   - Test parsing of valid CSV data
   - Handle malformed CSV files
   - Validate coordinate transformations

2. **Boundary Rendering**
   - Test polygon creation from coordinate data
   - Verify map layer integration
   - Check visual styling application

3. **District Selection Logic**
   - Test single and multiple selection modes
   - Verify selection state management
   - Check event handling

### Integration Tests

1. **Map Integration**
   - Test boundary layer addition/removal
   - Verify interaction with existing map layers
   - Check zoom level behavior

2. **Site Selection Integration**
   - Test filtering of sites by district boundaries
   - Verify point-in-polygon calculations
   - Check performance with large datasets

3. **API Integration**
   - Test boundary data retrieval
   - Verify error handling for API failures
   - Check data caching mechanisms

### Performance Tests

1. **Rendering Performance**
   - Measure polygon rendering time
   - Test with all 8 Scottish districts
   - Verify smooth interaction response

2. **Memory Usage**
   - Monitor memory consumption with boundary data
   - Test garbage collection of unused polygons
   - Check for memory leaks in selection handling

### Visual Tests

1. **Boundary Accuracy**
   - Verify boundaries match expected geographic regions
   - Check coordinate system transformations
   - Validate polygon closure and topology

2. **User Interface**
   - Test selection controls functionality
   - Verify visual feedback for interactions
   - Check responsive design across devices

## Implementation Considerations

### Coordinate System Handling

The CSV data contains both British National Grid (BNG) and WGS84 coordinates. The system should:
- Use WGS84 (LONG, LAT) for web map display
- Preserve BNG coordinates for accurate area calculations
- Implement coordinate transformation utilities for compatibility

### Performance Optimization

- **Polygon Simplification**: Reduce polygon complexity for better rendering performance
- **Level-of-Detail**: Show simplified boundaries at lower zoom levels
- **Caching**: Cache processed boundary data to avoid repeated CSV parsing
- **Lazy Loading**: Load boundary data only when needed

### Accessibility

- **Keyboard Navigation**: Support keyboard-based district selection
- **Screen Reader Support**: Provide appropriate ARIA labels for boundary elements
- **High Contrast**: Ensure boundary colors meet accessibility standards
- **Focus Management**: Maintain logical focus order in selection controls

### Browser Compatibility

- **Modern Browsers**: Target Chrome, Firefox, Safari, Edge
- **Mobile Support**: Ensure touch interactions work on mobile devices
- **Fallback Handling**: Provide graceful degradation for older browsers