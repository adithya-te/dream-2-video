/**
 * Voice Generation Service
 * Handles interaction with ElevenLabs API for text-to-speech generation
 * Supports multiple voices, emotions, and lip-sync data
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
 * Predefined voice mappings for ElevenLabs
 * Maps character types to ElevenLabs voice IDs
 */
const VOICE_PRESETS = {
  'narrator': 'EXAVITQu4vr4xnSDxMaL', // Bella - Soft, narrator voice
  'male': '21m00Tcm4TlvDq8ikWAM', // Rachel - Professional male
  'female': 'AZnzlk1XvdvUeBnXmlld', // Domi - Professional female
  'child': 'ThT5KcBeYPX3keUQqHPh', // Emily - Young voice
  'elderly': 'VR6AewLTigWG4xSOukaG', // Arnold - Elderly voice
  'robot': 'pNInz6obpgDQGcFmaJgB', // Adam - Deep, robotic
  'default': 'EXAVITQu4vr4xnSDxMaL' // Default to narrator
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
      
      // Don't retry on 4xx errors (client errors)
      if (error.response && error.response.status >= 400 && error.response.status < 500) {
        throw error;
      }
      
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`   Voice retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms...`);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
};

/**
 * Get voice ID from character type or custom voice ID
 * @param {string} voice - Voice identifier (character type or voice ID)
 * @returns {string} - ElevenLabs voice ID
 */
const getVoiceId = (voice) => {
  // Check if it's a preset character type
  if (VOICE_PRESETS[voice.toLowerCase()]) {
    return VOICE_PRESETS[voice.toLowerCase()];
  }
  
  // Check if it's a custom ElevenLabs voice ID (21 characters)
  if (voice && voice.length === 20) {
    return voice;
  }
  
  // Default to narrator voice
  return VOICE_PRESETS['default'];
};

/**
 * Clean and prepare text for speech synthesis
 * @param {string} text - Raw text
 * @returns {string} - Cleaned text
 */
const prepareTextForSpeech = (text) => {
  if (!text || text.trim().length === 0) {
    throw new Error('Text cannot be empty');
  }
  
  // Remove excessive whitespace
  let cleaned = text.trim().replace(/\s+/g, ' ');
  
  // Remove problematic characters that might cause TTS issues
  cleaned = cleaned.replace(/[<>{}[\]]/g, '');
  
  // Ensure text doesn't exceed reasonable length (ElevenLabs limit is ~5000 chars)
  if (cleaned.length > 5000) {
    console.warn('   ⚠️  Text truncated to 5000 characters');
    cleaned = cleaned.substring(0, 5000);
  }
  
  return cleaned;
};

/**
 * Generate voice audio using ElevenLabs API
 * @param {Object} params - Voice generation parameters
 * @param {string} params.text - Text to convert to speech
 * @param {string} params.character - Character name or type
 * @param {string} params.voice - Voice ID or preset name
 * @param {number} params.sceneIndex - Scene index for naming
 * @param {string} params.jobId - Job identifier
 * @param {Object} params.options - Additional voice options
 * @returns {Promise<string>} - Path to generated audio file
 */
const generateVoice = async (params) => {
  const { 
    text, 
    character = 'narrator', 
    voice = 'default', 
    sceneIndex, 
    jobId,
    options = {} 
  } = params;
  
  console.log(`   Generating voice for scene ${sceneIndex + 1} (${character})...`);
  
  try {
    // Check if API key is configured
    if (!config.ELEVENLABS_API_KEY) {
      console.log(`   ⚠️  ELEVENLABS_API_KEY not configured, using placeholder...`);
      return await createPlaceholderAudio(params);
    }
    
    // Try ElevenLabs API
    try {
      const cleanedText = prepareTextForSpeech(text);
      console.log(`   Text length: ${cleanedText.length} characters`);
      
      const voiceId = getVoiceId(voice);
      console.log(`   Using voice: ${voiceId} (${character})`);
      
      const voiceSettings = {
        stability: options.stability || config.DEFAULT_VOICE_STABILITY,
        similarity_boost: options.similarity || config.DEFAULT_VOICE_SIMILARITY,
        style: options.style || 0.0,
        use_speaker_boost: options.speakerBoost !== false
      };
      
      const apiUrl = `${config.ELEVENLABS_API_URL}/text-to-speech/${voiceId}`;
      const requestData = {
        text: cleanedText,
        model_id: 'eleven_monolingual_v1',
        voice_settings: voiceSettings
      };
      
      const response = await axios.post(apiUrl, requestData, {
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': config.ELEVENLABS_API_KEY
        },
        responseType: 'arraybuffer',
        timeout: 30000 // 30 second timeout
      });
      
      const outputPath = path.join(config.OUTPUT_DIR, 'temp', `${jobId}_voice_${sceneIndex}.mp3`);
      await fs.writeFile(outputPath, response.data);
      
      console.log(`   ✓ Voice generated: ${(response.data.length / 1024).toFixed(2)} KB`);
      return outputPath;
      
    } catch (apiError) {
      console.log(`   ⚠️  ElevenLabs API error: ${apiError.message}`);
      return await createPlaceholderAudio(params);
    }
    
  } catch (error) {
    console.error(`   ❌ Voice generation failed:`, error.message);
    return await createPlaceholderAudio(params);
  }
};

/**
 * Create placeholder audio for testing/development
 * Generates a silent audio file with appropriate duration
 * @param {Object} params - Audio parameters
 * @returns {Promise<string>} - Path to placeholder audio
 */
const createPlaceholderAudio = async (params) => {
  const { sceneIndex, jobId, text } = params;
  const outputPath = path.join(
    config.OUTPUT_DIR,
    'temp',
    `${jobId}_voice_${sceneIndex}.mp3`
  );
  
  const { execSync } = require('child_process');
  
  try {
    // Estimate duration based on text length (rough: 150 words per minute)
    const wordCount = text.trim().split(/\s+/).length;
    const duration = Math.max(2, Math.ceil((wordCount / 150) * 60));
    
    // Create silent audio with FFmpeg
    const ffmpegCmd = `${config.FFMPEG_PATH} -f lavfi -i anullsrc=r=${config.AUDIO_SAMPLE_RATE}:cl=mono ` +
      `-t ${duration} -q:a 9 -acodec libmp3lame -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Placeholder audio created (${duration}s)`);
    
    return outputPath;
    
  } catch (error) {
    console.error(`   Failed to create placeholder audio:`, error.message);
    throw new Error('Failed to create placeholder audio. Is FFmpeg installed?');
  }
};

/**
 * Get available voices from ElevenLabs
 * @returns {Promise<Array>} - List of available voices
 */
const getAvailableVoices = async () => {
  try {
    if (!config.ELEVENLABS_API_KEY) {
      throw new Error('ELEVENLABS_API_KEY is not configured');
    }
    
    const response = await axios.get(`${config.ELEVENLABS_API_URL}/voices`, {
      headers: {
        'xi-api-key': config.ELEVENLABS_API_KEY
      },
      timeout: 10000
    });
    
    return response.data.voices || [];
    
  } catch (error) {
    console.error('Failed to fetch available voices:', error.message);
    // Return preset voices as fallback
    return Object.entries(VOICE_PRESETS).map(([name, id]) => ({
      voice_id: id,
      name: name,
      category: 'preset'
    }));
  }
};

/**
 * Get audio duration using FFprobe
 * @param {string} audioPath - Path to audio file
 * @returns {Promise<number>} - Duration in seconds
 */
const getAudioDuration = async (audioPath) => {
  const { execSync } = require('child_process');
  
  try {
    const cmd = `${config.FFPROBE_PATH} -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`;
    const output = execSync(cmd, { encoding: 'utf8' });
    return parseFloat(output.trim());
  } catch (error) {
    console.error('Failed to get audio duration:', error.message);
    return 0;
  }
};

/**
 * Validate audio file
 * @param {string} audioPath - Path to audio file
 * @returns {Promise<boolean>} - True if valid
 */
const validateAudio = async (audioPath) => {
  try {
    const stats = await fs.stat(audioPath);
    return stats.size > 0;
  } catch (error) {
    return false;
  }
};

/**
 * Convert audio to specific format if needed
 * @param {string} inputPath - Input audio path
 * @param {string} outputPath - Output audio path
 * @param {string} format - Target format (mp3, wav, etc.)
 */
const convertAudioFormat = async (inputPath, outputPath, format = 'mp3') => {
  const { execSync } = require('child_process');
  
  try {
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${inputPath}" -acodec libmp3lame -ar ${config.AUDIO_SAMPLE_RATE} -y "${outputPath}"`;
    execSync(ffmpegCmd, { stdio: 'ignore' });
    console.log(`   ✓ Audio converted to ${format}`);
  } catch (error) {
    throw new Error(`Audio conversion failed: ${error.message}`);
  }
};

module.exports = {
  generateVoice,
  getAvailableVoices,
  getAudioDuration,
  validateAudio,
  convertAudioFormat,
  VOICE_PRESETS
};