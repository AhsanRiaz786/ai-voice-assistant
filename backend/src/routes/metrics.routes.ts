import { Router } from 'express';

interface MetricData {
  sessionId: string;
  speechEndTime: number;
  responseStartTime: number;
  latencyMs: number;
  processingSteps: {
    stt: number;
    llm: number;
    tts: number;
  };
}

// In-memory storage for metrics (in production, use a database)
const metricsStore: MetricData[] = [];

export function createMetricsRoutes(): Router {
  const router = Router();

  // Log latency measurements
  router.post('/', (req, res) => {
    try {
      const metricData: MetricData = req.body;
      
      if (!metricData.sessionId || !metricData.latencyMs) {
        return res.status(400).json({ error: 'Invalid metric data' });
      }

      metricsStore.push({
        ...metricData,
        speechEndTime: metricData.speechEndTime || Date.now(),
        responseStartTime: metricData.responseStartTime || Date.now()
      });

      // Keep only last 1000 metrics
      if (metricsStore.length > 1000) {
        metricsStore.shift();
      }

      res.json({ success: true, metricsCount: metricsStore.length });
    } catch (error) {
      console.error('Error logging metrics:', error);
      res.status(500).json({ error: 'Failed to log metrics' });
    }
  });

  // Get metrics summary
  router.get('/summary', (req, res) => {
    try {
      if (metricsStore.length === 0) {
        return res.json({
          totalSessions: 0,
          avgLatency: 0,
          maxLatency: 0,
          minLatency: 0
        });
      }

      const latencies = metricsStore.map(m => m.latencyMs);
      const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
      const maxLatency = Math.max(...latencies);
      const minLatency = Math.min(...latencies);

      res.json({
        totalSessions: new Set(metricsStore.map(m => m.sessionId)).size,
        avgLatency: Math.round(avgLatency),
        maxLatency,
        minLatency,
        sampleSize: metricsStore.length
      });
    } catch (error) {
      console.error('Error getting metrics summary:', error);
      res.status(500).json({ error: 'Failed to get metrics' });
    }
  });

  return router;
}

