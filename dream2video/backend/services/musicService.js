/**
 * Music Generation Service
 * Handles interaction with Suno AI API for background music generation
 * Supports mood-based generation and style customization
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const config = require('../config');

/**
 * Sleep utility for retry delays
 * @param {number} ms - Milliseconds to sleep
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Mood to music style mappings
 */
const MOOD_PRESETS = {
  'upbeat': {
    prompt: 'energetic upbeat happy positive cheerful music',
    style: 'pop electronic',
    tempo: 'fast'
  },
  'dramatic': {
    prompt: 'dramatic intense epic cinematic orchestral music',
    style: 'orchestral cinematic',
    tempo: 'moderate'
  },
  'sad': {
    prompt: 'melancholic emotional sad reflective piano music',
    style: 'piano ambient',
    tempo: 'slow'
  },
  'suspenseful': {
    prompt: 'suspenseful tension mysterious dark atmospheric music',
    style: 'ambient electronic',
    tempo: 'moderate'
  },
  'romantic': {
    prompt: 'romantic soft gentle emotional love music',
    style: 'acoustic strings',
    tempo: 'slow'
  },
  'action': {
    prompt: 'action-packed intense energetic powerful driving music',
    style: 'rock electronic',
    tempo: 'fast'
  },
  'peaceful': {
    prompt: 'peaceful calm relaxing serene tranquil ambient music',
    style: 'ambient nature',
    tempo: 'slow'
  },
  'mysterious': {
    prompt: 'mysterious enigmatic curious intriguing music',
    style: 'ambient electronic',
    tempo: 'moderate'
  }
};

/**
 * Retry wrapper for API calls with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {number} maxRetries - Maximum number of retry attempts
 * @param {number} baseDelay - Base delay in milliseconds
 */
const retryWithBackoff = async (fn, maxRetries = config.MAX_RETRIES, baseDelay = config.RETRY_DELAY) => {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (error.response && error.response.status >= 400 && error.response.status < 500) {
        throw error;
      }
      
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`   Music retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms...`);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
};

/**
 * Build music generation prompt
 * @param {Object} params - Music parameters
 * @returns {Object} - Prompt and settings
 */
const buildMusicPrompt = (params) => {
  const { mood, style, duration } = params;
  
  // Get mood preset or use custom
  const preset = MOOD_PRESETS[mood.toLowerCase()] || MOOD_PRESETS['upbeat'];
  
  let prompt = preset.prompt;
  
  // Add custom style if provided
  if (style && style !== 'cinematic') {
    prompt += ` ${style}`;
  }
  
  // Add instrumental specification
  prompt += ' instrumental no vocals background music';
  
  return {
    prompt,
    style: preset.style,
    tempo: preset.tempo,
    duration
  };
};

/**
 * Generate background music using Suno AI API
 * @param {Object} params - Music generation parameters
 * @param {string} params.mood - Mood/emotion (upbeat, dramatic, sad, etc.)
 * @param {number} params.duration - Desired duration in seconds
 * @param {string} params.style - Music style (cinematic, ambient, etc.)
 * @param {string} params.jobId - Job identifier
 * @returns {Promise<string>} - Path to generated music file
 */
const generateMusic = async (params) => {
  const { mood, duration, style, jobId } = params;
  
  console.log(`   Generating background music (${mood}, ${duration}s)...`);
  
  try {
    // Validate API key
    if (!config.SUNO_API_KEY) {
      console.log(`   ⚠️  SUNO_API_KEY not configured, using placeholder...`);
      return await createPlaceholderMusic(params);
    }
    
    // Try Suno API with shorter timeout
    try {
      const musicPrompt = buildMusicPrompt(params);
      console.log(`   Music prompt: "${musicPrompt.prompt.substring(0, 80)}..."`);
      
      const apiUrl = `${config.SUNO_API_URL}/generate`;
      const requestData = {
        prompt: musicPrompt.prompt,
        duration: Math.min(duration, 120),
        make_instrumental: true,
        wait_audio: false
      };
      
      const response = await axios.post(apiUrl, requestData, {
        headers: {
          'Authorization': `Bearer ${config.SUNO_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      });
      
      let musicData = response.data;
      
      if (musicData.status === 'processing' || musicData.id) {
        console.log(`   Music generation started, polling...`);
        musicData = await pollMusicGeneration(musicData.id);
      }
      
      const musicUrl = musicData.audio_url || musicData.url;
      if (!musicUrl) {
        throw new Error('No music URL returned');
      }
      
      const outputPath = path.join(config.OUTPUT_DIR, 'temp', `${jobId}_music.mp3`);
      await downloadMusic(musicUrl, outputPath);
      
      console.log(`   ✓ Music generated successfully`);
      return outputPath;
      
    } catch (apiError) {
      console.log(`   ⚠️  Suno API unavailable: ${apiError.message}`);
      return await createPlaceholderMusic(params);
    }
    
  } catch (error) {
    console.error(`   ❌ Music generation failed:`, error.message);
    return await createPlaceholderMusic(params);
  }
};

/**
 * Poll for music generation completion
 * @param {string} musicId - Music generation job ID
 * @returns {Promise<Object>} - Completed music data
 */
const pollMusicGeneration = async (musicId) => {
  const maxPolls = 40; // Maximum 200 seconds (40 * 5 seconds)
  const pollInterval = 5000; // 5 seconds
  
  for (let i = 0; i < maxPolls; i++) {
    await sleep(pollInterval);
    
    try {
      const statusUrl = `${config.SUNO_API_URL}/status/${musicId}`;
      const response = await axios.get(statusUrl, {
        headers: {
          'Authorization': `Bearer ${config.SUNO_API_KEY}`
        }
      });
      
      const status = response.data.status;
      
      if (status === 'completed' || status === 'success') {
        console.log(`   ✓ Music generation completed`);
        return response.data;
      } else if (status === 'failed' || status === 'error') {
        throw new Error(`Music generation failed: ${response.data.error || 'Unknown error'}`);
      }
      
      console.log(`   Polling music... (${i + 1}/${maxPolls})`);
      
    } catch (error) {
      if (error.response && error.response.status === 404) {
        continue;
      }
      throw error;
    }
  }
  
  throw new Error('Music generation timeout - exceeded maximum wait time');
};

/**
 * Download music from URL to local file
 * @param {string} url - Music URL
 * @param {string} outputPath - Local file path
 */
const downloadMusic = async (url, outputPath) => {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: config.API_TIMEOUT
  });
  
  await fs.writeFile(outputPath, response.data);
};

/**
 * Create placeholder music for testing/development
 * Generates a simple tone or silent audio
 * @param {Object} params - Music parameters
 * @returns {Promise<string>} - Path to placeholder music
 */
const createPlaceholderMusic = async (params) => {
  const { duration, jobId } = params;
  const outputPath = path.join(
    config.OUTPUT_DIR,
    'temp',
    `${jobId}_music.mp3`
  );
  
  const { execSync } = require('child_process');
  
  try {
    // Create a simple sine wave tone with FFmpeg (440Hz A note)
    const ffmpegCmd = `${config.FFMPEG_PATH} -f lavfi -i "sine=frequency=440:duration=${duration}" ` +
      `-af "volume=0.1" -ar ${config.AUDIO_SAMPLE_RATE} -acodec libmp3lame -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Placeholder music created (${duration}s)`);
    
    return outputPath;
    
  } catch (error) {
    console.error(`   Failed to create placeholder music:`, error.message);
    throw new Error('Failed to create placeholder music. Is FFmpeg installed?');
  }
};

/**
 * Adjust music volume
 * @param {string} inputPath - Input music path
 * @param {string} outputPath - Output music path
 * @param {number} volume - Volume level (0.0 to 1.0)
 */
const adjustMusicVolume = async (inputPath, outputPath, volume = config.DEFAULT_MUSIC_VOLUME) => {
  const { execSync } = require('child_process');
  
  try {
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${inputPath}" -af "volume=${volume}" -y "${outputPath}"`;
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Music volume adjusted to ${(volume * 100).toFixed(0)}%`);
  } catch (error) {
    throw new Error(`Failed to adjust music volume: ${error.message}`);
  }
};

/**
 * Trim music to specific duration
 * @param {string} inputPath - Input music path
 * @param {string} outputPath - Output music path
 * @param {number} duration - Target duration in seconds
 */
const trimMusic = async (inputPath, outputPath, duration) => {
  const { execSync } = require('child_process');
  
  try {
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${inputPath}" -t ${duration} -acodec copy -y "${outputPath}"`;
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Music trimmed to ${duration}s`);
  } catch (error) {
    throw new Error(`Failed to trim music: ${error.message}`);
  }
};

/**
 * Fade music in and out
 * @param {string} inputPath - Input music path
 * @param {string} outputPath - Output music path
 * @param {number} duration - Total duration
 * @param {number} fadeIn - Fade in duration (seconds)
 * @param {number} fadeOut - Fade out duration (seconds)
 */
const fadeMusic = async (inputPath, outputPath, duration, fadeIn = 2, fadeOut = 3) => {
  const { execSync } = require('child_process');
  
  try {
    const fadeOutStart = duration - fadeOut;
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${inputPath}" ` +
      `-af "afade=t=in:st=0:d=${fadeIn},afade=t=out:st=${fadeOutStart}:d=${fadeOut}" ` +
      `-y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Music fades applied`);
  } catch (error) {
    throw new Error(`Failed to apply fades: ${error.message}`);
  }
};

module.exports = {
  generateMusic,
  adjustMusicVolume,
  trimMusic,
  fadeMusic,
  MOOD_PRESETS
};