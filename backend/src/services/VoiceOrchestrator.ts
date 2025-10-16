import { VoiceSession, ProcessingMetrics } from '../types/session.types';
import { GeminiLLMService } from './LLMService';
import { v4 as uuidv4 } from 'uuid';

export class VoiceOrchestrator {
  private llmService: GeminiLLMService;
  private sessions: Map<string, VoiceSession>;

  constructor(geminiApiKey: string) {
    this.llmService = new GeminiLLMService(geminiApiKey);
    this.sessions = new Map();
  }

  createSession(): VoiceSession {
    const session: VoiceSession = {
      sessionId: uuidv4(),
      state: 'greeting',
      context: {
        product: null,
        issue: null,
        urgency: null,
        ticketId: null
      },
      metrics: {
        turnCount: 0,
        avgLatency: 0,
        errors: []
      },
      createdAt: Date.now()
    };

    this.sessions.set(session.sessionId, session);
    return session;
  }

  getSession(sessionId: string): VoiceSession | undefined {
    return this.sessions.get(sessionId);
  }

  async processTranscript(
    sessionId: string,
    transcript: string
  ): Promise<{
    transcript: string;
    response: string;
    state: string;
    context: any;
    metrics: ProcessingMetrics;
  }> {
    const startTime = Date.now();
    const session = this.sessions.get(sessionId);

    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // STT is handled in the frontend (browser-native or Deepgram)
    const sttLatency = 0; // Already transcribed

    // LLM - Intent processing with Gemini
    const llmStart = Date.now();
    const { response, newState, extractedData } = await this.llmService.processIntent(
      transcript, 
      session
    );
    const llmLatency = Date.now() - llmStart;

    // Update session state
    this.updateSession(sessionId, newState, extractedData);

    // TTS will be handled by frontend (browser-native Web Speech API)
    const ttsLatency = 0; // Will be done in browser

    const totalLatency = Date.now() - startTime;

    // Update metrics
    session.metrics.turnCount++;
    session.metrics.avgLatency = 
      (session.metrics.avgLatency * (session.metrics.turnCount - 1) + totalLatency) / 
      session.metrics.turnCount;

    return {
      transcript,
      response,
      state: session.state,
      context: session.context,
      metrics: {
        stt: sttLatency,
        llm: llmLatency,
        tts: ttsLatency,
        total: totalLatency
      }
    };
  }

  private updateSession(sessionId: string, newState: any, extractedData: any): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Update state
    session.state = newState;

    // Update context with extracted data
    if (extractedData) {
      if (extractedData.product) {
        session.context.product = extractedData.product;
      }
      if (extractedData.issue) {
        session.context.issue = extractedData.issue;
      }
      if (extractedData.urgency) {
        session.context.urgency = extractedData.urgency;
      }
      if (extractedData.ticketId) {
        session.context.ticketId = extractedData.ticketId;
      }
    }
  }

  deleteSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  // Cleanup old sessions (older than 1 hour)
  cleanupOldSessions(): void {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.createdAt < oneHourAgo) {
        this.sessions.delete(sessionId);
      }
    }
  }
}

