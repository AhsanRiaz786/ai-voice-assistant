import { Router } from 'express';
import { VoiceOrchestrator } from '../services/VoiceOrchestrator';
import jwt from 'jsonwebtoken';

export function createVoiceRoutes(orchestrator: VoiceOrchestrator): Router {
  const router = Router();

  // Initialize a voice session
  router.post('/session', (req, res) => {
    try {
      const session = orchestrator.createSession();
      
      // Generate JWT token for WebSocket authentication
      const token = jwt.sign(
        { sessionId: session.sessionId },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: '1h' }
      );

      const wsUrl = process.env.WS_URL || `ws://localhost:${process.env.WS_PORT || 3001}`;

      res.json({
        sessionId: session.sessionId,
        wsUrl: `${wsUrl}/ws/voice/${session.sessionId}`,
        token
      });
    } catch (error) {
      console.error('Error creating session:', error);
      res.status(500).json({ error: 'Failed to create session' });
    }
  });

  // Process transcript (alternative to WebSocket for simple use cases)
  router.post('/process', async (req, res) => {
    try {
      const { sessionId, transcript } = req.body;

      if (!sessionId || !transcript) {
        return res.status(400).json({ error: 'Missing sessionId or transcript' });
      }

      const result = await orchestrator.processTranscript(sessionId, transcript);
      res.json(result);
    } catch (error: any) {
      console.error('Error processing transcript:', error);
      res.status(500).json({ error: error.message || 'Failed to process transcript' });
    }
  });

  return router;
}

