import React, { createContext, useContext, useState, ReactNode } from 'react';

interface GISLayer {
  id: string;
  name: string;
  category: string;
  visible: boolean;
  type: 'vector' | 'raster';
  source: string;
  style?: any;
  metadata?: {
    description?: string;
    tags?: string[];
    uploaded_at?: string;
  };
}

interface MapContextType {
  gisLayers: GISLayer[];
  addGISLayer: (layer: GISLayer) => void;
  removeGISLayer: (layerId: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  clearAllLayers: () => void;
  plotUploadedFiles: (files: any[]) => Promise<void>;
  saveMapSession: (layers: GISLayer[]) => Promise<void>;
  loadMapSession: () => Promise<void>;
}

const MapContext = createContext<MapContextType | undefined>(undefined);

export const useMap = () => {
  const context = useContext(MapContext);
  if (context === undefined) {
    throw new Error('useMap must be used within a MapProvider');
  }
  return context;
};

interface MapProviderProps {
  children: ReactNode;
}

export const MapProvider: React.FC<MapProviderProps> = ({ children }) => {
  const [gisLayers, setGisLayers] = useState<GISLayer[]>([]);

  const addGISLayer = (layer: GISLayer) => {
    setGisLayers(prev => [...prev, layer]);
  };

  const removeGISLayer = (layerId: string) => {
    setGisLayers(prev => prev.filter(layer => layer.id !== layerId));
  };

  const toggleLayerVisibility = (layerId: string) => {
    setGisLayers(prev => 
      prev.map(layer => 
        layer.id === layerId 
          ? { ...layer, visible: !layer.visible }
          : layer
      )
    );
  };

  const clearAllLayers = () => {
    setGisLayers([]);
  };

  const plotUploadedFiles = async (files: any[]) => {
    try {
      console.log('🗺️ MapContext: Starting to plot files:', files);
      
      // Filter files to only include supported formats
      const supportedFiles = files.filter(file => {
        const fileType = file.file_type.toLowerCase();
        const isSupported = ['.shp', '.geojson', '.json', '.tif', '.tiff'].includes(fileType);
        if (!isSupported) {
          console.warn('⚠️ Skipping unsupported file type:', file.original_filename, fileType);
        }
        return isSupported;
      });
      
      console.log(`📊 Filtered ${supportedFiles.length} supported files from ${files.length} total`);
      
      // Convert uploaded files to GIS layers
      const newLayers: GISLayer[] = supportedFiles.map(file => {
        const layerType = getLayerType(file.file_type);
        const source = layerType === 'raster' 
          ? `http://localhost:5000/api/gis/raster/${file.file_id}`
          : `http://localhost:5000/api/gis/vector/${file.file_id}`;
          
        return {
          id: file.file_id,
          name: file.original_filename,
          category: file.category,
          visible: true,
          type: layerType,
          source: source,
          metadata: {
            description: file.description,
            tags: file.tags,
            uploaded_at: file.uploaded_at
          }
        };
      });

      console.log('📊 MapContext: New layers created:', newLayers);

      // Add all new layers
      setGisLayers(prev => {
        const updated = [...prev, ...newLayers];
        console.log('📊 MapContext: Updated layers state:', updated);
        console.log('📊 MapContext: Total layers now:', updated.length);
        return updated;
      });
      
      // Save session after plotting
      await saveMapSession([...gisLayers, ...newLayers]);
      
    } catch (error) {
      console.error('❌ MapContext: Error plotting files:', error);
    }
  };

  const saveMapSession = async (layers: GISLayer[]) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping session save');
        return;
      }

      console.log('Saving session with layers:', layers);

      const sessionData = {
        layers: layers,
        timestamp: new Date().toISOString()
      };

      const response = await fetch('http://localhost:5000/api/gis/save-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sessionData)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Session saved successfully:', result);
      } else {
        console.error('Failed to save session:', response.status);
      }
    } catch (error) {
      console.error('Error saving session:', error);
    }
  };

  const loadMapSession = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping session load');
        return;
      }

      console.log('Loading saved session...');

      const response = await fetch('http://localhost:5000/api/gis/load-session', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Session data received:', data);
        
        if (data.session && data.session.layers) {
          console.log('Restoring layers from session:', data.session.layers);
          setGisLayers(data.session.layers);
        } else {
          console.log('No saved session found');
        }
      } else {
        console.error('Failed to load session:', response.status);
      }
    } catch (error) {
      console.error('Error loading session:', error);
    }
  };

  const getLayerType = (fileType: string): 'vector' | 'raster' => {
    const rasterTypes = ['.tif', '.tiff', '.png', '.jpg', '.jpeg'];
    return rasterTypes.includes(fileType.toLowerCase()) ? 'raster' : 'vector';
  };

  const value: MapContextType = {
    gisLayers,
    addGISLayer,
    removeGISLayer,
    toggleLayerVisibility,
    clearAllLayers,
    plotUploadedFiles,
    saveMapSession,
    loadMapSession
  };

  return (
    <MapContext.Provider value={value}>
      {children}
    </MapContext.Provider>
  );
};