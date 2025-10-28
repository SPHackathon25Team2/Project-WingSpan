import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { useMap } from '../../contexts/MapContext';

interface Report {
  id: string;
  title: string;
  type: string;
  generatedDate: string;
  status: 'available' | 'generating' | 'error';
  siteId?: string;
}

const ReportsTab: React.FC = () => {
  const { availableSites, selectedSiteForReport, setSelectedSiteForReport } = useMap();
  const [reports, setReports] = useState<Report[]>([
    {
      id: 'report-1',
      title: 'Site Assessment Report',
      type: 'assessment',
      generatedDate: 'Generated today',
      status: 'available'
    },
    {
      id: 'report-2',
      title: 'Environmental Impact',
      type: 'environmental',
      generatedDate: 'Last week',
      status: 'available'
    }
  ]);
  const [generatingReports, setGeneratingReports] = useState<Set<string>>(new Set());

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

  const generateReport = (reportType: string) => {
    if (!selectedSiteForReport) {
      alert('Please select a site first');
      return;
    }

    const reportId = `report-${Date.now()}`;
    setGeneratingReports(prev => new Set(prev).add(reportType));

    // Simulate report generation
    setTimeout(() => {
      const newReport: Report = {
        id: reportId,
        title: getReportTitle(reportType),
        type: reportType,
        generatedDate: 'Generated just now',
        status: 'available',
        siteId: selectedSiteForReport.id
      };

      setReports(prev => [newReport, ...prev]);
      setGeneratingReports(prev => {
        const updated = new Set(prev);
        updated.delete(reportType);
        return updated;
      });
    }, 2000);
  };

  const getReportTitle = (type: string): string => {
    const titles: { [key: string]: string } = {
      'assessment': 'Site Assessment Report',
      'environmental': 'Environmental Impact Assessment',
      'regulatory': 'Regulatory Impact Analysis',
      'cost': 'Cost Impact Assessment',
      'proposal': 'Project Proposal Document'
    };
    return titles[type] || 'Report';
  };



  const getReportColor = (type: string): string => {
    const colors: { [key: string]: string } = {
      'assessment': 'blue',
      'environmental': 'green',
      'regulatory': 'purple',
      'cost': 'red',
      'proposal': 'orange'
    };
    return colors[type] || 'gray';
  };

  return (
    <div className="space-y-6">
      {/* Site Selection */}
      {availableSites.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">
            Select Site for Report Generation
          </h3>
          <div className="space-y-2">
            {availableSites.map((site, index) => (
              <label
                key={site.id}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all duration-200 ${
                  selectedSiteForReport?.id === site.id
                    ? 'border-blue-500 bg-blue-100 shadow-md'
                    : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'
                }`}
              >
                <input
                  type="radio"
                  name="selectedSite"
                  value={site.id}
                  checked={selectedSiteForReport?.id === site.id}
                  onChange={() => setSelectedSiteForReport(site)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-sm mr-3 ${
                      selectedSiteForReport?.id === site.id
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-300 text-gray-600'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 mb-2">Site #{index + 1}</div>
                      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                        <div>
                          <div className="text-xs text-gray-500">District</div>
                          <div className="font-medium">{site.district}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Score</div>
                          <div className="font-medium">{site.suitabilityScore}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Wind Speed</div>
                          <div className="font-medium">{site.windSpeed} m/s</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Energy Yield</div>
                          <div className="font-medium">{formatEnergy(site.energyYield)}</div>
                        </div>
                      </div>
                      <div className="mt-2 text-sm">
                        <div className="text-xs text-gray-500">Total Cost</div>
                        <div className="font-bold text-gray-800">{formatCurrency(site.totalCost)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Report Generation Buttons */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">
          Generate Reports
        </h3>
        <div className="grid grid-cols-1 gap-3">
          {[
            { type: 'assessment', title: 'Site Assessment Report' },
            { type: 'environmental', title: 'Environmental Impact Assessment' },
            { type: 'regulatory', title: 'Regulatory Impact Analysis' },
            { type: 'cost', title: 'Cost Impact Assessment' },
            { type: 'proposal', title: 'Project Proposal Document' }
          ].map((reportType) => (
            <Button
              key={reportType.type}
              onClick={() => generateReport(reportType.type)}
              disabled={!selectedSiteForReport || generatingReports.has(reportType.type)}
              className={`w-full py-3 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                !selectedSiteForReport || generatingReports.has(reportType.type)
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : `bg-${getReportColor(reportType.type)}-600 hover:bg-${getReportColor(reportType.type)}-700 text-white`
              }`}
            >
              {generatingReports.has(reportType.type) ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating...
                </div>
              ) : (
                reportType.title
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Available Reports */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">
          Available Reports
        </h3>
        <div className="space-y-2">
          {reports.map((report) => (
            <div
              key={report.id}
              className={`flex items-center justify-between p-3 border rounded-lg hover:shadow-md transition-shadow bg-${getReportColor(report.type)}-50 border-${getReportColor(report.type)}-200`}
            >
              <div className="flex items-center">
                <div>
                  <div className="text-sm font-semibold text-gray-800">{report.title}</div>
                  <div className="text-xs text-gray-500">{report.generatedDate}</div>
                  {report.siteId && selectedSiteForReport?.id === report.siteId && (
                    <div className="text-xs text-green-600 font-medium">
                      For selected site
                    </div>
                  )}
                </div>
              </div>
              <Button className="text-xs text-blue-600 hover:text-blue-800 px-3 py-1 border border-blue-300 rounded hover:bg-blue-50">
                Download
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-medium text-yellow-900 mb-2">Report Generation Process:</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• Select a site from the planning results above</li>
          <li>• Choose the type of report you need</li>
          <li>• Reports are generated with site-specific data and calculations</li>
          <li>• All reports include regulatory compliance and cost analysis</li>
          <li>• Download reports as PDF documents for stakeholder review</li>
        </ul>
      </div>
    </div>
  );
};

export default ReportsTab;