# Quick Setup Guide

## Prerequisites Check

Before starting, ensure you have:
- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Modern browser (Chrome or Edge recommended)
- [ ] Google Gemini API key

## Step-by-Step Setup

### 1. Get Gemini API Key (2 minutes)

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIza...`)

### 2. Backend Setup (3 minutes)

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file
echo 'PORT=3000
WS_PORT=3001
GEMINI_API_KEY=your_api_key_here
JWT_SECRET=my-secret-key-12345
NODE_ENV=development' > .env

# Replace with your actual API key
nano .env  # or use any text editor

# Start backend
npm run dev
```

Expected output:
```
🚀 HTTP Server running on port 3000
🔌 WebSocket Server running on port 3001
```

### 3. Frontend Setup (2 minutes)

Open a **new terminal** window:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start frontend
npm run dev
```

Expected output:
```
  VITE v5.0.0  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 4. Test the Application (1 minute)

1. Open browser to `http://localhost:5173`
2. Click "Start Voice Chat"
3. Allow microphone when prompted
4. Wait for AI greeting
5. Press and hold spacebar (or click mic button)
6. Say "mobile app" when asked about product
7. Continue conversation to create ticket

### Troubleshooting

#### Backend won't start
- Check if port 3000/3001 are available: `lsof -i :3000`
- Verify .env file exists: `ls -la backend/.env`
- Check Gemini API key is valid

#### Frontend won't start
- Check if port 5173 is available: `lsof -i :5173`
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`

#### Microphone not working
- Use Chrome or Edge browser
- Check browser permissions (Settings → Privacy → Microphone)
- Ensure microphone is not muted
- Check browser console for errors (F12)

#### WebSocket connection fails
- Verify backend is running (check terminal)
- Check both servers are on correct ports
- Disable browser extensions that might block WebSocket

## Quick Commands

```bash
# Check if everything is running
curl http://localhost:3000/health  # Backend health
curl http://localhost:5173         # Frontend

# View backend logs
cd backend && npm run dev

# View metrics
curl http://localhost:3000/api/voice/metrics/summary

# Stop servers
# Press Ctrl+C in each terminal
```

## Next Steps

1. Read the main [README.md](README.md) for full documentation
2. Try the example conversation flow
3. Check the latency metrics
4. Explore the API endpoints

## Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Review browser console (F12 → Console)
3. Check backend terminal for error logs
4. Ensure all prerequisites are met

