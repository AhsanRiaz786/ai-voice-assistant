import { useEffect, useRef, useCallback } from 'react';
import { useVoiceSession } from '../hooks/useVoiceSession';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { WaveformVisualizer } from './WaveformVisualizer';
import { StateIndicator } from './StateIndicator';
import { LatencyCounter } from './LatencyCounter';

export function VoiceAssistant() {
  const {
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
  } = useVoiceSession();

  const { isListening, interimTranscript, error: speechError, startListening, stopListening } = useSpeechRecognition(
    (finalTranscript) => {
      console.log('📤 Sending transcript to backend:', finalTranscript);
      sendTranscript(finalTranscript);
    }
  );

  const isSpacePressed = useRef(false);

  // Start listening (create session if needed)
  const handleStartListening = useCallback(() => {
    console.log('🎯 handleStartListening called', { sessionId, isListening, isConnected, state });
    
    // Don't allow listening while bot is speaking
    if (state === 'speaking') {
      console.log('⚠️ Bot is speaking, cannot start listening');
      return;
    }
    
    if (isListening) {
      console.log('⚠️ Already listening, ignoring');
      return; // Prevent multiple starts
    }
    
    if (!sessionId) {
      console.log('🔄 No session, creating new session...');
      startSession();
      // Don't start listening yet - wait for greeting to finish
      console.log('⏳ Waiting for greeting before allowing user input');
    } else {
      console.log('✅ Session exists, starting listening immediately');
      setState('listening');
      startListening();
    }
  }, [sessionId, isListening, isConnected, state, startSession, setState, startListening]);

  // Stop listening
  const handleStopListening = useCallback(() => {
    console.log('🛑 handleStopListening called', { isListening });
    if (isListening) {
      stopListening();
      setState('processing');
    }
  }, [isListening, stopListening, setState]);

  // Keyboard shortcut: Hold Spacebar to speak, release to stop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      console.log('⌨️ KeyDown:', e.code, 'Repeat:', e.repeat, 'SpacePressed:', isSpacePressed.current);
      
      // Only trigger on spacebar and prevent repeats
      if (e.code === 'Space' && !e.repeat && !isSpacePressed.current) {
        e.preventDefault();
        console.log('✅ SPACEBAR DOWN - Starting listening');
        isSpacePressed.current = true;
        handleStartListening();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      console.log('⌨️ KeyUp:', e.code, 'SpacePressed:', isSpacePressed.current);
      
      if (e.code === 'Space' && isSpacePressed.current) {
        e.preventDefault();
        console.log('✅ SPACEBAR UP - Stopping listening');
        isSpacePressed.current = false;
        handleStopListening();
      }
    };

    console.log('📌 Adding keyboard event listeners');
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      console.log('🗑️ Removing keyboard event listeners');
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleStartListening, handleStopListening]);

  // Update state when listening changes
  useEffect(() => {
    if (isListening) {
      setState('listening');
    }
  }, [isListening, setState]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-8">
      <div className="w-full max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">Voice AI Assistant</h1>
          <p className="text-slate-400">Support ticket creation through voice</p>
        </div>

        {/* Status Indicators */}
        <div className="flex justify-center gap-6">
          <StateIndicator state={state} />
          <LatencyCounter latency={latency} />
        </div>

        {/* Waveform Visualizer */}
        <WaveformVisualizer isActive={isListening || state === 'processing' || state === 'speaking'} />

        {/* Error Display */}
        {speechError && (
          <div className="bg-red-900/30 border border-red-500/50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">❌</span>
              <div className="flex-1">
                <p className="text-red-400 font-semibold">Speech Recognition Error</p>
                <p className="text-red-300 text-sm mt-1">{speechError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Transcript Display */}
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 min-h-[120px]">
          <div className="space-y-3">
            {transcript && (
              <div className="text-slate-300">
                <span className="text-blue-400 font-semibold">You: </span>
                {transcript}
              </div>
            )}
            {interimTranscript && (
              <div className="text-slate-500 italic">
                <span className="text-blue-300 font-semibold">Listening: </span>
                {interimTranscript}
              </div>
            )}
            {response && (
              <div className="text-slate-200">
                <span className="text-purple-400 font-semibold">Assistant: </span>
                {response}
              </div>
            )}
            {!transcript && !interimTranscript && !response && (
              <div className="text-slate-500 text-center">
                <p>Press spacebar or click the microphone to start speaking</p>
              </div>
            )}
          </div>
        </div>

        {/* Context Display */}
        {context.product || context.issue || context.urgency ? (
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <h3 className="text-white font-semibold mb-3">Ticket Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-400">Product:</span>
                <span className="text-white ml-2">{context.product || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400">Urgency:</span>
                <span className={`ml-2 ${
                  context.urgency === 'high' ? 'text-red-400' :
                  context.urgency === 'medium' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {context.urgency || '-'}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">Issue:</span>
                <span className="text-white ml-2">{context.issue || '-'}</span>
              </div>
              {context.ticketId && (
                <div className="col-span-2">
                  <span className="text-slate-400">Ticket ID:</span>
                  <span className="text-purple-400 ml-2 font-mono">{context.ticketId}</span>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Control Buttons */}
        <div className="flex justify-center gap-4">
          {!sessionId ? (
            <button
              onClick={handleStartListening}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full transition-colors"
            >
              Start Voice Chat
            </button>
          ) : (
            <>
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleStartListening();
                }}
                onMouseUp={(e) => {
                  e.preventDefault();
                  handleStopListening();
                }}
                onMouseLeave={() => {
                  // If mouse leaves while pressed, stop listening
                  if (isListening) {
                    handleStopListening();
                  }
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleStartListening();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleStopListening();
                }}
                disabled={state === 'processing' || state === 'speaking'}
                className={`px-8 py-4 font-semibold rounded-full transition-all select-none ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                    : state === 'speaking'
                    ? 'bg-purple-600 text-white cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isListening ? '🎤 Listening... (Release)' : 
                 state === 'speaking' ? '🔊 AI Speaking...' : 
                 '🎤 Hold to Speak'}
              </button>

              <button
                onClick={endSession}
                className="px-6 py-4 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-full transition-colors"
              >
                End Session
              </button>
            </>
          )}
        </div>

        {/* Connection Status */}
        <div className="text-center">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
            isConnected ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
          }`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
            {isConnected ? 'Connected' : 'Disconnected'}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-center text-slate-400 text-sm">
          <p>🎤 <strong>Hold</strong> the microphone button or spacebar to speak, <strong>release</strong> to send</p>
          <p className="mt-1">The assistant will guide you through creating a support ticket</p>
        </div>
      </div>
    </div>
  );
}

