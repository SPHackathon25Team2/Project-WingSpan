import React, { useEffect, useState } from 'react';

interface TestGISMapProps {
  className?: string;
}

export const TestGISMap: React.FC<TestGISMapProps> = ({ className = '' }) => {
  const [status, setStatus] = useState<string>('Starting test...');
  const [layers, setLayers] = useState<any[]>([]);
  const [geoJsonData, setGeoJsonData] = useState<any>(null);

  useEffect(() => {
    const testFullFlow = async () => {
      try {
        setStatus('Step 1: Checking authentication...');
        const token = localStorage.getItem('token');
        
        if (!token) {
          setStatus('❌ No token found - Please log in first');
          
          // Try to get a fresh token by logging in
          setStatus('Step 1b: Attempting automatic login...');
          const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              email: 'dummy@gmail.com',
              password: '1234'
            })
          });
          
          if (loginResponse.ok) {
            const loginData = await loginResponse.json();
            if (loginData.token) {
              localStorage.setItem('token', loginData.token);
              setStatus('✅ Auto-login successful, retrying...');
              // Restart the test with the new token
              setTimeout(() => testFullFlow(), 1000);
              return;
            }
          }
          
          setStatus('❌ Auto-login failed - Please log in manually');
          return;
        }

        setStatus('Step 2: Fetching layers...');
        const layersResponse = await fetch('http://localhost:5000/api/offline-gis/layers', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!layersResponse.ok) {
          setStatus(`❌ Layers API failed: ${layersResponse.status}`);
          return;
        }

        const layersData = await layersResponse.json();
        
        if (!layersData.success) {
          setStatus(`❌ Layers API error: ${layersData.error}`);
          return;
        }

        setLayers(layersData.layers);
        setStatus(`Step 3: Found ${layersData.count} layers`);

        // Test loading one layer's GeoJSON
        if (layersData.layers.length > 0) {
          const firstLayer = layersData.layers.find((l: any) => l.type === 'vector');
          if (firstLayer) {
            setStatus(`Step 4: Loading GeoJSON for ${firstLayer.name}...`);
            
            const geoJsonResponse = await fetch(`http://localhost:5000/api/offline-gis/layer/${firstLayer.id}/geojson`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });

            if (geoJsonResponse.ok) {
              const geoJsonData = await geoJsonResponse.json();
              if (geoJsonData.success) {
                setGeoJsonData(geoJsonData.geojson);
                setStatus(`✅ SUCCESS: Loaded ${geoJsonData.features_count} features from ${firstLayer.name}`);
              } else {
                setStatus(`❌ GeoJSON error: ${geoJsonData.error}`);
              }
            } else {
              setStatus(`❌ GeoJSON API failed: ${geoJsonResponse.status}`);
            }
          }
        }

      } catch (err) {
        setStatus(`❌ Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    };

    testFullFlow();
  }, []);

  return (
    <div className={`${className} bg-white p-4 border rounded-lg shadow`}>
      <h2 className="text-lg font-bold mb-4">GIS Data Flow Test</h2>
      
      <div className="mb-4 p-3 bg-gray-50 rounded">
        <strong>Status:</strong> {status}
      </div>

      {layers.length > 0 && (
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Available Layers ({layers.length}):</h3>
          <div className="space-y-1 max-h-32 overflow-y-auto text-sm">
            {layers.map((layer, index) => (
              <div key={layer.id} className="p-2 bg-gray-50 rounded flex justify-between">
                <span>{layer.name}</span>
                <span className="text-gray-500">{layer.type} | {layer.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {geoJsonData && (
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Sample GeoJSON Data:</h3>
          <div className="bg-gray-100 p-2 rounded text-xs overflow-auto max-h-32">
            <div><strong>Type:</strong> {geoJsonData.type}</div>
            <div><strong>Features:</strong> {geoJsonData.features?.length || 0}</div>
            {geoJsonData.features && geoJsonData.features[0] && (
              <div>
                <div><strong>First Feature Geometry:</strong> {geoJsonData.features[0].geometry?.type}</div>
                <div><strong>First Feature Properties:</strong> {Object.keys(geoJsonData.features[0].properties || {}).length} fields</div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="text-xs text-gray-500 mt-4">
        This test shows if the complete data flow is working from API to GeoJSON.
        If you see "SUCCESS" above, the issue is in the map rendering, not the data.
      </div>
    </div>
  );
};