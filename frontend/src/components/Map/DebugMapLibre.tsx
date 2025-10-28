import React, { useEffect, useState } from 'react';

export const DebugMapLibre: React.FC = () => {
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testAPI = async () => {
      try {
        // Test authentication
        console.log('🔐 Testing authentication...');
        const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'dummy@gmail.com', password: '1234' })
        });
        
        const loginData = await loginResponse.json();
        console.log('Login response:', loginData);
        
        if (!loginData.success) {
          setDebugInfo({ error: 'Login failed', loginData });
          return;
        }

        // Store token
        localStorage.setItem('token', loginData.token);
        
        // Test layers API
        console.log('📊 Testing layers API...');
        const layersResponse = await fetch('http://localhost:5000/api/offline-gis/layers', {
          headers: { 'Authorization': `Bearer ${loginData.token}` }
        });
        
        const layersData = await layersResponse.json();
        console.log('Layers response:', layersData);
        
        // Test categories API
        console.log('📂 Testing categories API...');
        const categoriesResponse = await fetch('http://localhost:5000/api/offline-gis/categories', {
          headers: { 'Authorization': `Bearer ${loginData.token}` }
        });
        
        const categoriesData = await categoriesResponse.json();
        console.log('Categories response:', categoriesData);
        
        // Test individual layer data
        if (layersData.layers && layersData.layers.length > 0) {
          const firstLayer = layersData.layers[0];
          console.log(`🗺️ Testing first layer: ${firstLayer.name}`);
          
          const layerResponse = await fetch(`http://localhost:5000/api/offline-gis/layer/${firstLayer.id}/geojson`, {
            headers: { 'Authorization': `Bearer ${loginData.token}` }
          });
          
          const layerData = await layerResponse.json();
          console.log('Layer GeoJSON response:', layerData);
          
          setDebugInfo({
            login: loginData,
            layers: layersData,
            categories: categoriesData,
            firstLayerData: layerData,
            success: true
          });
        } else {
          setDebugInfo({
            login: loginData,
            layers: layersData,
            categories: categoriesData,
            error: 'No layers found'
          });
        }
        
      } catch (error) {
        console.error('Debug error:', error);
        setDebugInfo({ error: error instanceof Error ? error.message : 'Unknown error' });
      } finally {
        setLoading(false);
      }
    };

    testAPI();
  }, []);

  if (loading) {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-500"></div>
          <span className="text-sm">Testing API connections...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-lg max-w-4xl mx-auto">
      <h2 className="text-lg font-bold mb-4">🔍 MapLibre Debug Information</h2>
      
      {debugInfo.error ? (
        <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
          <strong className="text-red-700">Error:</strong>
          <pre className="text-sm text-red-600 mt-1">{JSON.stringify(debugInfo.error, null, 2)}</pre>
        </div>
      ) : null}

      {debugInfo.success && (
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded p-3">
            <strong className="text-green-700">✅ Authentication Success</strong>
            <p className="text-sm text-green-600">Token: {debugInfo.login?.token?.substring(0, 50)}...</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded p-3">
            <strong className="text-blue-700">📊 Layers Found: {debugInfo.layers?.count || 0}</strong>
            {debugInfo.layers?.layers?.slice(0, 3).map((layer: any) => (
              <div key={layer.id} className="text-sm text-blue-600 ml-4">
                • {layer.name} ({layer.category}) - Visible: {layer.visible ? '✅' : '❌'}
              </div>
            ))}
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded p-3">
            <strong className="text-purple-700">📂 Categories: {Object.keys(debugInfo.categories?.categories || {}).length}</strong>
            {Object.entries(debugInfo.categories?.categories || {}).map(([key, cat]: [string, any]) => (
              <div key={key} className="text-sm text-purple-600 ml-4">
                • {cat.name} ({cat.count} layers) {cat.icon}
              </div>
            ))}
          </div>

          {debugInfo.firstLayerData && (
            <div className="bg-orange-50 border border-orange-200 rounded p-3">
              <strong className="text-orange-700">🗺️ First Layer GeoJSON:</strong>
              <div className="text-sm text-orange-600">
                <p>Success: {debugInfo.firstLayerData.success ? '✅' : '❌'}</p>
                <p>Features: {debugInfo.firstLayerData.features_count || 0}</p>
                <p>Has GeoJSON: {debugInfo.firstLayerData.geojson ? '✅' : '❌'}</p>
                {debugInfo.firstLayerData.geojson && (
                  <p>GeoJSON Type: {debugInfo.firstLayerData.geojson.type}</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 bg-gray-50 border border-gray-200 rounded p-3">
        <strong className="text-gray-700">🔧 Raw Debug Data:</strong>
        <pre className="text-xs text-gray-600 mt-2 overflow-auto max-h-40">
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </div>
    </div>
  );
};