/**
 * Dream2Video Configuration Module
 * Loads and validates all API keys and environment variables
 */

require('dotenv').config();

/**
 * Get environment variable safely
 */
const getEnvVar = (varName, required = false) => {
  const value = process.env[varName];
  
  if (required && !value) {
    console.warn(`⚠️  Warning: Required environment variable ${varName} is not set`);
  }
  
  return value || null;
};

/**
 * Configuration object with all settings
 */
const config = {
  // ===== Server Configuration =====
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  
  // ===== VIDEO GENERATION APIs (Priority Order) =====
  
  // Stability AI - Image to Video (High Quality)
  STABILITY_API_KEY: getEnvVar('STABILITY_API_KEY', false),
  STABILITY_API_URL: process.env.STABILITY_API_URL || 'https://api.stability.ai/v1',
  
  // Hugging Face - Text to Video (Fast, Free)
  HUGGINGFACE_TOKEN: getEnvVar('HUGGINGFACE_TOKEN', false),
  HUGGINGFACE_API_URL: process.env.HUGGINGFACE_API_URL || 'https://api-inference.huggingface.co',
  
  // Replicate - Multiple Video Models
  REPLICATE_API_KEY: getEnvVar('REPLICATE_API_KEY', false),
  REPLICATE_API_URL: process.env.REPLICATE_API_URL || 'https://api.replicate.com/v1',
  
  // RunwayML Gen-2 - Best Quality Video
  RUNWAYML_API_KEY: getEnvVar('RUNWAYML_API_KEY', false),
  RUNWAYML_API_URL: process.env.RUNWAYML_API_URL || 'https://api.dev.runwayml.com/v1',
  
  // Google Gemini - Fallback
  GEMINI_API_KEY: getEnvVar('GEMINI_API_KEY', false),
  GEMINI_API_URL: process.env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta',
  
  // ===== VOICE SYNTHESIS API =====
  
  // ElevenLabs - Professional voice synthesis
  ELEVENLABS_API_KEY: getEnvVar('ELEVENLABS_API_KEY', false),
  ELEVENLABS_API_URL: process.env.ELEVENLABS_API_URL || 'https://api.elevenlabs.io/v1',
  
  // ===== MUSIC GENERATION API =====
  
  // Suno AI (from sunoapi.org) - Music generation
  SUNO_API_KEY: getEnvVar('SUNO_API_KEY', false),
  SUNO_API_URL: process.env.SUNO_API_URL || 'https://api.sunoapi.net/api',
  
  // ===== API RATE LIMITS & TIMEOUTS =====
  API_TIMEOUT: parseInt(process.env.API_TIMEOUT || '180000', 10), // 3 minutes
  MAX_RETRIES: parseInt(process.env.MAX_RETRIES || '3', 10),
  RETRY_DELAY: parseInt(process.env.RETRY_DELAY || '2000', 10), // 2 seconds
  
  // ===== VIDEO GENERATION SETTINGS =====
  MAX_SCENES: parseInt(process.env.MAX_SCENES || '10', 10),
  MAX_SCENE_DURATION: parseInt(process.env.MAX_SCENE_DURATION || '30', 10),
  DEFAULT_VIDEO_RESOLUTION: process.env.DEFAULT_VIDEO_RESOLUTION || '1280x720',
  DEFAULT_VIDEO_FPS: parseInt(process.env.DEFAULT_VIDEO_FPS || '30', 10),
  
  // ===== AUDIO SETTINGS =====
  DEFAULT_VOICE_STABILITY: parseFloat(process.env.DEFAULT_VOICE_STABILITY || '0.5'),
  DEFAULT_VOICE_SIMILARITY: parseFloat(process.env.DEFAULT_VOICE_SIMILARITY || '0.75'),
  AUDIO_SAMPLE_RATE: parseInt(process.env.AUDIO_SAMPLE_RATE || '44100', 10),
  DEFAULT_MUSIC_VOLUME: parseFloat(process.env.DEFAULT_MUSIC_VOLUME || '0.3'),
  VOICE_VOLUME: parseFloat(process.env.VOICE_VOLUME || '1.0'),
  
  // ===== FILE STORAGE =====
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  OUTPUT_DIR: process.env.OUTPUT_DIR || './outputs',
  TEMP_DIR: process.env.TEMP_DIR || './outputs/temp',
  MAX_UPLOAD_SIZE: parseInt(process.env.MAX_UPLOAD_SIZE || '5242880', 10), // 5MB
  
  // ===== CLEANUP SETTINGS =====
  AUTO_CLEANUP: process.env.AUTO_CLEANUP !== 'false',
  CLEANUP_AFTER_HOURS: parseInt(process.env.CLEANUP_AFTER_HOURS || '24', 10),
  
  // ===== FFMPEG PATHS =====
  FFMPEG_PATH: process.env.FFMPEG_PATH || 'ffmpeg',
  FFPROBE_PATH: process.env.FFPROBE_PATH || 'ffprobe',
  
  // ===== LOGGING =====
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  ENABLE_REQUEST_LOGGING: process.env.ENABLE_REQUEST_LOGGING === 'true',
  
  // ===== SECURITY =====
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  RATE_LIMIT_WINDOW: parseInt(process.env.RATE_LIMIT_WINDOW || '900000', 10), // 15 min
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || '10', 10),
};

/**
 * Validate configuration on startup
 */
const validateConfig = () => {
  console.log('\n🔍 Validating configuration...');
  
  const errors = [];
  const warnings = [];
  
  // Check if at least ONE video API is configured
  const hasVideoApi = config.STABILITY_API_KEY || 
                      config.HUGGINGFACE_TOKEN || 
                      config.REPLICATE_API_KEY || 
                      config.RUNWAYML_API_KEY || 
                      config.GEMINI_API_KEY;
  
  if (!hasVideoApi) {
    errors.push('No video generation API configured. Add at least one: STABILITY_API_KEY, HUGGINGFACE_TOKEN, REPLICATE_API_KEY, RUNWAYML_API_KEY, or GEMINI_API_KEY');
  }
  
  // Check numeric constraints
  if (config.MAX_SCENES < 1 || config.MAX_SCENES > 100) {
    errors.push('MAX_SCENES must be between 1 and 100');
  }
  
  if (config.MAX_SCENE_DURATION < 1 || config.MAX_SCENE_DURATION > 300) {
    errors.push('MAX_SCENE_DURATION must be between 1 and 300 seconds');
  }
  
  if (config.DEFAULT_MUSIC_VOLUME < 0 || config.DEFAULT_MUSIC_VOLUME > 1) {
    errors.push('DEFAULT_MUSIC_VOLUME must be between 0 and 1');
  }
  
  // Warn about optional services
  if (!config.ELEVENLABS_API_KEY) {
    warnings.push('ELEVENLABS_API_KEY not configured - voice synthesis disabled');
  }
  
  if (!config.SUNO_API_KEY) {
    warnings.push('SUNO_API_KEY not configured - background music disabled');
  }
  
  // Log results
  if (errors.length > 0) {
    console.error('\n❌ Configuration ERRORS:');
    errors.forEach(err => console.error(`   - ${err}`));
    throw new Error('Critical configuration errors. Please fix and restart.');
  }
  
  if (warnings.length > 0) {
    console.warn('\n⚠️  Configuration warnings:');
    warnings.forEach(warn => console.warn(`   - ${warn}`));
  }
  
  // Show what's configured
  console.log('\n✓ API Configuration Status:');
  console.log(`   Video Generation: ${getApiStatus()}`);
  console.log(`   Voice Synthesis: ${config.ELEVENLABS_API_KEY ? '✓ Enabled' : '✗ Disabled'}`);
  console.log(`   Music Generation: ${config.SUNO_API_KEY ? '✓ Enabled' : '✗ Disabled'}`);
};

/**
 * Get status of available video APIs
 */
const getApiStatus = () => {
  const apis = [];
  
  if (config.STABILITY_API_KEY) apis.push('Stability');
  if (config.HUGGINGFACE_TOKEN) apis.push('HuggingFace');
  if (config.REPLICATE_API_KEY) apis.push('Replicate');
  if (config.RUNWAYML_API_KEY) apis.push('RunwayML');
  if (config.GEMINI_API_KEY) apis.push('Gemini');
  
  return apis.length > 0 ? `✓ ${apis.join(', ')}` : '✗ None configured';
};

/**
 * Mask API key for logging
 */
const maskApiKey = (key) => {
  if (!key) return 'NOT SET';
  if (key.length <= 8) return '***';
  return `${key.substring(0, 8)}${'*'.repeat(key.length - 8)}`;
};

/**
 * Display configuration summary
 */
const displayConfig = () => {
  if (config.NODE_ENV === 'development') {
    console.log('\n📋 Configuration Summary:');
    console.log(`   Environment: ${config.NODE_ENV}`);
    console.log(`   Port: ${config.PORT}`);
    console.log(`   Stability API: ${maskApiKey(config.STABILITY_API_KEY)}`);
    console.log(`   HuggingFace Token: ${maskApiKey(config.HUGGINGFACE_TOKEN)}`);
    console.log(`   Replicate Key: ${maskApiKey(config.REPLICATE_API_KEY)}`);
    console.log(`   RunwayML Key: ${maskApiKey(config.RUNWAYML_API_KEY)}`);
    console.log(`   Gemini Key: ${maskApiKey(config.GEMINI_API_KEY)}`);
    console.log(`   ElevenLabs Key: ${maskApiKey(config.ELEVENLABS_API_KEY)}`);
    console.log(`   Suno Key: ${maskApiKey(config.SUNO_API_KEY)}`);
    console.log(`   Video Resolution: ${config.DEFAULT_VIDEO_RESOLUTION}`);
    console.log(`   Auto Cleanup: ${config.AUTO_CLEANUP ? 'Enabled' : 'Disabled'}`);
  }
};

// Validate on load
try {
  validateConfig();
  displayConfig();
} catch (error) {
  console.error('\n❌ Configuration Error:', error.message);
  console.error('\nPlease check your .env file and add the required API keys.');
  process.exit(1);
}

module.exports = config;
module.exports.maskApiKey = maskApiKey;
module.exports.validateConfig = validateConfig;