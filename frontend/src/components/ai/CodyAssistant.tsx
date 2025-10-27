import React, { useState, useEffect } from 'react';
import { HiOutlineSparkles, HiOutlineXMark, HiOutlineChatBubbleLeftRight } from 'react-icons/hi2';

interface CodyAssistantProps {
  currentStage: string;
  progress: number;
}

export const CodyAssistant: React.FC<CodyAssistantProps> = ({ currentStage, progress }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const [suggestion, setSuggestion] = useState('');

  // Pulsate every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 3000); // Pulse for 3 seconds
    }, 120000); // Every 2 minutes

    // Initial pulse after 5 seconds
    const initialTimeout = setTimeout(() => {
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 3000);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(initialTimeout);
    };
  }, []);

  // Generate contextual suggestions based on current stage
  useEffect(() => {
    const suggestions = {
      'overview': [
        "Hi! I'm Cody 🐛 Ready to start your wind farm analysis? Let's upload some data first!",
        "Welcome to WingSpan! I see you're at the beginning. Shall we start by uploading wind resource data?",
        "Great to see you here! Your next step is to gather the required data sources for analysis."
      ],
      'upload': [
        "Looking good! 📊 I notice you need wind resource data and environmental constraints. These are crucial for accurate analysis!",
        "Pro tip: Upload wind speed data first - it's the foundation of any good wind farm analysis! 💨",
        "Don't forget environmental constraint data! It'll help us avoid protected areas and wildlife habitats. 🦅"
      ],
      'analysis': [
        "Excellent data! 🎯 Now I can run ML analysis to find the best sites. This usually takes 2-3 minutes.",
        "Time for the magic! ✨ My algorithms will analyze wind patterns, terrain, and constraints to score potential sites.",
        "Running suitability analysis... I'm looking for sites with high wind speeds and low environmental impact! 🌪️"
      ],
      'planning': [
        "Great analysis results! 🎉 Now let's plan turbine layouts. I can help optimize spacing and count.",
        "Planning phase! 📐 I'll help you calculate optimal turbine placement and estimate energy yield.",
        "Ready to design your wind farm? Let's look at the top-rated sites and plan turbine configurations! ⚡"
      ],
      'reports': [
        "Almost done! 📋 I can generate comprehensive reports with all your analysis findings.",
        "Time for documentation! 📄 I'll create detailed reports including site rankings, cost estimates, and regulatory info.",
        "Final step! Let me compile everything into professional reports for your stakeholders. 🎯"
      ]
    };

    const stageSuggestions = suggestions[currentStage as keyof typeof suggestions] || suggestions.overview;
    const randomSuggestion = stageSuggestions[Math.floor(Math.random() * stageSuggestions.length)];
    setSuggestion(randomSuggestion);
  }, [currentStage, progress]);

  return (
    <>
      {/* Cody Button - Bottom Right Corner */}
      <div className="fixed bottom-8 right-4 z-50">
        <div className="relative">
          {/* Radio Signal Circles - Scottish Power Blue */}
          {isPulsing && (
            <>
              <div className="absolute inset-0 w-16 h-16 rounded-full border-2 border-blue-500 animate-ping opacity-75"></div>
              <div className="absolute inset-0 w-20 h-20 -top-2 -left-2 rounded-full border-2 border-blue-400 animate-ping opacity-50" style={{ animationDelay: '0.5s' }}></div>
              <div className="absolute inset-0 w-24 h-24 -top-4 -left-4 rounded-full border-2 border-blue-300 animate-ping opacity-25" style={{ animationDelay: '1s' }}></div>
            </>
          )}
          
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="relative w-16 h-16 bg-gradient-to-br from-green-100 to-green-200 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center group border-2 border-green-300"
          >
            {/* Caterpillar Emoji/Icon */}
            <div className="text-2xl">🐛</div>
            
            {/* Notification Dot */}
            {isPulsing && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center animate-bounce">
                <HiOutlineSparkles className="w-3 h-3 text-white" />
              </div>
            )}
            
            {/* Hover Tooltip - Only show when chat is closed */}
            {!isOpen && (
              <div className="absolute bottom-full right-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
                  Cody - Your AI Assistant
                  <div className="absolute top-full right-4 border-4 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Cody Chat Overlay */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">🐛</div>
                <div>
                  <h3 className="font-semibold text-sm">Cody Assistant</h3>
                  <p className="text-xs opacity-90">Your Wind Farm Analysis Helper</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <HiOutlineXMark className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            {/* Current Status */}
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <HiOutlineChatBubbleLeftRight className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-800">Current Stage</span>
              </div>
              <p className="text-xs text-gray-600 capitalize">{currentStage} ({progress}% complete)</p>
            </div>

            {/* AI Suggestion */}
            <div className="space-y-2">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm text-gray-800">{suggestion}</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-600">Quick Actions:</p>
              <div className="grid grid-cols-2 gap-2">
                <button className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs py-2 px-3 rounded-lg transition-colors">
                  View Progress
                </button>
                <button className="bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs py-2 px-3 rounded-lg transition-colors">
                  Get Help
                </button>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-600">Analysis Progress</span>
                <span className="font-semibold text-blue-600">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500 text-center">
              💡 I'll pulse every 2 minutes with helpful suggestions!
            </p>
          </div>
        </div>
      )}
    </>
  );
};