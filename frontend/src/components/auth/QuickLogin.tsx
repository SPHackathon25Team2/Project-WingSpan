import React, { useState } from 'react';

interface QuickLoginProps {
  onLoginSuccess?: () => void;
}

export const QuickLogin: React.FC<QuickLoginProps> = ({ onLoginSuccess }) => {
  const [isLogging, setIsLogging] = useState(false);
  const [status, setStatus] = useState('');

  const handleQuickLogin = async () => {
    setIsLogging(true);
    setStatus('Logging in...');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: 'dummy@gmail.com',
          password: '1234'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token) {
          localStorage.setItem('wingspan_token', data.token);
          setStatus('✅ Login successful! Refreshing...');
          
          // Trigger a page refresh to reload with new token
          setTimeout(() => {
            window.location.reload();
          }, 1000);
          
          if (onLoginSuccess) {
            onLoginSuccess();
          }
        } else {
          setStatus('❌ No token received');
        }
      } else {
        setStatus(`❌ Login failed: ${response.status}`);
      }
    } catch (error) {
      setStatus(`❌ Network error: ${error instanceof Error ? error.message : 'Unknown'}`);
    } finally {
      setIsLogging(false);
    }
  };

  return (
    <div className="bg-white border border-red-300 rounded-lg p-4 shadow-lg">
      <div className="text-sm font-semibold text-red-700 mb-2">Authentication Required</div>
      <div className="text-xs text-gray-600 mb-3">
        You need to log in to view GIS data
      </div>
      
      {status && (
        <div className="text-xs mb-3 p-2 bg-gray-50 rounded">
          {status}
        </div>
      )}
      
      <button
        onClick={handleQuickLogin}
        disabled={isLogging}
        className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-3 py-2 rounded text-sm font-medium"
      >
        {isLogging ? 'Logging in...' : 'Quick Login'}
      </button>
      
      <div className="text-xs text-gray-500 mt-2">
        Uses dummy@gmail.com / 1234
      </div>
    </div>
  );
};