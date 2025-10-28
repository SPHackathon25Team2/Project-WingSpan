import { useCallback, useEffect, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Map as OLMap } from 'ol';
import { SelectedFeature, HoveredFeature, PopupPosition, MapInteractionHandlers } from '../../../types/mapInteraction';

interface UseMapInteractionsProps {
  mapInstance: maplibregl.Map | OLMap | null;
  mapType: 'maplibre' | 'openlayers';
  onFeatureClick: (feature: SelectedFeature, position: PopupPosition) => void;
  onFeatureHover: (feature: HoveredFeature | null, position: PopupPosition | null) => void;
}

export const useMapInteractions = ({
  mapInstance,
  mapType,
  onFeatureClick,
  onFeatureHover
}: UseMapInteractionsProps) => {
  const [isInitialized, setIsInitialized] = useState(false);

  // MapLibre GL specific interactions
  const setupMapLibreInteractions = useCallback((map: maplibregl.Map) => {
    // Click handler
    const handleClick = (e: maplibregl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point);
      const gisFeature = features.find(f => f.source && (f.source.toString().startsWith('gis-source-') || f.source.toString() === 'hq-marker'));
      
      if (gisFeature) {
        const isHQMarker = gisFeature.source.toString() === 'hq-marker';
        const layerId = isHQMarker ? 'hq-marker' : gisFeature.source.toString().replace('gis-source-', '');
        const metadata = gisFeature.layer?.metadata as any;
        const layerName = metadata?.gisLayerName || 'Unknown Layer';
        const category = metadata?.gisLayerCategory || 'general';
        
        // Handle HQ marker specially
        if (isHQMarker) {
          const selectedFeature: SelectedFeature = {
            id: 'hq-marker',
            layerId: 'hq-marker',
            layerName,
            category,
            geometryType: 'Point',
            properties: gisFeature.properties || {},
            type: 'feature',
            coordinates: (gisFeature.geometry as any)?.coordinates as [number, number]
          };
          
          onFeatureClick(selectedFeature, { x: e.point.x, y: e.point.y });
          return;
        }
        
        // Handle clustered features
        const clusterFeatures = gisFeature.properties?.features;
        if (clusterFeatures && clusterFeatures.length > 1) {
          const selectedFeature: SelectedFeature = {
            id: `cluster-${layerId}`,
            layerId,
            layerName,
            category,
            geometryType: 'Point',
            properties: gisFeature.properties || {},
            type: 'cluster',
            clusterSize: clusterFeatures.length,
            clusterFeatures: clusterFeatures.slice(0, 5).map((f: any, index: number) => ({
              id: `${layerId}-${index}`,
              layerId,
              layerName,
              category,
              geometryType: f.geometry?.type || 'Point',
              properties: f.properties || {}
            }))
          };
          
          onFeatureClick(selectedFeature, { x: e.point.x, y: e.point.y });
        } else {
          // Single feature
          const actualFeature = clusterFeatures ? clusterFeatures[0] : gisFeature;
          const geometry = actualFeature.geometry || gisFeature.geometry;
          
          const selectedFeature: SelectedFeature = {
            id: actualFeature.properties?.id || `${layerId}-feature`,
            layerId,
            layerName,
            category,
            geometryType: geometry?.type || 'Point',
            properties: actualFeature.properties || gisFeature.properties || {},
            type: 'feature',
            coordinates: geometry?.type === 'Point' ? geometry.coordinates as [number, number] : undefined
          };
          
          onFeatureClick(selectedFeature, { x: e.point.x, y: e.point.y });
        }
      }
    };

    // Hover handler
    const handleMouseMove = (e: maplibregl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point);
      const gisFeature = features.find(f => f.source && (f.source.toString().startsWith('gis-source-') || f.source.toString() === 'hq-marker'));
      
      if (gisFeature) {
        const isHQMarker = gisFeature.source.toString() === 'hq-marker';
        const layerId = isHQMarker ? 'hq-marker' : gisFeature.source.toString().replace('gis-source-', '');
        const metadata = gisFeature.layer?.metadata as any;
        const layerName = metadata?.gisLayerName || 'Unknown Layer';
        const category = metadata?.gisLayerCategory || 'general';
        
        const clusterFeatures = gisFeature.properties?.features;
        const hoveredFeature: HoveredFeature = {
          layerName,
          category,
          geometryType: gisFeature.geometry?.type || 'Point',
          featureCount: clusterFeatures ? clusterFeatures.length : 1,
          coordinate: e.lngLat.toArray() as [number, number]
        };
        
        onFeatureHover(hoveredFeature, { x: e.point.x, y: e.point.y });
        map.getCanvas().style.cursor = 'pointer';
      } else {
        onFeatureHover(null, null);
        map.getCanvas().style.cursor = '';
      }
    };

    // Add event listeners
    map.on('click', handleClick);
    map.on('mousemove', handleMouseMove);

    // Cleanup function
    return () => {
      map.off('click', handleClick);
      map.off('mousemove', handleMouseMove);
      map.getCanvas().style.cursor = '';
    };
  }, [onFeatureClick, onFeatureHover]);

  // OpenLayers specific interactions
  const setupOpenLayersInteractions = useCallback((map: OLMap) => {
    // Click handler
    const handleClick = (evt: any) => {
      const feature = map.forEachFeatureAtPixel(evt.pixel, (feature, layer) => {
        if (layer && layer.get('isGISLayer')) {
          return { feature, layer };
        }
        return null;
      });

      if (feature) {
        const { feature: olFeature, layer } = feature;
        const layerId = layer.get('gisLayerId');
        const layerName = layer.get('gisLayerName') || 'Unknown Layer';
        const category = layer.get('gisLayerCategory') || 'general';
        
        // Handle clustered features
        const clusterFeatures = olFeature.get('features');
        if (clusterFeatures && clusterFeatures.length > 1) {
          const selectedFeature: SelectedFeature = {
            id: `cluster-${layerId}`,
            layerId,
            layerName,
            category,
            geometryType: 'Point',
            properties: olFeature.getProperties(),
            type: 'cluster',
            clusterSize: clusterFeatures.length,
            clusterFeatures: clusterFeatures.slice(0, 5).map((f: any, index: number) => ({
              id: `${layerId}-${index}`,
              layerId,
              layerName,
              category,
              geometryType: f.getGeometry()?.getType() || 'Point',
              properties: f.getProperties()
            }))
          };
          
          onFeatureClick(selectedFeature, { x: evt.pixel[0], y: evt.pixel[1] });
        } else {
          // Single feature
          const actualFeature = clusterFeatures ? clusterFeatures[0] : olFeature;
          const geometry = actualFeature.getGeometry();
          
          const selectedFeature: SelectedFeature = {
            id: actualFeature.get('id') || `${layerId}-feature`,
            layerId,
            layerName,
            category,
            geometryType: geometry?.getType() || 'Point',
            properties: actualFeature.getProperties(),
            type: 'feature',
            coordinates: geometry?.getType() === 'Point' ? 
              geometry.getCoordinates() as [number, number] : undefined
          };
          
          onFeatureClick(selectedFeature, { x: evt.pixel[0], y: evt.pixel[1] });
        }
      }
    };

    // Hover handler
    const handlePointerMove = (evt: any) => {
      const feature = map.forEachFeatureAtPixel(evt.pixel, (feature, layer) => {
        if (layer && layer.get('isGISLayer')) {
          return { feature, layer };
        }
        return null;
      });

      if (feature) {
        const { feature: olFeature, layer } = feature;
        const layerName = layer.get('gisLayerName') || 'Unknown Layer';
        const category = layer.get('gisLayerCategory') || 'general';
        
        const clusterFeatures = olFeature.get('features');
        const hoveredFeature: HoveredFeature = {
          layerName,
          category,
          geometryType: olFeature.getGeometry()?.getType() || 'Point',
          featureCount: clusterFeatures ? clusterFeatures.length : 1,
          coordinate: evt.coordinate as [number, number]
        };
        
        onFeatureHover(hoveredFeature, { x: evt.pixel[0], y: evt.pixel[1] });
        map.getTargetElement().style.cursor = 'pointer';
      } else {
        onFeatureHover(null, null);
        map.getTargetElement().style.cursor = '';
      }
    };

    // Add event listeners
    map.on('singleclick', handleClick);
    map.on('pointermove', handlePointerMove);

    // Cleanup function
    return () => {
      map.un('singleclick', handleClick);
      map.un('pointermove', handlePointerMove);
      map.getTargetElement().style.cursor = '';
    };
  }, [onFeatureClick, onFeatureHover]);

  // Initialize interactions based on map type
  useEffect(() => {
    if (!mapInstance || isInitialized) return;

    let cleanup: (() => void) | undefined;

    if (mapType === 'maplibre' && mapInstance instanceof maplibregl.Map) {
      cleanup = setupMapLibreInteractions(mapInstance);
    } else if (mapType === 'openlayers') {
      cleanup = setupOpenLayersInteractions(mapInstance as OLMap);
    }

    setIsInitialized(true);

    return () => {
      if (cleanup) cleanup();
      setIsInitialized(false);
    };
  }, [mapInstance, mapType, setupMapLibreInteractions, setupOpenLayersInteractions, isInitialized]);

  return { isInitialized };
};