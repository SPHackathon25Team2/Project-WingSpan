# Design Document

## Overview

The GIS Map Interactivity feature enhances the existing map components by adding click and hover interactions for geographic features. The system will provide contextual information about points, polygons, and other spatial elements through popups, tooltips, and information panels. This design builds upon the existing MapLibre GL and OpenLayers implementations in the frontend.

## Architecture

### Frontend Architecture

The interactivity system follows a layered approach:

1. **Map Layer**: Existing MapLibre GL and OpenLayers map components
2. **Interaction Layer**: Event handlers for click, hover, and touch interactions
3. **Information Display Layer**: UI components for showing feature information
4. **State Management Layer**: React state and context for managing selected features

### Component Structure

```
frontend/src/components/Map/
├── MapLibreGISMap.tsx (existing - to be enhanced)
├── OfflineGISMap.tsx (existing - to be enhanced)
├── MapInteractions/
│   ├── FeaturePopup.tsx (new)
│   ├── FeatureTooltip.tsx (new)
│   └── InteractionHandler.tsx (new)
└── shared/
    └── FeatureInfoPanel.tsx (new)
```

## Components and Interfaces

### 1. Enhanced Map Components

Both `MapLibreGISMap` and `OfflineGISMap` will be enhanced with:
- Click event handlers for feature selection
- Hover event handlers for tooltips
- State management for selected/hovered features
- Popup positioning logic

### 2. FeaturePopup Component

**Purpose**: Display detailed information when a feature is clicked

**Props Interface**:
```typescript
interface FeaturePopupProps {
  feature: SelectedFeature | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
  mapBounds?: DOMRect;
}
```

**Features**:
- Responsive positioning to avoid screen edges
- Close button and click-outside-to-close
- Scrollable content for large property lists
- Loading states for async data fetching

### 3. FeatureTooltip Component

**Purpose**: Show brief information on hover

**Props Interface**:
```typescript
interface FeatureTooltipProps {
  feature: HoveredFeature | null;
  position: { x: number; y: number } | null;
  delay?: number;
}
```

**Features**:
- Lightweight display with essential information
- Hover delay to prevent flickering
- Auto-positioning to stay within viewport

### 4. InteractionHandler Hook

**Purpose**: Centralized interaction logic for both map libraries

```typescript
interface UseMapInteractionsProps {
  mapInstance: maplibregl.Map | OLMap | null;
  mapType: 'maplibre' | 'openlayers';
  onFeatureClick: (feature: SelectedFeature, position: { x: number; y: number }) => void;
  onFeatureHover: (feature: HoveredFeature | null, position: { x: number; y: number } | null) => void;
}
```

## Data Models

### Feature Information Structure

```typescript
interface FeatureInfo {
  id: string;
  layerId: string;
  layerName: string;
  category: string;
  geometryType: 'Point' | 'Polygon' | 'LineString' | 'MultiPoint' | 'MultiPolygon' | 'MultiLineString';
  properties: Record<string, any>;
  coordinates?: [number, number]; // For points
  bounds?: [[number, number], [number, number]]; // For polygons
}

interface SelectedFeature extends FeatureInfo {
  type: 'feature' | 'cluster';
  clusterSize?: number;
  clusterFeatures?: FeatureInfo[];
}

interface HoveredFeature {
  layerName: string;
  category: string;
  geometryType: string;
  featureCount?: number; // For clusters
}
```

### Enhanced GIS Layer Interface

Extend existing `GISLayer` interface:

```typescript
interface GISLayerWithInteraction extends GISLayer {
  interactive: boolean;
  popupTemplate?: string; // HTML template for custom popups
  tooltipFields: string[]; // Fields to show in tooltip
  clickable: boolean;
  hoverable: boolean;
}
```

## Error Handling

### Client-Side Error Handling

1. **Feature Loading Errors**:
   - Graceful degradation when feature data is unavailable
   - Error boundaries around popup components
   - Fallback to basic feature information

2. **Interaction Errors**:
   - Handle malformed feature properties
   - Prevent crashes from missing geometry data
   - Timeout handling for slow feature queries

3. **UI Error States**:
   - Loading indicators for slow operations
   - Error messages in popups when data fails to load
   - Retry mechanisms for failed requests

### Performance Considerations

1. **Event Throttling**:
   - Debounce hover events to prevent excessive API calls
   - Throttle mouse move events for performance

2. **Memory Management**:
   - Cleanup event listeners on component unmount
   - Limit number of cached feature details
   - Efficient popup positioning calculations

3. **Large Dataset Handling**:
   - Pagination for cluster feature lists
   - Lazy loading of detailed feature properties
   - Simplified tooltips for high-density areas

## Testing Strategy

### Unit Tests

1. **Component Tests**:
   - FeaturePopup rendering with different feature types
   - FeatureTooltip positioning logic
   - InteractionHandler event processing

2. **Hook Tests**:
   - useMapInteractions with mock map instances
   - Event handler registration and cleanup
   - State management for selected/hovered features

3. **Utility Tests**:
   - Feature property formatting
   - Coordinate transformation utilities
   - Popup positioning algorithms

### Integration Tests

1. **Map Integration**:
   - Click interactions with both MapLibre and OpenLayers
   - Feature selection across different layer types
   - Popup positioning with various map sizes

2. **User Workflow Tests**:
   - Click-to-select feature workflow
   - Hover-to-preview feature workflow
   - Multi-feature interaction scenarios

### Performance Tests

1. **Load Testing**:
   - Interaction performance with large datasets
   - Memory usage during extended interaction sessions
   - Event handler performance under rapid interactions

2. **Responsiveness Tests**:
   - Touch interaction on mobile devices
   - Popup positioning on different screen sizes
   - Accessibility with keyboard navigation

## Implementation Phases

### Phase 1: Core Interaction Framework
- Enhance existing map components with click/hover handlers
- Implement basic FeaturePopup and FeatureTooltip components
- Add state management for selected features

### Phase 2: Advanced Features
- Implement cluster interaction handling
- Add custom popup templates
- Enhance accessibility features

### Phase 3: Performance Optimization
- Add event throttling and debouncing
- Implement lazy loading for feature details
- Optimize popup positioning algorithms

### Phase 4: Polish and Testing
- Comprehensive testing suite
- Error handling improvements
- Documentation and examples

## Technical Considerations

### MapLibre GL Specific Implementation

- Use `map.queryRenderedFeatures()` for feature detection
- Handle clustered features with `features` property
- Implement popup positioning with `map.project()` and `map.unproject()`

### OpenLayers Specific Implementation

- Use `map.forEachFeatureAtPixel()` for feature detection
- Handle clustered features through cluster source
- Implement popup positioning with `map.getPixelFromCoordinate()`

### Cross-Library Compatibility

- Abstract interaction logic through common interfaces
- Unified feature data structure across both libraries
- Consistent popup behavior regardless of map library

### Accessibility

- Keyboard navigation support for feature selection
- Screen reader compatibility for popup content
- High contrast mode support for visual elements
- Touch target sizing for mobile devices

This design provides a comprehensive foundation for implementing interactive GIS map functionality while maintaining compatibility with the existing codebase and supporting both mapping libraries currently in use.