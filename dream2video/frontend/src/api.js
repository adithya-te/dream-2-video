/**
 * API Client
 * Handles all communication with the backend server
 */

import axios from 'axios';

// Base API URL - uses proxy in development
const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 180000, // 3 minutes for video generation
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    if (error.response) {
      // Server responded with error status
      console.error('API Error Response:', error.response.status, error.response.data);
    } else if (error.request) {
      // Request made but no response
      console.error('API No Response:', error.request);
    } else {
      // Error setting up request
      console.error('API Request Setup Error:', error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Check API key status
 * @returns {Promise<Object>} - Key status information
 */
export const checkKeyStatus = async () => {
  try {
    const response = await apiClient.get('/key-status');
    return response.data;
  } catch (error) {
    throw new Error('Failed to check API key status');
  }
};

/**
 * Generate video from script
 * @param {Object} script - Script data with scenes
 * @returns {Promise<Object>} - Video generation result
 */
export const generateVideo = async (script) => {
  try {
    const response = await apiClient.post('/generate-video', { script });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.error || error.message || 'Video generation failed';
    throw new Error(message);
  }
};

/**
 * Get video URL for streaming
 * @param {string} jobId - Job identifier
 * @returns {string} - Video streaming URL
 */
export const getVideoUrl = (jobId) => {
  return `${API_BASE_URL}/video/${jobId}`;
};

/**
 * Get video download URL
 * @param {string} jobId - Job identifier
 * @returns {string} - Video download URL
 */
export const getDownloadUrl = (jobId) => {
  return `${API_BASE_URL}/download/${jobId}`;
};

/**
 * Health check
 * @returns {Promise<Object>} - Health status
 */
export const healthCheck = async () => {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    throw new Error('Health check failed');
  }
};

export default apiClient;