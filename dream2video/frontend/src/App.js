/**
 * Dream2Video Main App Component
 * Handles video generation workflow from script input to preview
 */

import { useState, useEffect } from 'react';
import ScriptInput from './components/ScriptInput';
import VideoPreview from './components/VideoPreview';
import { generateVideo, checkKeyStatus } from './api';

function App() {
  // State management
  const [step, setStep] = useState('input'); // input, generating, preview
  const [script, setScript] = useState(null);
  const [videoData, setVideoData] = useState(null);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState(null);
  const [keyStatus, setKeyStatus] = useState(null);

  // Check API key status on mount
  useEffect(() => {
    const checkKeys = async () => {
      try {
        const status = await checkKeyStatus();
        setKeyStatus(status);
        
        if (!status.keys.allConfigured) {
          setError('Some API keys are not configured. Please check backend .env file.');
        }
      } catch (err) {
        console.error('Failed to check API keys:', err);
      }
    };
    
    checkKeys();
  }, []);

  /**
   * Handle video generation
   * @param {Object} scriptData - Parsed script data
   */
  const handleGenerateVideo = async (scriptData) => {
    setScript(scriptData);
    setStep('generating');
    setProgress(0);
    setError(null);
    setStatusMessage('Initializing video generation...');

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev < 90) return prev + 5;
          return prev;
        });
      }, 2000);

      // Update status messages
      setTimeout(() => setStatusMessage('Generating background music...'), 2000);
      setTimeout(() => setStatusMessage('Creating video scenes...'), 8000);
      setTimeout(() => setStatusMessage('Synthesizing voices...'), 15000);
      setTimeout(() => setStatusMessage('Merging media files...'), 25000);

      // Call API to generate video
      const result = await generateVideo(scriptData);

      clearInterval(progressInterval);
      setProgress(100);
      setStatusMessage('Video generation complete!');

      // Store video data and move to preview
      setVideoData(result);
      
      setTimeout(() => {
        setStep('preview');
      }, 1000);

    } catch (err) {
      console.error('Video generation failed:', err);
      setError(err.response?.data?.error || err.message || 'Video generation failed');
      setStatusMessage('');
      setProgress(0);
      
      // Allow retry after error
      setTimeout(() => {
        setStep('input');
      }, 3000);
    }
  };

  /**
   * Reset to input screen
   */
  const handleReset = () => {
    setStep('input');
    setScript(null);
    setVideoData(null);
    setProgress(0);
    setStatusMessage('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <header className="bg-black bg-opacity-30 backdrop-blur-sm border-b border-white border-opacity-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Dream2Video</h1>
                <p className="text-sm text-gray-300">AI-Powered Video Generation</p>
              </div>
            </div>
            
            {/* API Status Indicator */}
            {keyStatus && (
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${keyStatus.keys.allConfigured ? 'bg-green-400' : 'bg-yellow-400'} animate-pulse`}></div>
                <span className="text-sm text-gray-300">
                  {keyStatus.keys.allConfigured ? 'APIs Ready' : 'Check API Keys'}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-900 bg-opacity-50 border border-red-500 rounded-lg p-4">
            <div className="flex items-start">
              <svg className="w-6 h-6 text-red-400 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="text-lg font-semibold text-red-300">Error</h3>
                <p className="text-red-200 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Step: Input */}
        {step === 'input' && (
          <ScriptInput onGenerate={handleGenerateVideo} />
        )}

        {/* Step: Generating */}
        {step === 'generating' && (
          <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl shadow-2xl p-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full mb-6">
                <svg className="w-10 h-10 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-4">Generating Your Video</h2>
              <p className="text-gray-300 mb-8">{statusMessage}</p>
              
              {/* Progress Bar */}
              <div className="max-w-md mx-auto mb-4">
                <div className="bg-gray-700 rounded-full h-4 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-pink-500 to-purple-600 h-full transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <p className="text-gray-400 text-sm mt-2">{progress}% complete</p>
              </div>

              {/* Processing Steps */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                <div className={`p-4 rounded-lg ${progress > 10 ? 'bg-purple-600 bg-opacity-30' : 'bg-gray-800 bg-opacity-30'}`}>
                  <svg className="w-8 h-8 text-white mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                  <p className="text-white text-sm">Music</p>
                </div>
                
                <div className={`p-4 rounded-lg ${progress > 30 ? 'bg-purple-600 bg-opacity-30' : 'bg-gray-800 bg-opacity-30'}`}>
                  <svg className="w-8 h-8 text-white mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  <p className="text-white text-sm">Scenes</p>
                </div>
                
                <div className={`p-4 rounded-lg ${progress > 60 ? 'bg-purple-600 bg-opacity-30' : 'bg-gray-800 bg-opacity-30'}`}>
                  <svg className="w-8 h-8 text-white mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                  <p className="text-white text-sm">Voices</p>
                </div>
                
                <div className={`p-4 rounded-lg ${progress > 85 ? 'bg-purple-600 bg-opacity-30' : 'bg-gray-800 bg-opacity-30'}`}>
                  <svg className="w-8 h-8 text-white mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-white text-sm">Merge</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step: Preview */}
        {step === 'preview' && videoData && (
          <VideoPreview 
            videoData={videoData} 
            script={script}
            onReset={handleReset}
          />
        )}

        {/* Info Section */}
        <div className="mt-12 bg-white bg-opacity-5 backdrop-blur-sm rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4">How It Works</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-pink-500 rounded-lg flex items-center justify-center text-white font-bold">1</div>
              <div>
                <h4 className="text-white font-medium mb-1">Write Your Script</h4>
                <p className="text-gray-300 text-sm">Describe scenes, characters, dialog, and mood in JSON format</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold">2</div>
              <div>
                <h4 className="text-white font-medium mb-1">AI Generation</h4>
                <p className="text-gray-300 text-sm">Our AI creates videos, voices, and music automatically</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold">3</div>
              <div>
                <h4 className="text-white font-medium mb-1">Download & Share</h4>
                <p className="text-gray-300 text-sm">Preview and download your finished video</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-black bg-opacity-30 backdrop-blur-sm border-t border-white border-opacity-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-400 text-sm">
            Powered by Google Gemini Veo 3, ElevenLabs, and Suno AI
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;