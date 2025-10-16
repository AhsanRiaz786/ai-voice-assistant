interface LatencyCounterProps {
  latency: number;
}

export function LatencyCounter({ latency }: LatencyCounterProps) {
  const getLatencyColor = (ms: number) => {
    if (ms === 0) return 'text-gray-400';
    if (ms < 300) return 'text-green-400';
    if (ms < 500) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getLatencyLabel = (ms: number) => {
    if (ms === 0) return 'No data';
    if (ms < 300) return 'Excellent';
    if (ms < 500) return 'Good';
    return 'Slow';
  };

  return (
    <div className="flex items-center gap-4 px-6 py-3 rounded-lg bg-slate-800 border border-slate-700">
      <div className="text-slate-400 text-sm font-medium">Latency:</div>
      <div className={`text-2xl font-bold ${getLatencyColor(latency)}`}>
        {latency}ms
      </div>
      <div className={`text-sm ${getLatencyColor(latency)}`}>
        {getLatencyLabel(latency)}
      </div>
      {latency > 0 && latency < 500 && (
        <div className="text-green-400 text-sm">✓ Target met</div>
      )}
    </div>
  );
}

