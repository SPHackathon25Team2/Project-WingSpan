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
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<Array<{ text: string; sender: 'user' | 'cody' }>>([]);
  const [inputMessage, setInputMessage] = useState('');

  // Pulsate every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 3000); // Pulse for 3 seconds
    }, 30000); // Every 30 seconds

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
      <div className="fixed bottom-12 right-4 z-50">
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
                  Cody - The Caterpillar
                  <div className="absolute top-full right-4 border-4 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Cody Chat Overlay */}
      {isOpen && (
        <div className="fixed bottom-28 right-4 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">🐛</div>
                <div>
                  <h3 className="font-semibold text-sm">Cody - The Caterpillar</h3>
                  <p className="text-xs opacity-90">Your wind farm analysis Agentic AI buddy!</p>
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


            {/* Quick Actions */}
            {!showChat && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-600">Quick Actions:</p>
                <div className="grid grid-cols-2 gap-2">
                  <button className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs py-2 px-3 rounded-lg transition-colors">
                    View Progress
                  </button>
                  <button
                    onClick={() => {
                      setShowChat(true);
                      setMessages([
                        { text: suggestion, sender: 'cody' }
                      ]);
                    }}
                    className="bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs py-2 px-3 rounded-lg transition-colors"
                  >
                    Chat with Cody
                  </button>
                </div>
              </div>
            )}

            {/* Chat Interface */}
            {showChat && (
              <div className="space-y-3 h-[280px] flex flex-col">
                {/* Back Button */}
                <button
                  onClick={() => setShowChat(false)}
                  className="text-xs text-blue-600 hover:text-blue-700 flex items-center"
                >
                  ← Back to Overview
                </button>

                {/* Chat Messages */}
                <div className="bg-gray-50 rounded-lg p-3 flex-1 overflow-y-auto space-y-3">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-lg px-3 py-2 ${msg.sender === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-white border border-gray-200 text-gray-800'
                        }`}>
                        <p className="text-xs">{msg.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chat Input */}
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && inputMessage.trim()) {
                        setMessages([...messages, { text: inputMessage, sender: 'user' }]);
                        setInputMessage('');
                        // Simulate Cody response
                        setTimeout(() => {
                          setMessages(prev => [...prev, {
                            text: "I'm here to help! What specific aspect of your wind farm analysis would you like assistance with?",
                            sender: 'cody'
                          }]);
                        }, 1000);
                      }
                    }}
                    placeholder="Type your message..."
                    className="flex-1 text-xs px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => {
                      if (inputMessage.trim()) {
                        setMessages([...messages, { text: inputMessage, sender: 'user' }]);
                        setInputMessage('');
                        // Simulate Cody response
                        setTimeout(() => {
                          setMessages(prev => [...prev, {
                            text: "I'm here to help! What specific aspect of your wind farm analysis would you like assistance with?",
                            sender: 'cody'
                          }]);
                        }, 1000);
                      }
                    }}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-xs transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>
            )}

            {/* Workflow Steps - Only show when not in chat */}
            {!showChat && (
              <div className="space-y-2 h-full flex flex-col">
                <p className="text-xs font-medium text-gray-600">Workflow Steps:</p>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
                    <div className="flex items-center">
                      <div className={`w-1.5 h-1.5 rounded-full mr-2 ${currentStage === 'overview' ? 'bg-blue-500' : progress >= 20 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <span className="text-xs text-gray-700">Overview</span>
                    </div>
                    {progress >= 20 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
                    <div className="flex items-center">
                      <div className={`w-1.5 h-1.5 rounded-full mr-2 ${currentStage === 'upload' ? 'bg-blue-500' : progress >= 40 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <span className="text-xs text-gray-700">Data Upload</span>
                    </div>
                    {progress >= 40 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
                    <div className="flex items-center">
                      <div className={`w-1.5 h-1.5 rounded-full mr-2 ${currentStage === 'analysis' ? 'bg-blue-500' : progress >= 60 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <span className="text-xs text-gray-700">AI Analysis</span>
                    </div>
                    {progress >= 60 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
                    <div className="flex items-center">
                      <div className={`w-1.5 h-1.5 rounded-full mr-2 ${currentStage === 'planning' ? 'bg-blue-500' : progress >= 80 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <span className="text-xs text-gray-700">Site Planning</span>
                    </div>
                    {progress >= 80 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
                    <div className="flex items-center">
                      <div className={`w-1.5 h-1.5 rounded-full mr-2 ${currentStage === 'reports' ? 'bg-blue-500' : progress >= 100 ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <span className="text-xs text-gray-700">Reports</span>
                    </div>
                    {progress >= 100 && <span className="text-xs text-green-600">✓</span>}
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 mt-auto">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">Overall Progress</span>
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
            )}
          </div>


        </div>
      )}
    </>
  );
};