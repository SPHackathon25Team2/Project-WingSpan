import React, { useEffect, useState, useCallback } from 'react';
import { Map as OLMap } from 'ol';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { GeoJSON } from 'ol/format';
import { Style, Stroke, Fill } from 'ol/style';

interface BoundaryVisualizationProps {
  mapInstance: OLMap | null;
  onDistrictSelect?: (districtId: string, districtName: string) => void;
  selectedDistrict?: string | null;
  onBoundariesLoaded?: () => void;
}

interface DistrictBoundary {
  id: string;
  name: string;
  area: number;
  center: {
    lng: number;
    lat: number;
  };
}

export const BoundaryVisualization: React.FC<BoundaryVisualizationProps> = ({
  mapInstance,
  onDistrictSelect,
  selectedDistrict,
  onBoundariesLoaded
}) => {
  const [boundaryLayer, setBoundaryLayer] = useState<VectorLayer<VectorSource> | null>(null);
  const [districts, setDistricts] = useState<DistrictBoundary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Load boundary data from API
  const loadBoundaryData = useCallback(async () => {
    if (!mapInstance) return;

    setLoading(true);
    setError('');

    try {
      console.log('🔄 Loading Scottish district boundaries...');

      // Get authentication token
      const token = localStorage.getItem('wingspan_token');
      const headers: HeadersInit = token ? { 'Authorization': `Bearer ${token}` } : {};

      // Fetch GeoJSON boundary data
      const response = await fetch('http://localhost:5000/api/boundaries/geojson', { headers });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch boundaries: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to load boundary data');
      }

      const geojsonData = result.data;
      console.log(`✅ Loaded ${result.districts_count} district boundaries`);

      // Create vector source from GeoJSON
      const vectorSource = new VectorSource({
        features: new GeoJSON().readFeatures(geojsonData, {
          featureProjection: 'EPSG:3857'
        })
      });

      // Create boundary layer with styling
      const layer = new VectorLayer({
        source: vectorSource,
        style: (feature) => {
          const districtId = feature.get('id');
          const isSelected = districtId === selectedDistrict;
          
          return new Style({
            stroke: new Stroke({
              color: isSelected ? '#10b981' : '#6b7280',
              width: isSelected ? 3 : 2
            }),
            fill: new Fill({
              color: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(107, 114, 128, 0.05)'
            })
          });
        }
      });

      // Mark as boundary layer
      layer.set('isBoundaryLayer', true);
      layer.set('layerName', 'Scottish Districts');

      // Remove existing boundary layer
      if (boundaryLayer) {
        mapInstance.removeLayer(boundaryLayer);
      }

      // Add new layer to map
      mapInstance.addLayer(layer);
      setBoundaryLayer(layer);

      // Extract district info for state
      const districtList: DistrictBoundary[] = geojsonData.features.map((feature: any) => ({
        id: feature.properties.id,
        name: feature.properties.name,
        area: feature.properties.area,
        center: {
          lng: feature.properties.center_lng,
          lat: feature.properties.center_lat
        }
      }));

      setDistricts(districtList);

      // Notify parent that boundaries are loaded
      if (onBoundariesLoaded) {
        onBoundariesLoaded();
      }

      // Add click interaction for district selection
      const handleMapClick = (evt: any) => {
        const pixel = mapInstance.getEventPixel(evt.originalEvent);
        const feature = mapInstance.forEachFeatureAtPixel(pixel, (feature, layer) => {
          if (layer && layer.get('isBoundaryLayer')) {
            return feature;
          }
          return null;
        });

        if (feature && onDistrictSelect) {
          const districtId = feature.get('id');
          const districtName = feature.get('name');
          console.log(`🎯 District selected: ${districtName} (${districtId})`);
          onDistrictSelect(districtId, districtName);
        }
      };

      // Add hover effect
      const handleMapHover = (evt: any) => {
        const pixel = mapInstance.getEventPixel(evt.originalEvent);
        const feature = mapInstance.forEachFeatureAtPixel(pixel, (feature, layer) => {
          if (layer && layer.get('isBoundaryLayer')) {
            return feature;
          }
          return null;
        });

        // Change cursor style
        mapInstance.getTargetElement().style.cursor = feature ? 'pointer' : '';
      };

      // Remove existing listeners
      mapInstance.un('singleclick', handleMapClick);
      mapInstance.un('pointermove', handleMapHover);

      // Add new listeners
      mapInstance.on('singleclick', handleMapClick);
      mapInstance.on('pointermove', handleMapHover);

    } catch (err) {
      console.error('❌ Error loading boundaries:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [mapInstance, onDistrictSelect, selectedDistrict, boundaryLayer]);

  // Load boundaries when map instance is available
  useEffect(() => {
    if (mapInstance) {
      loadBoundaryData();
    }

    // Cleanup function
    return () => {
      if (mapInstance && boundaryLayer) {
        mapInstance.removeLayer(boundaryLayer);
      }
    };
  }, [mapInstance, loadBoundaryData]);

  // Update layer styling when selected district changes
  useEffect(() => {
    if (boundaryLayer) {
      // Force layer to re-render with new styles
      boundaryLayer.getSource()?.changed();
    }
  }, [selectedDistrict, boundaryLayer]);

  // Return status component - REMOVED - Not needed, causes white space issues
  return null;
};