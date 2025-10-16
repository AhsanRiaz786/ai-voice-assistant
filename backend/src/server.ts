import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createVoiceRoutes } from './routes/voice.routes';
import { createMetricsRoutes } from './routes/metrics.routes';
import { VoiceOrchestrator } from './services/VoiceOrchestrator';
import { Server as HTTPServer } from 'http';
import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const WS_PORT = process.env.WS_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Voice Orchestrator
const geminiApiKey = process.env.GEMINI_API_KEY;
if (!geminiApiKey) {
  console.error('GEMINI_API_KEY is required in environment variables');
  process.exit(1);
}

const orchestrator = new VoiceOrchestrator(geminiApiKey);

// Routes
app.use('/api/voice', createVoiceRoutes(orchestrator));
app.use('/api/voice/metrics', createMetricsRoutes());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Start HTTP server
const httpServer = app.listen(PORT, () => {
  console.log(`🚀 HTTP Server running on port ${PORT}`);
});

// WebSocket Server for real-time voice streaming
const wss = new WebSocketServer({ port: Number(WS_PORT) });

wss.on('connection', (ws, req) => {
  console.log('New WebSocket connection');

  // Extract session ID from URL
  const urlParts = req.url?.split('/');
  const sessionId = urlParts?.[urlParts.length - 1];

  if (!sessionId) {
    ws.close(1008, 'Session ID required');
    return;
  }

  // Verify session exists
  const session = orchestrator.getSession(sessionId);
  if (!session) {
    ws.close(1008, 'Invalid session');
    return;
  }

  console.log(`WebSocket connected for session: ${sessionId}`);

  // Send initial greeting (hardcoded, no LLM call needed)
  setTimeout(() => {
    console.log('📢 Sending greeting to client');
    
    ws.send(JSON.stringify({
      type: 'greeting',
      data: { 
        text: "Hi, I'm your support assistant. What product are you calling about today?",
        state: 'collecting_product'
      }
    }));
  }, 100);

  ws.on('message', async (data: Buffer) => {
    try {
      // Parse message
      const message = JSON.parse(data.toString());

      if (message.type === 'transcript') {
        // Process the transcript
        const transcript = message.data.text;
        
        const result = await orchestrator.processTranscript(sessionId, transcript);

        // Send transcript confirmation
        ws.send(JSON.stringify({
          type: 'transcript',
          data: { text: result.transcript }
        }));

        // Send AI response
        ws.send(JSON.stringify({
          type: 'response',
          data: { 
            text: result.response,
            state: result.state,
            context: result.context
          }
        }));

        // Send metrics
        ws.send(JSON.stringify({
          type: 'metrics',
          data: result.metrics
        }));
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: 'Failed to process message' }
      }));
    }
  });

  ws.on('close', () => {
    console.log(`WebSocket closed for session: ${sessionId}`);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

console.log(`🔌 WebSocket Server running on port ${WS_PORT}`);

// Cleanup old sessions every 10 minutes
setInterval(() => {
  orchestrator.cleanupOldSessions();
}, 10 * 60 * 1000);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  httpServer.close(() => {
    wss.close(() => {
      process.exit(0);
    });
  });
});

