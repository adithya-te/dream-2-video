# 🎬 Dream2Video - AI-Powered Video Generation

Transform text scripts into fully-produced videos with AI-generated visuals, voices, and music.

## ✨ Features

- 🎥 **AI Video Generation** - Google Gemini Veo 3 creates stunning video scenes
- 🎤 **Voice Synthesis** - ElevenLabs generates natural-sounding dialog
- 🎵 **Background Music** - Suno AI creates mood-appropriate soundtracks
- 🔄 **Automated Merging** - FFmpeg combines all elements seamlessly
- 🎨 **Multiple Styles** - Realistic, animated, cartoon, anime, and 3D
- 📱 **Responsive UI** - Beautiful React interface with Tailwind CSS
- 🐳 **Docker Ready** - Easy deployment with Docker/Docker Compose

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ and npm
- FFmpeg installed on your system
- API keys for:
  - [Google Gemini](https://makersuite.google.com/app/apikey)
  - [ElevenLabs](https://elevenlabs.io/)
  - [Suno AI](https://suno.ai/)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/dream2video.git
cd dream2video
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env and add your API keys
```

3. **Install dependencies**
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

4. **Start the application**

**Option A: Development Mode**
```bash
# Terminal 1 - Start backend
cd backend
npm run dev

# Terminal 2 - Start frontend
cd frontend
npm start
```

**Option B: Docker**
```bash
docker-compose up --build
```

5. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000