/**
 * Video Preview Component
 * Displays generated video with playback controls and download option
 */

import { useState, useRef, useEffect } from 'react';
import { getVideoUrl, getDownloadUrl } from '../api';

function VideoPreview({ videoData, script, onReset }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const videoRef = useRef(null);

  const videoUrl = getVideoUrl(videoData.jobId);
  const downloadUrl = getDownloadUrl(videoData.jobId);

  /**
   * Handle video time update
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, []);

  /**
   * Toggle play/pause
   */
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  /**
   * Handle seek
   */
  const handleSeek = (e) => {
    const video = videoRef.current;
    if (!video) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    video.currentTime = pos * video.duration;
  };

  /**
   * Handle volume change
   */
  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
    }
  };

  /**
   * Format time in MM:SS
   */
  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Video Player Card */}
      <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Your Video is Ready!</h2>
              <p className="text-purple-100 mt-1">Generated in {videoData.processingTime}</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="bg-white bg-opacity-20 px-3 py-1 rounded-full text-white text-sm">
                {videoData.metadata.scenes} scenes
              </span>
              <span className="bg-white bg-opacity-20 px-3 py-1 rounded-full text-white text-sm">
                {videoData.metadata.duration}s
              </span>
            </div>
          </div>
        </div>

        {/* Video Container */}
        <div className="relative bg-black">
          <video
            ref={videoRef}
            src={videoUrl}
            className="w-full"
            onClick={togglePlay}
          />

          {/* Play Overlay (when paused) */}
          {!isPlaying && (
            <div 
              className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 cursor-pointer"
              onClick={togglePlay}
            >
              <div className="w-20 h-20 bg-white bg-opacity-90 rounded-full flex items-center justify-center transform transition hover:scale-110">
                <svg className="w-10 h-10 text-purple-600 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="bg-gray-900 bg-opacity-50 p-4 space-y-3">
          {/* Progress Bar */}
          <div 
            className="bg-gray-700 rounded-full h-2 cursor-pointer"
            onClick={handleSeek}
          >
            <div 
              className="bg-gradient-to-r from-pink-500 to-purple-600 h-full rounded-full transition-all"
              style={{ width: `${(currentTime / duration) * 100 || 0}%` }}
            />
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Play/Pause */}
              <button
                onClick={togglePlay}
                className="w-10 h-10 bg-white bg-opacity-10 hover:bg-opacity-20 rounded-full flex items-center justify-center transition"
              >
                {isPlaying ? (
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>

              {/* Time */}
              <div className="text-white text-sm font-mono">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>

              {/* Volume */}
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                </svg>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            {/* Download Button */}
            <a
              href={downloadUrl}
              download
              className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition transform hover:scale-105"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Download</span>
            </a>
          </div>
        </div>
      </div>

      {/* Script Info Card */}
      <div className="bg-white bg-opacity-10 backdrop-blur-md rounded-2xl shadow-2xl p-6">
        <h3 className="text-xl font-bold text-white mb-4">Script Details</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-gray-400 text-sm">Mood</p>
            <p className="text-white font-medium capitalize">{script.mood || 'Not specified'}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Music Style</p>
            <p className="text-white font-medium capitalize">{script.musicStyle || 'Cinematic'}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Total Scenes</p>
            <p className="text-white font-medium">{script.scenes.length}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Total Duration</p>
            <p className="text-white font-medium">{videoData.metadata.duration} seconds</p>
          </div>
        </div>

        {/* Scene List */}
        <div className="mt-6">
          <p className="text-gray-400 text-sm mb-3">Scenes</p>
          <div className="space-y-2">
            {script.scenes.map((scene, index) => (
              <div key={index} className="bg-white bg-opacity-5 rounded-lg p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-white font-medium">Scene {index + 1}</p>
                    <p className="text-gray-300 text-sm mt-1">{scene.description}</p>
                    {scene.dialog && (
                      <p className="text-purple-300 text-sm mt-2 italic">"{scene.dialog}"</p>
                    )}
                  </div>
                  <span className="text-gray-400 text-xs ml-3">{scene.duration || 5}s</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-4">
        <button
          onClick={onReset}
          className="flex items-center space-x-2 bg-white bg-opacity-10 hover:bg-opacity-20 text-white font-semibold px-6 py-3 rounded-xl transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>Create Another Video</span>
        </button>
      </div>
    </div>
  );
}

export default VideoPreview;