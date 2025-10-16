import { SessionState } from '../types/voice.types';

interface StateIndicatorProps {
  state: SessionState;
}

export function StateIndicator({ state }: StateIndicatorProps) {
  const stateConfig: Record<SessionState, { label: string; color: string; icon: string }> = {
    idle: { label: 'Idle', color: 'bg-gray-500', icon: '⚪' },
    greeting: { label: 'Greeting', color: 'bg-blue-500', icon: '👋' },
    collecting_product: { label: 'Collecting Product', color: 'bg-purple-500', icon: '📦' },
    collecting_issue: { label: 'Collecting Issue', color: 'bg-yellow-500', icon: '❓' },
    collecting_urgency: { label: 'Collecting Urgency', color: 'bg-orange-500', icon: '⚡' },
    confirming: { label: 'Confirming', color: 'bg-green-500', icon: '✓' },
    complete: { label: 'Complete', color: 'bg-emerald-500', icon: '✅' },
    listening: { label: 'Listening', color: 'bg-blue-600 animate-pulse', icon: '🎤' },
    processing: { label: 'Processing', color: 'bg-indigo-600 animate-pulse', icon: '⚙️' },
    speaking: { label: 'Speaking', color: 'bg-purple-600', icon: '🔊' },
    error: { label: 'Error', color: 'bg-red-500', icon: '❌' }
  };

  const config = stateConfig[state] || stateConfig.idle;

  return (
    <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-slate-800 border border-slate-700">
      <div className={`w-3 h-3 rounded-full ${config.color}`}></div>
      <span className="text-white font-medium">{config.icon} {config.label}</span>
    </div>
  );
}

