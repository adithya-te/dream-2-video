/**
 * Dream2Video Backend Server
 * Main Express server handling video generation orchestration
 * Coordinates API calls to Gemini Veo 3, ElevenLabs, and Suno AI
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const config = require('./config');
const videoService = require('./services/videoService');
const voiceService = require('./services/voiceService');
const musicService = require('./services/musicService');
const mediaUtils = require('./utils/mediaUtils');
console.log("HUGGINGFACE_TOKEN:", process.env.HUGGINGFACE_TOKEN);


// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware setup
app.set('trust proxy', 1); // Trust first proxy
app.use(helmet()); // Security headers
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/generate-video', limiter);

// File upload configuration
const upload = multer({
  dest: path.join(__dirname, 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Ensure required directories exist
const initDirectories = async () => {
  const dirs = ['uploads', 'outputs', 'outputs/temp'];
  for (const dir of dirs) {
    const dirPath = path.join(__dirname, dir);
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
      console.log(`✓ Created directory: ${dir}`);
    }
  }
};

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

/**
 * API Key status check endpoint
 * Returns which API keys are configured (without exposing actual keys)
 */
app.get('/api/key-status', (req, res) => {
  try {
    const status = {
      gemini: !!config.GEMINI_API_KEY,
      elevenlabs: !!config.ELEVENLABS_API_KEY,
      suno: !!config.SUNO_API_KEY,
      allConfigured: !!(config.GEMINI_API_KEY && config.ELEVENLABS_API_KEY && config.SUNO_API_KEY)
    };
    
    res.json({
      success: true,
      keys: status,
      message: status.allConfigured 
        ? 'All API keys are configured' 
        : 'Some API keys are missing. Check your .env file.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check API key status',
      details: error.message
    });
  }
});

/**
 * Main video generation endpoint
 * Accepts script JSON and orchestrates the entire video creation pipeline
 */
app.post('/api/generate-video', async (req, res) => {
  const startTime = Date.now();
  let jobId = null;
  
  try {
    // Validate request body
    const { script } = req.body;
    
    if (!script || !Array.isArray(script.scenes)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid script format. Expected: { scenes: [...] }'
      });
    }

    // Validate API keys are configured
    const hasVideoApi = config.GEMINI_API_KEY || config.RUNWAYML_API_KEY || 
                        config.STABILITY_API_KEY || config.REPLICATE_API_KEY;
    
    if (!hasVideoApi) {
      return res.status(500).json({
        success: false,
        error: 'No video generation API keys configured. Please add at least one: GEMINI_API_KEY, RUNWAYML_API_KEY, STABILITY_API_KEY, or REPLICATE_API_KEY to your .env file.'
      });
    }

    // Generate unique job ID
    jobId = `video_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.log(`\n🎬 Starting video generation job: ${jobId}`);
    console.log(`📝 Script contains ${script.scenes.length} scene(s)`);

    // Step 1: Generate background music based on overall mood
    console.log('\n🎵 Step 1: Generating background music...');
    let musicPath = null;
    try {
      const overallMood = script.mood || script.scenes[0]?.mood || 'upbeat';
      const musicDuration = script.scenes.reduce((sum, scene) => 
        sum + (scene.duration || 5), 0);
      
      musicPath = await musicService.generateMusic({
        mood: overallMood,
        duration: musicDuration,
        style: script.musicStyle || 'cinematic',
        jobId
      });
      console.log(`✓ Music generated: ${musicPath}`);
    } catch (error) {
      console.warn(`⚠️  Music generation failed: ${error.message}`);
      // Continue without music - not critical
    }

    // Step 2: Process each scene in parallel
    console.log('\n🎬 Step 2: Processing scenes...');
    const scenePromises = script.scenes.map(async (scene, index) => {
      console.log(`  Processing scene ${index + 1}/${script.scenes.length}: "${scene.description}"`);
      
      // Generate video for scene
      const videoPath = await videoService.generateVideo({
        description: scene.description,
        characters: scene.characters || [],
        duration: scene.duration || 5,
        style: scene.style || 'realistic',
        sceneIndex: index,
        jobId
      });

      // Generate voice dialog if present
      let voicePath = null;
      if (scene.dialog && scene.dialog.trim().length > 0) {
        voicePath = await voiceService.generateVoice({
          text: scene.dialog,
          character: scene.speaker || 'narrator',
          voice: scene.voiceId || 'default',
          sceneIndex: index,
          jobId
        });
      }

      return {
        sceneIndex: index,
        videoPath,
        voicePath,
        duration: scene.duration || 5,
        transition: scene.transition || 'fade'
      };
    });

    const processedScenes = await Promise.all(scenePromises);
    console.log(`✓ All ${processedScenes.length} scenes processed`);

    // Step 3: Merge all media into final video
    console.log('\n🎞️  Step 3: Merging media into final video...');
    const finalVideoPath = await mediaUtils.mergeMedia({
      scenes: processedScenes,
      musicPath,
      jobId,
      outputName: `${jobId}_final.mp4`
    });
    console.log(`✓ Final video created: ${finalVideoPath}`);

    // Calculate processing time
    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n✅ Video generation completed in ${processingTime}s`);

    // Clean up temporary files
    await mediaUtils.cleanupTempFiles(jobId);

    // Return success response
    res.json({
      success: true,
      jobId,
      videoUrl: `/api/video/${jobId}`,
      downloadUrl: `/api/download/${jobId}`,
      processingTime: `${processingTime}s`,
      metadata: {
        scenes: processedScenes.length,
        duration: processedScenes.reduce((sum, s) => sum + s.duration, 0),
        hasMusic: !!musicPath
      }
    });

  } catch (error) {
    console.error(`\n❌ Video generation failed:`, error);
    
    // Clean up on error
    if (jobId) {
      await mediaUtils.cleanupTempFiles(jobId).catch(console.error);
    }

    res.status(500).json({
      success: false,
      error: 'Video generation failed',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * Stream generated video
 */
app.get('/api/video/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const videoPath = path.join(__dirname, 'outputs', `${jobId}_final.mp4`);
    
    // Check if file exists
    await fs.access(videoPath);
    
    const stat = await fs.stat(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Handle range requests for video streaming
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      });
      
      const stream = require('fs').createReadStream(videoPath, { start, end });
      stream.pipe(res);
    } else {
      // Send entire file
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      });
      const stream = require('fs').createReadStream(videoPath);
      stream.pipe(res);
    }
  } catch (error) {
    res.status(404).json({
      success: false,
      error: 'Video not found',
      details: error.message
    });
  }
});

/**
 * Download generated video
 */
app.get('/api/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const videoPath = path.join(__dirname, 'outputs', `${jobId}_final.mp4`);
    
    await fs.access(videoPath);
    
    res.download(videoPath, `dream2video_${jobId}.mp4`, (err) => {
      if (err) {
        console.error('Download error:', err);
        res.status(500).json({
          success: false,
          error: 'Download failed'
        });
      }
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: 'Video not found'
    });
  }
});

/**
 * Error handling middleware
 */
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

/**
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

/**
 * Start server
 */
const startServer = async () => {
  try {
    await initDirectories();
    
    app.listen(PORT, () => {
      console.log('\n' + '='.repeat(60));
      console.log('🎬 Dream2Video Backend Server');
      console.log('='.repeat(60));
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`✓ API Keys configured: ${config.GEMINI_API_KEY ? '✓' : '✗'} Gemini, ${config.ELEVENLABS_API_KEY ? '✓' : '✗'} ElevenLabs, ${config.SUNO_API_KEY ? '✓' : '✗'} Suno`);
      console.log('='.repeat(60) + '\n');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});

startServer();

module.exports = app;