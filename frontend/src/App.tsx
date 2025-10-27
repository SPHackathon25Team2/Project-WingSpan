import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  HiOutlineHome,
  HiOutlineCloudArrowUp,
  HiOutlineChartBarSquare,
  HiOutlineCog6Tooth,
  HiOutlineDocumentText,
  HiOutlineBookmark,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBuildingOffice2
} from "react-icons/hi2";
import { OfflineGISMap } from './components/Map/OfflineGISMap';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { MapProvider } from './contexts/MapContext';
import { LoginModal } from './components/auth/LoginModal';
import { UserAvatar } from './components/auth/UserAvatar';
import { CodyAssistant } from './components/ai/CodyAssistant';
import { DataUploadPanel } from './components/upload/DataUploadPanel';



function Dashboard() {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [activePanel, setActivePanel] = useState<string>('overview');
  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(true);
  const [panelLoading, setPanelLoading] = useState<boolean>(false);
  const [overviewStats, setOverviewStats] = useState<any>(null);


  const { logout } = useAuth();

  // Determine current analysis stage based on progress
  const getCurrentStage = () => {
    if (activePanel === 'upload') return 'upload';
    if (activePanel === 'analysis') return 'analysis';
    if (activePanel === 'planning') return 'planning';
    if (activePanel === 'reports') return 'reports';
    return 'overview';
  };

  // Calculate overall progress (this will be dynamic based on actual data later)
  const getOverallProgress = () => {
    const stage = getCurrentStage();
    const progressMap = {
      'overview': 20,
      'upload': 40,
      'analysis': 60,
      'planning': 80,
      'reports': 100
    };
    return progressMap[stage as keyof typeof progressMap] || 20;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Backend connection established

        // Fetch overview stats
        const statsResponse = await axios.get('http://localhost:5000/api/overview/stats');
        setOverviewStats(statsResponse.data);



      } catch (err) {
        setError('Failed to connect to backend. Make sure Flask server is running on port 5000.');
        console.error('API Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="h-screen relative">
      {/* Custom CSS for shimmer animation */}
      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
      `}</style>
      {/* Offline GIS Map - Background Layer */}
      <div className="absolute inset-0 z-0">
        <OfflineGISMap className="w-full h-full" />
      </div>



      {/* Expandable Sidebar - Top Layer */}
      <div className={`absolute left-4 top-4 bottom-4 bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/20 flex transition-all duration-300 ease-in-out z-[1100] ${isPanelOpen ? 'w-96' : 'w-16'
        }`}>
        {/* Icon Navigation Column */}
        <div className="w-16 flex flex-col items-center py-2 flex-shrink-0">
          {/* Scottish Power Logo */}
          <div className="relative group">
            <button className="w-12 h-12 flex items-center justify-center mb-8 hover:scale-105 transition-transform duration-200">
              <img
                src="/assets/logos/SP_Logo.png"
                alt="Scottish Power WingSpan"
                className="w-10 h-10 object-contain"
              />
            </button>

            {/* Custom Tooltip */}
            <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
              <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                WingSpan
                <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
              </div>
            </div>
          </div>

          {/* Navigation Icons */}
          <div className="flex flex-col space-y-6">
            {/* Overview */}
            <div className="relative group">
              <button
                onClick={() => {
                  if (activePanel === 'overview') {
                    setIsPanelOpen(!isPanelOpen);
                  } else {
                    setPanelLoading(true);
                    setActivePanel('overview');
                    setIsPanelOpen(true);
                    setTimeout(() => setPanelLoading(false), 1500);
                  }
                }}
                className={`flex items-center justify-center transition-all duration-200 hover:scale-110 ${activePanel === 'overview' ? 'text-green-600' : 'text-gray-400 hover:text-green-600'
                  }`}
              >
                <HiOutlineHome className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Overview
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>

              {activePanel === 'overview' && isPanelOpen && (
                <div className="absolute -right-4 top-1/2 transform -translate-y-1/2 w-1 h-5 bg-green-500 z-10"></div>
              )}
            </div>

            {/* Data Upload */}
            <div className="relative group">
              <button
                onClick={() => {
                  if (activePanel === 'upload') {
                    setIsPanelOpen(!isPanelOpen);
                  } else {
                    setPanelLoading(true);
                    setActivePanel('upload');
                    setIsPanelOpen(true);
                    setTimeout(() => setPanelLoading(false), 1500);
                  }
                }}
                className={`flex items-center justify-center transition-all duration-200 hover:scale-110 ${activePanel === 'upload' ? 'text-green-600' : 'text-gray-400 hover:text-green-600'
                  }`}
              >
                <HiOutlineCloudArrowUp className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Data Upload
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>

              {activePanel === 'upload' && isPanelOpen && (
                <div className="absolute -right-4 top-1/2 transform -translate-y-1/2 w-1 h-5 bg-green-500 z-10"></div>
              )}
            </div>

            {/* ML Analysis */}
            <div className="relative group">
              <button
                onClick={() => {
                  if (activePanel === 'analysis') {
                    setIsPanelOpen(!isPanelOpen);
                  } else {
                    setPanelLoading(true);
                    setActivePanel('analysis');
                    setIsPanelOpen(true);
                    setTimeout(() => setPanelLoading(false), 1500);
                  }
                }}
                className={`flex items-center justify-center transition-all duration-200 hover:scale-110 ${activePanel === 'analysis' ? 'text-green-600' : 'text-gray-400 hover:text-green-600'
                  }`}
              >
                <HiOutlineChartBarSquare className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  AI Analysis
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>

              {activePanel === 'analysis' && isPanelOpen && (
                <div className="absolute -right-4 top-1/2 transform -translate-y-1/2 w-1 h-5 bg-green-500 z-10"></div>
              )}
            </div>

            {/* Planning Tools */}
            <div className="relative group">
              <button
                onClick={() => {
                  if (activePanel === 'planning') {
                    setIsPanelOpen(!isPanelOpen);
                  } else {
                    setPanelLoading(true);
                    setActivePanel('planning');
                    setIsPanelOpen(true);
                    setTimeout(() => setPanelLoading(false), 1500);
                  }
                }}
                className={`flex items-center justify-center transition-all duration-200 hover:scale-110 ${activePanel === 'planning' ? 'text-green-600' : 'text-gray-400 hover:text-green-600'
                  }`}
              >
                <HiOutlineCog6Tooth className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Site Planning
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>

              {activePanel === 'planning' && isPanelOpen && (
                <div className="absolute -right-4 top-1/2 transform -translate-y-1/2 w-1 h-5 bg-green-500 z-10"></div>
              )}
            </div>

            {/* Reports */}
            <div className="relative group">
              <button
                onClick={() => {
                  if (activePanel === 'reports') {
                    setIsPanelOpen(!isPanelOpen);
                  } else {
                    setPanelLoading(true);
                    setActivePanel('reports');
                    setIsPanelOpen(true);
                    setTimeout(() => setPanelLoading(false), 1500);
                  }
                }}
                className={`flex items-center justify-center transition-all duration-200 hover:scale-110 ${activePanel === 'reports' ? 'text-green-600' : 'text-gray-400 hover:text-green-600'
                  }`}
              >
                <HiOutlineDocumentText className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Reports
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>

              {activePanel === 'reports' && isPanelOpen && (
                <div className="absolute -right-4 top-1/2 transform -translate-y-1/2 w-1 h-5 bg-green-500 z-10"></div>
              )}
            </div>
          </div>

          {/* Spacer */}
          <div className="flex-1"></div>

          {/* Bottom Icons */}
          <div className="flex flex-col items-center space-y-4 pb-4">
            {/* Save Project */}
            <div className="relative group">
              <button
                onClick={() => {
                  // TODO: Implement save functionality
                  console.log('Saving project progress...');
                }}
                className="flex items-center justify-center text-gray-400 hover:text-green-600 transition-all duration-200 hover:scale-110 w-8 h-8"
              >
                <HiOutlineBookmark className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Save Session Progress
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>
            </div>

            {/* Quick Logout */}
            <div className="relative group">
              <button
                onClick={logout}
                className="flex items-center justify-center text-gray-400 hover:text-red-600 transition-all duration-200 hover:scale-110 w-8 h-8"
              >
                <HiOutlineArrowRightOnRectangle className="w-6 h-6" />
              </button>

              {/* Custom Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Quick Logout
                  <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
                </div>
              </div>
            </div>

            {/* User Profile Avatar */}
            <div className="relative group">
              <UserAvatar />
            </div>
          </div>
        </div>

        {/* Expandable Content Panel */}
        <div className={`flex-1 overflow-hidden transition-all duration-300 ${isPanelOpen ? 'opacity-100 w-80' : 'opacity-0 w-0'
          }`}>
          <div className="h-full overflow-y-auto border-l border-gray-200/50">
            {/* Panel Content */}
            <div className="p-4">
              {/* App Title Header */}
              <div className="mb-6 pb-4 border-b border-gray-200/50">
                <div>
                  <h1 className="text-lg font-bold text-gray-800">WingSpan</h1>
                  <p className="text-xs text-gray-500">Scottish Power Wind Analytics</p>
                </div>
              </div>

              {/* Panel Header */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800 capitalize">{activePanel}</h2>
                <button
                  onClick={() => setIsPanelOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Close Panel"
                >
                  ✕
                </button>
              </div>

              {/* Dynamic Content Based on Active Panel */}
              {panelLoading ? (
                /* Smooth Loading Wireframes */
                <div className="space-y-4">
                  {/* Loading Header */}
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-gray-600 font-medium">Loading {activePanel}...</span>
                  </div>

                  {/* Static Skeleton Content */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded-lg h-20"></div>
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded-lg h-20" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-12" style={{ animationDelay: '0.4s' }}></div>
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-4 w-3/4" style={{ animationDelay: '0.6s' }}></div>
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-3 w-1/2" style={{ animationDelay: '0.8s' }}></div>
                    </div>
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-3" style={{ animationDelay: '1s' }}></div>
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-3 w-5/6" style={{ animationDelay: '1.2s' }}></div>
                      <div className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded h-3 w-4/6" style={{ animationDelay: '1.4s' }}></div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {activePanel === 'overview' && (
                    <>
                      {/* System Status */}
                      <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4 mb-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">System Status</h3>
                        {overviewStats ? (
                          <div className="grid grid-cols-2 gap-3">
                            <div className="text-center">
                              <div className="text-lg font-bold text-green-600">{overviewStats.total_sites || 0}</div>
                              <div className="text-xs text-gray-600">Total Sites</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-blue-600">{overviewStats.active_projects || 0}</div>
                              <div className="text-xs text-gray-600">Active Projects</div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-gray-500">Loading system data...</div>
                        )}
                      </div>

                      {/* Scottish Power HQ Info */}
                      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                        <div className="flex items-center mb-2">
                          <HiOutlineBuildingOffice2 className="w-4 h-4 text-green-500 mr-2" />
                          <h3 className="text-sm font-semibold text-gray-800">Scottish Power HQ</h3>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">
                          Glasgow, Scotland - Corporate Headquarters
                        </p>
                        <p className="text-xs text-gray-500 leading-relaxed">
                          Primary data source initialized. Ready for wind farm site analysis across Scotland.
                        </p>
                      </div>

                      {/* Analysis Progress Tracker */}
                      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-3">Analysis Progress</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-700">1. Data Setup</span>
                            </div>
                            <span className="text-xs text-green-600 font-medium">✓ Complete</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-700">2. Data Upload</span>
                            </div>
                            <span className="text-xs text-yellow-600 font-medium">⏳ Pending</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-500">3. ML Analysis</span>
                            </div>
                            <span className="text-xs text-gray-400">⏸ Waiting</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-500">4. Site Planning</span>
                            </div>
                            <span className="text-xs text-gray-400">⏸ Waiting</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-gray-300 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-500">5. Report Generation</span>
                            </div>
                            <span className="text-xs text-gray-400">⏸ Waiting</span>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-blue-200">
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-600">Overall Progress</span>
                            <span className="font-semibold text-blue-600">20%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                            <div className="bg-blue-500 h-2 rounded-full" style={{ width: '20%' }}></div>
                          </div>
                        </div>
                      </div>

                      {/* Recent Activity */}
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold text-gray-800">Recent Activity</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-700">Database initialized</span>
                            </div>
                            <span className="text-xs text-gray-500">Today</span>
                          </div>
                          <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-700">HQ location added</span>
                            </div>
                            <span className="text-xs text-gray-500">Today</span>
                          </div>
                          <div className="flex items-center justify-between p-2 bg-yellow-50 rounded border border-yellow-200">
                            <div className="flex items-center">
                              <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                              <span className="text-xs text-gray-700">Awaiting data uploads</span>
                            </div>
                            <span className="text-xs text-yellow-600">Pending</span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {activePanel === 'upload' && (
                    <div className="h-full overflow-y-auto">
                      <DataUploadPanel />
                    </div>
                  )}

                  {activePanel === 'analysis' && (
                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-gray-800 mb-2">ML Analysis Results</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs">
                            <span>Wind Potential</span>
                            <span className="font-semibold text-green-600">Excellent</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span>Site Suitability</span>
                            <span className="font-semibold text-blue-600">92%</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span>ROI Projection</span>
                            <span className="font-semibold text-purple-600">8.2 years</span>
                          </div>
                        </div>
                      </div>
                      <button className="w-full bg-gray-800 text-white py-2 rounded-lg text-xs">
                        Run New Analysis
                      </button>
                    </div>
                  )}

                  {activePanel === 'planning' && (
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-xs text-gray-700">Turbine Layout</span>
                          <button className="text-xs text-blue-600">Edit</button>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-xs text-gray-700">Access Roads</span>
                          <button className="text-xs text-blue-600">Plan</button>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-xs text-gray-700">Grid Connection</span>
                          <button className="text-xs text-blue-600">Design</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activePanel === 'reports' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <div className="text-xs font-semibold text-gray-800">Site Assessment Report</div>
                            <div className="text-xs text-gray-500">Generated today</div>
                          </div>
                          <button className="text-xs text-blue-600">Download</button>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <div className="text-xs font-semibold text-gray-800">Environmental Impact</div>
                            <div className="text-xs text-gray-500">Last week</div>
                          </div>
                          <button className="text-xs text-blue-600">Download</button>
                        </div>
                      </div>
                      <button className="w-full bg-green-500 text-white py-2 rounded-lg text-xs">
                        Generate New Report
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Backend Status */}
            <div className="px-4 py-3 border-t bg-gray-50/50">
              {loading && (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
                  <span className="text-xs text-gray-600">Connecting...</span>
                </div>
              )}

              {error && (
                <div className="text-xs text-red-600">{error}</div>
              )}

              {!error && !loading && (
                <div className="text-xs text-green-600">✅ Backend Connected</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cody AI Assistant */}
      <CodyAssistant
        currentStage={getCurrentStage()}
        progress={getOverallProgress()}
      />

    </div>
  );
}

function App() {
  const [showLoginModal, setShowLoginModal] = useState(false);

  return (
    <AuthProvider>
      <MapProvider>
        <AppContent
          showLoginModal={showLoginModal}
          setShowLoginModal={setShowLoginModal}
        />
      </MapProvider>
    </AuthProvider>
  );
}

interface AppContentProps {
  showLoginModal: boolean;
  setShowLoginModal: (show: boolean) => void;
}

function AppContent({ showLoginModal, setShowLoginModal }: AppContentProps) {
  const { isAuthenticated, isLoading, user } = useAuth();

  useEffect(() => {
    console.log('Auth State:', { isAuthenticated, isLoading, user: user?.email });
    if (!isAuthenticated && !isLoading) {
      setShowLoginModal(true);
    } else if (isAuthenticated) {
      setShowLoginModal(false);
    }
  }, [isAuthenticated, isLoading, setShowLoginModal, user]);

  if (isLoading) {
    console.log('Rendering loading screen');
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
        <div className="text-center">
          <img
            src="/assets/logos/SP_Logo.png"
            alt="Scottish Power"
            className="w-16 h-16 mx-auto mb-4 animate-pulse"
          />
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading WingSpan...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    console.log('Rendering login screen');
    return (
      <>
        <div className="h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
          <div className="text-center">
            <img
              src="/assets/logos/SP_Logo.png"
              alt="Scottish Power"
              className="w-20 h-20 mx-auto mb-6"
            />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">WingSpan</h1>
            <p className="text-gray-600 mb-8">Wind Farm Site Analytics Platform</p>
            <button
              onClick={() => setShowLoginModal(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Sign In to Continue
            </button>
          </div>
        </div>

        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
        />
      </>
    );
  }

  console.log('Rendering Dashboard - user authenticated:', user?.email);
  return <Dashboard />;
}

export default App;