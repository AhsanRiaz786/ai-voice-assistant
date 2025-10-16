import { useState, useCallback, useRef, useEffect } from 'react';
import { SessionState, VoiceContext } from '../types/voice.types';

export function useVoiceSession() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [state, setState] = useState<SessionState>('idle');
  const [context, setContext] = useState<VoiceContext>({
    product: null,
    issue: null,
    urgency: null,
    ticketId: null
  });
  const [latency, setLatency] = useState<number>(0);
  const [transcript, setTranscript] = useState<string>('');
  const [response, setResponse] = useState<string>('');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const speechEndTimeRef = useRef<number>(0);

  const startSession = useCallback(async () => {
    try {
      console.log('🔄 Creating new session...');
      
      // Create session
      const res = await fetch('/api/voice/session', { method: 'POST' });
      const data = await res.json();
      
      console.log('✅ Session created:', data);
      setSessionId(data.sessionId);

      // Connect WebSocket
      const wsUrl = data.wsUrl.replace('ws://localhost:3001', 'ws://localhost:3001');
      console.log('🔌 Connecting to WebSocket:', wsUrl);
      
      const websocket = new WebSocket(wsUrl);

      websocket.onopen = () => {
        console.log('✅ WebSocket connected! State:', websocket.readyState);
        setIsConnected(true);
        setState('greeting');
      };

      websocket.onmessage = (event) => {
        console.log('📨 WebSocket message received:', event.data);
        const message = JSON.parse(event.data);
        handleMessage(message);
      };

      websocket.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setState('error');
      };

      websocket.onclose = () => {
        console.log('🔴 WebSocket closed');
        setIsConnected(false);
        setState('idle');
      };

      setWs(websocket);
      console.log('📝 WebSocket object stored in state');
    } catch (error) {
      console.error('❌ Failed to start session:', error);
      setState('error');
    }
  }, []);

  const handleMessage = useCallback((message: any) => {
    switch (message.type) {
      case 'greeting':
        console.log('👋 Received greeting from server');
        setResponse(message.data.text);
        setState('speaking');
        setContext(prev => ({ ...prev })); // Keep context clean
        
        // Speak the greeting and auto-enable listening after
        speakText(message.data.text, () => {
          console.log('✅ Greeting finished, ready for user input');
          setState(message.data.state || 'collecting_product');
        });
        break;

      case 'transcript':
        setTranscript(message.data.text);
        break;

      case 'response':
        setResponse(message.data.text);
        setState('speaking');
        setContext(message.data.context || context);
        
        // Speak the response and auto-enable listening after
        speakText(message.data.text, () => {
          console.log('✅ Response finished, ready for user input');
          setState(message.data.state || 'idle');
        });
        break;

      case 'metrics':
        setLatency(message.data.total || 0);
        
        // Log metrics to backend
        if (sessionId) {
          fetch('/api/voice/metrics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessionId,
              speechEndTime: speechEndTimeRef.current,
              responseStartTime: Date.now(),
              latencyMs: message.data.total,
              processingSteps: {
                stt: message.data.stt || 0,
                llm: message.data.llm || 0,
                tts: message.data.tts || 0
              }
            })
          }).catch(err => console.error('Failed to log metrics:', err));
        }
        break;

      case 'error':
        console.error('Server error:', message.data);
        setState('error');
        break;
    }
  }, [sessionId, context]);

  const sendTranscript = useCallback((text: string) => {
    console.log('📡 sendTranscript called', { 
      hasWs: !!ws, 
      wsState: ws?.readyState, 
      text,
      isOpen: ws?.readyState === WebSocket.OPEN 
    });
    
    if (!ws) {
      console.error('❌ No WebSocket connection');
      return;
    }
    
    if (ws.readyState !== WebSocket.OPEN) {
      console.error('❌ WebSocket not open. State:', ws.readyState);
      return;
    }
    
    if (!text.trim()) {
      console.warn('⚠️ Empty transcript, not sending');
      return;
    }
    
    speechEndTimeRef.current = Date.now();
    setState('processing');
    
    const message = JSON.stringify({
      type: 'transcript',
      data: { text }
    });
    
    console.log('✅ Sending to WebSocket:', message);
    ws.send(message);
  }, [ws, setState]);

  const endSession = useCallback(() => {
    if (ws) {
      ws.close();
    }
    setSessionId(null);
    setWs(null);
    setState('idle');
    setContext({
      product: null,
      issue: null,
      urgency: null,
      ticketId: null
    });
  }, [ws]);

  useEffect(() => {
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [ws]);

  return {
    sessionId,
    state,
    setState,
    context,
    latency,
    transcript,
    response,
    isConnected,
    startSession,
    sendTranscript,
    endSession
  };
}

// Text-to-Speech using Web Speech API
function speakText(text: string, onEnd?: () => void) {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Use a natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Samantha'));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    // Call callback when finished speaking
    if (onEnd) {
      utterance.onend = () => {
        console.log('🔊 Speech synthesis finished');
        onEnd();
      };
    }

    console.log('🔊 Speaking:', text);
    window.speechSynthesis.speak(utterance);
  }
}

