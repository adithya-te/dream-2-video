const axios = require('axios');
require('dotenv').config();

const testApis = async () => {
  console.log('\n🔍 Testing API Keys...\n');

  // Test Replicate
  console.log('1. Testing Replicate...');
  try {
    const res = await axios.get('https://api.replicate.com/v1/account', {
      headers: { 'Authorization': `Token ${process.env.REPLICATE_API_KEY}` },
      timeout: 5000
    });
    console.log('   ✓ Replicate: Valid');
  } catch (err) {
    console.log(`   ✗ Replicate: ${err.response?.status} - ${err.message}`);
  }

  // Test Stability AI
  console.log('2. Testing Stability AI...');
  try {
    const res = await axios.get('https://api.stability.ai/v1/account/info', {
      headers: { 'Authorization': `Bearer ${process.env.STABILITY_API_KEY}` },
      timeout: 5000
    });
    console.log('   ✓ Stability AI: Valid');
  } catch (err) {
    console.log(`   ✗ Stability AI: ${err.response?.status} - ${err.message}`);
  }

  // Test HuggingFace
  console.log('3. Testing HuggingFace...');
  try {
    const res = await axios.get('https://huggingface.co/api/whoami', {
      headers: { 'Authorization': `Bearer ${process.env.HUGGINGFACE_TOKEN}` },
      timeout: 5000
    });
    console.log('   ✓ HuggingFace: Valid');
  } catch (err) {
    console.log(`   ✗ HuggingFace: ${err.response?.status} - ${err.message}`);
  }

  // Test ElevenLabs
  console.log('4. Testing ElevenLabs...');
  try {
    const res = await axios.get('https://api.elevenlabs.io/v1/user', {
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
      timeout: 5000
    });
    console.log('   ✓ ElevenLabs: Valid');
  } catch (err) {
    console.log(`   ✗ ElevenLabs: ${err.response?.status} - ${err.message}`);
  }

  // Test Suno
  console.log('5. Testing Suno...');
  try {
    const res = await axios.post('https://api.sunoapi.net/api/generate', 
      { prompt: 'test' },
      {
        headers: { 'Authorization': `Bearer ${process.env.SUNO_API_KEY}` },
        timeout: 5000
      }
    );
    console.log('   ✓ Suno: Valid');
  } catch (err) {
    console.log(`   ✗ Suno: ${err.response?.status} - ${err.message}`);
  }
};

testApis();