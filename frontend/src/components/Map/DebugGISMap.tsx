import React, { useEffect, useState } from 'react';

interface DebugGISMapProps {
  className?: string;
}

export const DebugGISMap: React.FC<DebugGISMapProps> = ({ className = '' }) => {
  const [status, setStatus] = useState<string>('Initializing...');
  const [layers, setLayers] = useState<any[]>([]);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const testAPI = async () => {
      try {
        setStatus('Getting authentication token...');
        const token = localStorage.getItem('token');
        
        if (!token) {
          setError('No authentication token found');
          return;
        }

        setStatus('Fetching layers from API...');
        const response = await fetch('http://localhost:5000/api/offline-gis/layers', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          setError(`API request failed: ${response.status}`);
          return;
        }

        const data = await response.json();
        
        if (data.success) {
          setLayers(data.layers);
          setStatus(`Successfully loaded ${data.count} layers`);
        } else {
          setError(`API error: ${data.error}`);
        }

      } catch (err) {
        setError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    };

    testAPI();
  }, []);

  return (
    <div className={`${className} bg-gray-100 p-4`}>
      <div className="bg-white rounded-lg p-4 shadow">
        <h2 className="text-lg font-bold mb-4">GIS Map Debug Info</h2>
        
        <div className="mb-4">
          <strong>Status:</strong> {status}
        </div>

        {error && (
          <div className="mb-4 p-2 bg-red-100 border border-red-300 rounded text-red-700">
            <strong>Error:</strong> {error}
          </div>
        )}

        {layers.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Available Layers ({layers.length}):</h3>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {layers.map((layer, index) => (
                <div key={layer.id} className="text-sm p-2 bg-gray-50 rounded">
                  <div className="font-medium">{layer.name}</div>
                  <div className="text-gray-600">
                    Category: {layer.category} | Type: {layer.type}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 text-xs text-gray-500">
          This debug component shows if the API is working. If you see layers above, 
          the issue is in the map rendering, not the data loading.
        </div>
      </div>
    </div>
  );
};