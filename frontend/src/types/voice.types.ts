export type SessionState = 
  | 'idle'
  | 'greeting' 
  | 'collecting_product' 
  | 'collecting_issue' 
  | 'collecting_urgency' 
  | 'confirming' 
  | 'complete'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export interface VoiceContext {
  product: string | null;
  issue: string | null;
  urgency: 'low' | 'medium' | 'high' | null;
  ticketId: string | null;
}

export interface ProcessingMetrics {
  stt: number;
  llm: number;
  tts: number;
  total: number;
}

export interface WebSocketMessage {
  type: 'transcript' | 'response' | 'metrics' | 'error';
  data: any;
}

