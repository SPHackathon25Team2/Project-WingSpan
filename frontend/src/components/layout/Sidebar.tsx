import React from 'react';
import { LOGOS, ICONS } from '../../constants/assets';

interface SidebarProps {
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ className = '' }) => {
  return (
    <div className={`absolute left-4 top-4 bottom-4 w-16 bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/20 flex flex-col items-center py-6 ${className}`}>
      {/* Scottish Power Logo */}
      <div className="w-12 h-12 flex items-center justify-center mb-8 relative">
        {/* TODO: Replace with actual Scottish Power logo */}
        <div className="relative w-10 h-10">
          {/* Green Leaf */}
          <div className="absolute left-0 top-0 w-4 h-8 bg-green-500 rounded-full transform -rotate-12 origin-bottom"></div>
          {/* Blue Leaf */}
          <div className="absolute left-2 top-0 w-4 h-8 bg-blue-500 rounded-full transform rotate-0 origin-bottom"></div>
          {/* Orange Leaf */}
          <div className="absolute left-4 top-0 w-4 h-8 bg-orange-500 rounded-full transform rotate-12 origin-bottom"></div>
          {/* Stem */}
          <div className="absolute left-4 bottom-0 w-1 h-3 bg-green-600"></div>
        </div>
      </div>
      
      {/* Navigation Icons - Wind Farm Specific */}
      <div className="flex flex-col space-y-4">
        {/* Wind Turbines */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-blue-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-blue-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2L8 8h8l-4-6zm0 20l4-6H8l4 6zm-8-8l6-4v8l-6-4zm16 0l-6-4v8l6-4z"/>
          </svg>
        </button>
        
        {/* Analytics Dashboard */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-green-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-green-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
          </svg>
        </button>
        
        {/* Site Planning */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-purple-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-purple-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </button>
        
        {/* Environmental Impact */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-emerald-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-emerald-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66C7.71 17.33 10.5 13.93 17 12c3.79-.98 7-3.85 7-9h-2c0 3.94-2.52 6.1-5 7z"/>
            <path d="M3.82 21.34C5.9 16.17 8 10 17 8c2.48-.9 5-3.06 5-7h2c0 5.15-3.21 8.02-7 9-6.5 1.93-9.29 5.33-11.29 10l-1.89-.66z"/>
          </svg>
        </button>
        
        {/* Reports */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-indigo-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-indigo-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
        </button>
      </div>
      
      {/* Bottom Icons */}
      <div className="flex-1 flex flex-col justify-end space-y-4">
        {/* Settings */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:text-gray-700 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 15.5A3.5 3.5 0 0 1 8.5 12A3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5 3.5 3.5 0 0 1-3.5 3.5m7.43-2.53c.04-.32.07-.64.07-.97 0-.33-.03-.66-.07-1l2.11-1.63c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.31-.61-.22l-2.49 1c-.52-.39-1.06-.73-1.69-.98l-.37-2.65A.506.506 0 0 0 14 2h-4c-.25 0-.46.18-.5.42l-.37 2.65c-.63.25-1.17.59-1.69.98l-2.49-1c-.22-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64L4.57 11c-.04.34-.07.67-.07 1 0 .33.03.65.07.97l-2.11 1.66c-.19.15-.25.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1.01c.52.4 1.06.74 1.69.99l.37 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.37-2.65c.63-.26 1.17-.59 1.69-.99l2.49 1.01c.22.08.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.66Z"/>
          </svg>
        </button>
        
        {/* Help/Support */}
        <button className="w-12 h-12 bg-gray-50 hover:bg-blue-50 rounded-xl flex items-center justify-center text-gray-600 hover:text-blue-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md group">
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
          </svg>
        </button>
      </div>
    </div>
  );
};