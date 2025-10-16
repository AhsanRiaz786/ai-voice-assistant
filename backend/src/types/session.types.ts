export type SessionState = 
  | 'greeting' 
  | 'collecting_product' 
  | 'collecting_issue' 
  | 'collecting_urgency' 
  | 'confirming' 
  | 'complete';

export interface VoiceSession {
  sessionId: string;
  state: SessionState;
  context: {
    product: string | null;
    issue: string | null;
    urgency: 'low' | 'medium' | 'high' | null;
    ticketId: string | null;
  };
  metrics: {
    turnCount: number;
    avgLatency: number;
    errors: string[];
  };
  createdAt: number;
}

export interface ProcessingMetrics {
  stt: number;
  llm: number;
  tts: number;
  total: number;
}

export interface LLMResponse {
  response: string;
  newState: SessionState;
  extractedData?: {
    product?: string;
    issue?: string;
    urgency?: 'low' | 'medium' | 'high';
    ticketId?: string;
    confirmed?: boolean;
  };
}

