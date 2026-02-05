const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const config = require('../config');

// Free stock video sources (no API key needed)
const getStockVideo = async (params) => {
  const { description, duration, sceneIndex, jobId } = params;
  
  console.log(`   Using free stock video library...`);
  
  // Map descriptions to real videos
  const videoMap = {
    'eagle': 'https://media.pexels.com/videos/2144267/pexels-2144267.mp4',
    'bird': 'https://media.pexels.com/videos/3662880/pexels-3662880.mp4',
    'flying': 'https://media.pexels.com/videos/3662880/pexels-3662880.mp4',
    'sky': 'https://media.pexels.com/videos/3662880/pexels-3662880.mp4',
    'mountain': 'https://media.pexels.com/videos/2250882/pexels-2250882.mp4',
    'forest': 'https://media.pexels.com/videos/1093662/pexels-1093662.mp4',
    'nature': 'https://media.pexels.com/videos/1093662/pexels-1093662.mp4',
    'water': 'https://media.pexels.com/videos/1093589/pexels-1093589.mp4',
    'ocean': 'https://media.pexels.com/videos/1093589/pexels-1093589.mp4',
    'sunrise': 'https://media.pexels.com/videos/3664116/pexels-3664116.mp4',
    'sunset': 'https://media.pexels.com/videos/3664116/pexels-3664116.mp4',
  };
  
  // Find matching video
  let videoUrl = 'https://media.pexels.com/videos/3662880/pexels-3662880.mp4'; // default
  
  for (const [keyword, url] of Object.entries(videoMap)) {
    if (description.toLowerCase().includes(keyword)) {
      videoUrl = url;
      break;
    }
  }
  
  console.log(`   Downloading stock video...`);
  
  const response = await axios.get(videoUrl, {
    responseType: 'arraybuffer',
    timeout: 60000
  });
  
  const outputPath = path.join(config.OUTPUT_DIR, 'temp', `${jobId}_scene_${sceneIndex}.mp4`);
  await fs.writeFile(outputPath, response.data);
  
  console.log(`   Stock video downloaded successfully!`);
  return outputPath;
};

module.exports = { getStockVideo };