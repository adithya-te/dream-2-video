/**
 * Media Utilities
 * Handles video/audio merging, transitions, and final rendering using FFmpeg
 * Combines all generated assets into a single polished video
 */

const { execSync } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const config = require('../config');

/**
 * Merge all media (videos, voices, music) into final video
 * @param {Object} params - Merge parameters
 * @param {Array} params.scenes - Array of scene data with video/voice paths
 * @param {string} params.musicPath - Path to background music
 * @param {string} params.jobId - Job identifier
 * @param {string} params.outputName - Output filename
 * @returns {Promise<string>} - Path to final video
 */
const mergeMedia = async (params) => {
  const { scenes, musicPath, jobId, outputName } = params;
  
  console.log(`\n   Merging ${scenes.length} scenes...`);
  
  try {
    // Step 1: Merge voice with each video scene
    const scenesWithAudio = await Promise.all(
      scenes.map(async (scene, index) => {
        if (scene.voicePath) {
          const outputPath = path.join(
            config.OUTPUT_DIR,
            'temp',
            `${jobId}_scene_audio_${index}.mp4`
          );
          await mergeVideoWithVoice(scene.videoPath, scene.voicePath, outputPath);
          return { ...scene, videoPath: outputPath };
        }
        return scene;
      })
    );
    
    // Step 2: Concatenate all scenes with transitions
    const concatenatedPath = path.join(
      config.OUTPUT_DIR,
      'temp',
      `${jobId}_concatenated.mp4`
    );
    await concatenateVideos(scenesWithAudio, concatenatedPath);
    
    // Step 3: Add background music if available
    const finalPath = path.join(config.OUTPUT_DIR, outputName);
    
    if (musicPath) {
      await addBackgroundMusic(concatenatedPath, musicPath, finalPath);
    } else {
      // Just copy if no music
      await fs.copyFile(concatenatedPath, finalPath);
    }
    
    console.log(`   ✓ Media merge complete`);
    return finalPath;
    
  } catch (error) {
    console.error(`   ❌ Media merge failed:`, error.message);
    throw error;
  }
};

/**
 * Merge video with voice audio
 * @param {string} videoPath - Path to video file
 * @param {string} voicePath - Path to voice audio file
 * @param {string} outputPath - Output path
 */
const mergeVideoWithVoice = async (videoPath, voicePath, outputPath) => {
  try {
    // Get video duration
    const videoDuration = await getMediaDuration(videoPath);
    
    // Merge video and audio, extending or trimming audio to match video duration
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${videoPath}" -i "${voicePath}" ` +
      `-filter_complex "[1:a]apad,atrim=0:${videoDuration}[a]" ` +
      `-map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k ` +
      `-shortest -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
  } catch (error) {
    throw new Error(`Failed to merge video with voice: ${error.message}`);
  }
};

/**
 * Concatenate multiple videos with transitions
 * @param {Array} scenes - Array of scene objects with videoPath and transition
 * @param {string} outputPath - Output path
 */
const concatenateVideos = async (scenes, outputPath) => {
  try {
    if (scenes.length === 1) {
      // Single scene - just copy
      await fs.copyFile(scenes[0].videoPath, outputPath);
      return;
    }
    
    // Create concat file list
    const concatListPath = path.join(
      config.OUTPUT_DIR,
      'temp',
      `concat_${Date.now()}.txt`
    );
    
    const fileList = scenes.map(scene => 
      `file '${path.resolve(scene.videoPath)}'`
    ).join('\n');
    
    await fs.writeFile(concatListPath, fileList);
    
    // Simple concatenation (transitions would require complex filter_complex)
    const ffmpegCmd = `${config.FFMPEG_PATH} -f concat -safe 0 -i "${concatListPath}" ` +
      `-c copy -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
    // Clean up concat file
    await fs.unlink(concatListPath).catch(() => {});
    
  } catch (error) {
    throw new Error(`Failed to concatenate videos: ${error.message}`);
  }
};

/**
 * Add background music to video
 * @param {string} videoPath - Path to video file
 * @param {string} musicPath - Path to music file
 * @param {string} outputPath - Output path
 */
const addBackgroundMusic = async (videoPath, musicPath, outputPath) => {
  try {
    const videoDuration = await getMediaDuration(videoPath);
    
    // Mix video audio with background music
    // Video audio at full volume, music at reduced volume
    const musicVolume = config.DEFAULT_MUSIC_VOLUME;
    const voiceVolume = config.VOICE_VOLUME;
    
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${videoPath}" -i "${musicPath}" ` +
      `-filter_complex "` +
      `[0:a]volume=${voiceVolume}[a0];` +
      `[1:a]volume=${musicVolume},aloop=loop=-1:size=2e+09,atrim=0:${videoDuration},afade=t=out:st=${Math.max(0, videoDuration - 3)}:d=3[a1];` +
      `[a0][a1]amix=inputs=2:duration=first[aout]" ` +
      `-map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k ` +
      `-y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
  } catch (error) {
    throw new Error(`Failed to add background music: ${error.message}`);
  }
};

/**
 * Get media file duration using FFprobe
 * @param {string} mediaPath - Path to media file
 * @returns {Promise<number>} - Duration in seconds
 */
const getMediaDuration = async (mediaPath) => {
  try {
    const cmd = `${config.FFPROBE_PATH} -v error -show_entries format=duration ` +
      `-of default=noprint_wrappers=1:nokey=1 "${mediaPath}"`;
    
    const output = execSync(cmd, { encoding: 'utf8' });
    return parseFloat(output.trim());
    
  } catch (error) {
    console.error(`Failed to get duration for ${mediaPath}:`, error.message);
    return 0;
  }
};

/**
 * Get media file information
 * @param {string} mediaPath - Path to media file
 * @returns {Promise<Object>} - Media information
 */
const getMediaInfo = async (mediaPath) => {
  try {
    const cmd = `${config.FFPROBE_PATH} -v error -show_format -show_streams ` +
      `-of json "${mediaPath}"`;
    
    const output = execSync(cmd, { encoding: 'utf8' });
    return JSON.parse(output);
    
  } catch (error) {
    console.error(`Failed to get media info:`, error.message);
    return null;
  }
};

/**
 * Apply video transition effect between two clips
 * @param {string} video1Path - First video path
 * @param {string} video2Path - Second video path
 * @param {string} outputPath - Output path
 * @param {string} transition - Transition type (fade, dissolve, wipe)
 * @param {number} duration - Transition duration in seconds
 */
const applyTransition = async (video1Path, video2Path, outputPath, transition = 'fade', duration = 1) => {
  try {
    let filterComplex;
    
    switch (transition.toLowerCase()) {
      case 'fade':
      case 'dissolve':
        filterComplex = `[0:v][1:v]xfade=transition=fade:duration=${duration}:offset=0[v]`;
        break;
      case 'wipeleft':
        filterComplex = `[0:v][1:v]xfade=transition=wipeleft:duration=${duration}:offset=0[v]`;
        break;
      case 'wiperight':
        filterComplex = `[0:v][1:v]xfade=transition=wiperight:duration=${duration}:offset=0[v]`;
        break;
      default:
        filterComplex = `[0:v][1:v]xfade=transition=fade:duration=${duration}:offset=0[v]`;
    }
    
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${video1Path}" -i "${video2Path}" ` +
      `-filter_complex "${filterComplex}" -map "[v]" -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
  } catch (error) {
    throw new Error(`Failed to apply transition: ${error.message}`);
  }
};

/**
 * Add text overlay to video
 * @param {string} videoPath - Input video path
 * @param {string} outputPath - Output path
 * @param {string} text - Text to overlay
 * @param {Object} options - Text options (position, color, size, etc.)
 */
const addTextOverlay = async (videoPath, outputPath, text, options = {}) => {
  try {
    const {
      position = 'center',
      color = 'white',
      size = 48,
      fontfile = null,
      duration = null
    } = options;
    
    // Calculate position
    let x = '(w-text_w)/2';
    let y = '(h-text_h)/2';
    
    if (position === 'top') {
      y = '50';
    } else if (position === 'bottom') {
      y = 'h-text_h-50';
    }
    
    // Build drawtext filter
    let drawtext = `drawtext=text='${text.replace(/'/g, "\\'")}':` +
      `fontcolor=${color}:fontsize=${size}:x=${x}:y=${y}`;
    
    if (fontfile) {
      drawtext += `:fontfile=${fontfile}`;
    }
    
    if (duration) {
      drawtext += `:enable='between(t,0,${duration})'`;
    }
    
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${videoPath}" ` +
      `-vf "${drawtext}" -c:a copy -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
  } catch (error) {
    throw new Error(`Failed to add text overlay: ${error.message}`);
  }
};

/**
 * Clean up temporary files for a job
 * @param {string} jobId - Job identifier
 */
const cleanupTempFiles = async (jobId) => {
  try {
    const tempDir = path.join(config.OUTPUT_DIR, 'temp');
    const files = await fs.readdir(tempDir);
    
    const jobFiles = files.filter(file => file.startsWith(jobId));
    
    for (const file of jobFiles) {
      await fs.unlink(path.join(tempDir, file)).catch(() => {});
    }
    
    console.log(`   ✓ Cleaned up ${jobFiles.length} temporary files`);
    
  } catch (error) {
    console.error(`   Warning: Failed to cleanup temp files:`, error.message);
  }
};

/**
 * Clean up old output files based on age
 * @param {number} maxAgeHours - Maximum age in hours
 */
const cleanupOldFiles = async (maxAgeHours = config.CLEANUP_AFTER_HOURS) => {
  try {
    const outputDir = config.OUTPUT_DIR;
    const files = await fs.readdir(outputDir);
    
    const now = Date.now();
    const maxAge = maxAgeHours * 60 * 60 * 1000;
    
    let cleaned = 0;
    
    for (const file of files) {
      const filePath = path.join(outputDir, file);
      const stats = await fs.stat(filePath);
      
      if (stats.isFile() && (now - stats.mtimeMs > maxAge)) {
        await fs.unlink(filePath);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      console.log(`   ✓ Cleaned up ${cleaned} old output files`);
    }
    
  } catch (error) {
    console.error(`   Warning: Failed to cleanup old files:`, error.message);
  }
};

/**
 * Extract thumbnail from video
 * @param {string} videoPath - Video path
 * @param {string} outputPath - Thumbnail output path
 * @param {number} timestamp - Timestamp in seconds
 */
const extractThumbnail = async (videoPath, outputPath, timestamp = 1) => {
  try {
    const ffmpegCmd = `${config.FFMPEG_PATH} -i "${videoPath}" -ss ${timestamp} ` +
      `-vframes 1 -q:v 2 -y "${outputPath}"`;
    
    execSync(ffmpegCmd, { stdio: 'ignore' });
    
  } catch (error) {
    throw new Error(`Failed to extract thumbnail: ${error.message}`);
  }
};

module.exports = {
  mergeMedia,
  mergeVideoWithVoice,
  concatenateVideos,
  addBackgroundMusic,
  getMediaDuration,
  getMediaInfo,
  applyTransition,
  addTextOverlay,
  cleanupTempFiles,
  cleanupOldFiles,
  extractThumbnail
};