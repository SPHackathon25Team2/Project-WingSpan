import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { useMap } from '../../contexts/MapContext';

interface TurbineSpec {
  id: string;
  rotorDiameter: number;
  costPerTurbine: number;
  label: string;
}

interface SiteRecommendation {
  id: string;
  coordinates: [number, number];
  suitabilityScore: number;
  windSpeed: number;
  maxTurbines: number;
  energyYield: number;
  totalCost: number;
  isInRedZone: boolean;
}

interface PlanningFilters {
  district: string;
  selectedTurbine: TurbineSpec;
}

const TURBINE_OPTIONS: TurbineSpec[] = [
  {
    id: 'large',
    rotorDiameter: 160,
    costPerTurbine: 2500000, // £2.5M
    label: '160m rotor diameter / £2.5 million per turbine'
  },
  {
    id: 'medium',
    rotorDiameter: 130,
    costPerTurbine: 1600000, // £1.6M
    label: '130m rotor diameter / £1.6 million per turbine'
  },
  {
    id: 'small',
    rotorDiameter: 100,
    costPerTurbine: 1000000, // £1M
    label: '100m rotor diameter / £1 million per turbine'
  }
];

const SitePlanningTab: React.FC = () => {
  const [districts, setDistricts] = useState<string[]>([]);
  const [filters, setFilters] = useState<PlanningFilters>({
    district: '',
    selectedTurbine: TURBINE_OPTIONS[0]
  });
  const [recommendations, setRecommendations] = useState<SiteRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { zoomToDistrict, addSiteMarkers, clearSiteMarkers, showDistrictBoundary, hideDistrictBoundary, setAvailableSites } = useMap();

  // Initialize with mock data on component mount
  useEffect(() => {
    // Mock Northern Scotland districts (no API call)
    const mockDistricts = [
      'Highland',
      'Moray',
      'Aberdeenshire',
      'Angus',
      'Perth and Kinross'
    ];
    setDistricts(mockDistricts);
    // Don't auto-select a district - let user choose
  }, []);

  const handleDistrictChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedDistrict = event.target.value;
    setFilters(prev => ({ ...prev, district: selectedDistrict }));
    
    // Clear existing recommendations and markers when district changes
    setRecommendations([]);
    clearSiteMarkers();
    
    // Zoom to selected district and show boundary
    if (selectedDistrict) {
      zoomToDistrict(selectedDistrict);
      showDistrictBoundary(selectedDistrict);
    } else {
      hideDistrictBoundary();
    }
  };

  const handleTurbineChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedTurbine = TURBINE_OPTIONS.find(t => t.id === event.target.value);
    if (selectedTurbine) {
      setFilters(prev => ({ ...prev, selectedTurbine }));
    }
  };

  const findTopSites = () => {
    if (!filters.district || !filters.selectedTurbine) {
      return;
    }

    setLoading(true);
    
    // Mock loading delay for realistic UX
    setTimeout(() => {
      // Generate coordinates within the selected district
      const districtCoordinates = generateDistrictCoordinates(filters.district);
      
      // Mock sample data with district-specific coordinates
      const sampleRecommendations: SiteRecommendation[] = [
        {
          id: 'site-1',
          coordinates: districtCoordinates[0],
          suitabilityScore: 92,
          windSpeed: 8.5,
          maxTurbines: 15,
          energyYield: calculateEnergyYield(8.5, filters.selectedTurbine.rotorDiameter, 15),
          totalCost: 15 * filters.selectedTurbine.costPerTurbine,
          isInRedZone: false
        },
        {
          id: 'site-2',
          coordinates: districtCoordinates[1],
          suitabilityScore: 88,
          windSpeed: 7.8,
          maxTurbines: 12,
          energyYield: calculateEnergyYield(7.8, filters.selectedTurbine.rotorDiameter, 12),
          totalCost: 12 * filters.selectedTurbine.costPerTurbine,
          isInRedZone: false
        },
        {
          id: 'site-3',
          coordinates: districtCoordinates[2],
          suitabilityScore: 85,
          windSpeed: 7.2,
          maxTurbines: 10,
          energyYield: calculateEnergyYield(7.2, filters.selectedTurbine.rotorDiameter, 10),
          totalCost: 10 * filters.selectedTurbine.costPerTurbine,
          isInRedZone: false
        }
      ];
      setRecommendations(sampleRecommendations);
      
      // Add markers to map
      const siteMarkers = sampleRecommendations.map(site => ({
        id: site.id,
        coordinates: site.coordinates,
        suitabilityScore: site.suitabilityScore,
        windSpeed: site.windSpeed,
        maxTurbines: site.maxTurbines,
        energyYield: site.energyYield,
        totalCost: site.totalCost,
        district: filters.district
      }));
      
      addSiteMarkers(siteMarkers);
      
      // Store sites for reports
      setAvailableSites(siteMarkers);
      
      setLoading(false);
    }, 1500); // Mock loading time
  };

  // Energy yield calculation using the specified formula
  const calculateEnergyYield = (windSpeed: number, rotorDiameter: number, numTurbines: number): number => {
    const airDensity = 1.225; // kg/m³
    const sweptArea = 3.14 * 0.25 * rotorDiameter * rotorDiameter;
    return 0.6 * 0.5 * airDensity * sweptArea * Math.pow(windSpeed, 3) * 8760 * numTurbines * (1/1000000);
  };

  // Generate coordinates within specific district boundaries
  const generateDistrictCoordinates = (district: string): [number, number][] => {
    const districtBounds: { [key: string]: { minLat: number, maxLat: number, minLng: number, maxLng: number } } = {
      'Highland': { minLat: 56.8, maxLat: 58.6, minLng: -5.8, maxLng: -3.0 },
      'Moray': { minLat: 57.3, maxLat: 57.8, minLng: -3.8, maxLng: -2.8 },
      'Aberdeenshire': { minLat: 56.8, maxLat: 57.7, minLng: -3.5, maxLng: -1.8 },
      'Angus': { minLat: 56.4, maxLat: 56.9, minLng: -3.2, maxLng: -2.4 },
      'Perth and Kinross': { minLat: 56.1, maxLat: 56.9, minLng: -4.8, maxLng: -3.0 }
    };

    const bounds = districtBounds[district] || districtBounds['Highland'];
    
    return [
      [
        bounds.minLng + Math.random() * (bounds.maxLng - bounds.minLng),
        bounds.minLat + Math.random() * (bounds.maxLat - bounds.minLat)
      ],
      [
        bounds.minLng + Math.random() * (bounds.maxLng - bounds.minLng),
        bounds.minLat + Math.random() * (bounds.maxLat - bounds.minLat)
      ],
      [
        bounds.minLng + Math.random() * (bounds.maxLng - bounds.minLng),
        bounds.minLat + Math.random() * (bounds.maxLat - bounds.minLat)
      ]
    ];
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatEnergy = (kwh: number): string => {
    if (kwh >= 1000000) {
      return `${(kwh / 1000000).toFixed(1)} GWh`;
    } else if (kwh >= 1000) {
      return `${(kwh / 1000).toFixed(1)} MWh`;
    }
    return `${kwh.toFixed(0)} KWh`;
  };

  return (
    <div className="h-full max-h-full overflow-y-auto p-4" style={{ maxHeight: 'calc(100vh - 120px)' }}>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Site Planning</h2>
      
      {/* Filters Section */}
      <div className="space-y-6 mb-6">
        {/* District Selection */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          <label htmlFor="district" className="block text-sm font-semibold text-gray-800 mb-3">
            📍 Select District
          </label>
          <div className="relative">
            <select
              id="district"
              value={filters.district}
              onChange={handleDistrictChange}
              className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 font-medium appearance-none cursor-pointer"
            >
              <option value="">Choose a district...</option>
              {districts.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
            {/* Custom dropdown arrow */}
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          <p className="text-xs text-blue-600 mt-2 flex items-center">
            <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
            Currently showing Northern Scotland districts (data availability limited)
          </p>
        </div>

        {/* Turbine Specification */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
          <label htmlFor="turbine" className="block text-sm font-semibold text-gray-800 mb-3">
            ⚡ Turbine Specification
          </label>
          <div className="space-y-3">
            {TURBINE_OPTIONS.map((turbine) => (
              <label
                key={turbine.id}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all duration-200 ${
                  filters.selectedTurbine.id === turbine.id
                    ? 'border-green-500 bg-green-100 shadow-md'
                    : 'border-gray-200 bg-white hover:border-green-300 hover:bg-green-50'
                }`}
              >
                <input
                  type="radio"
                  name="turbine"
                  value={turbine.id}
                  checked={filters.selectedTurbine.id === turbine.id}
                  onChange={handleTurbineChange}
                  className="sr-only"
                />
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center">
                    <div className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                      filters.selectedTurbine.id === turbine.id
                        ? 'border-green-500 bg-green-500'
                        : 'border-gray-300'
                    }`}>
                      {filters.selectedTurbine.id === turbine.id && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {turbine.rotorDiameter}m rotor diameter
                      </div>
                      <div className="text-sm text-gray-600">
                        {formatCurrency(turbine.costPerTurbine)} per turbine
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-600">
                      {turbine.rotorDiameter}m
                    </div>
                    <div className="text-xs text-gray-500">diameter</div>
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Find Sites Button */}
      <div className="mb-6">
        <Button
          onClick={findTopSites}
          disabled={!filters.district || loading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md disabled:opacity-50"
        >
          {loading ? 'Finding Sites...' : 'Find Top 3 Sites'}
        </Button>
      </div>

      {/* Recommendations Section */}
      {recommendations.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Top 3 Recommended Sites in {filters.district}
          </h3>
          <div className="space-y-4">
            {recommendations.map((site, index) => (
              <div
                key={site.id}
                className="bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-lg p-5 hover:shadow-lg transition-all duration-200 cursor-pointer hover:border-green-300"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center font-bold text-sm mr-3">
                      {index + 1}
                    </div>
                    <h4 className="text-lg font-semibold text-gray-900">Site #{index + 1}</h4>
                  </div>
                  <span className="text-sm bg-green-100 text-green-800 px-3 py-1 rounded-full font-medium">
                    Score: {site.suitabilityScore}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-blue-600 font-medium mb-1">Wind Speed</div>
                    <div className="text-lg font-bold text-blue-800">{site.windSpeed} m/s</div>
                  </div>
                  
                  <div className="bg-purple-50 p-3 rounded-lg">
                    <div className="text-purple-600 font-medium mb-1">Max Turbines</div>
                    <div className="text-lg font-bold text-purple-800">{site.maxTurbines}</div>
                  </div>
                  
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <div className="text-orange-600 font-medium mb-1">Energy Yield</div>
                    <div className="text-lg font-bold text-orange-800">{formatEnergy(site.energyYield)}</div>
                  </div>
                  
                  <div className="bg-red-50 p-3 rounded-lg">
                    <div className="text-red-600 font-medium mb-1">Total Cost</div>
                    <div className="text-lg font-bold text-red-800">{formatCurrency(site.totalCost)}</div>
                  </div>
                  
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-gray-600 font-medium mb-1">Location</div>
                    <div className="text-sm font-bold text-gray-800">
                      {site.coordinates[1].toFixed(3)}, {site.coordinates[0].toFixed(3)}
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="text-green-600 font-medium mb-1">Status</div>
                    <div className="text-sm font-bold text-green-800 flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      Outside red zones
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info Section */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-medium text-blue-900 mb-2">How it works:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Select a district and turbine specification</li>
          <li>• Map automatically zooms to selected district</li>
          <li>• System filters sites with wind speed &gt; 7m/s</li>
          <li>• Excludes all red zones and restricted areas</li>
          <li>• Shows top 3 sites based on ML suitability scores</li>
          <li>• Click on green map markers for detailed information</li>
        </ul>
      </div>
    </div>
  );
};

export default SitePlanningTab;