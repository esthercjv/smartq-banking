// Wait-time model used by the Wait Time Prediction screen.
// Trained offline on the public SIMULATED Smart Queue Wait-Time dataset
// (bank_branch, Monday to Friday, 57,373 rows, 80/20 split, random_state=42);
// linear regression; features queue_length, arrival_hour, peak_hour.
// Peak hours follow isPeakHour below: 09:00-11:59 and 14:00-16:59.
// Numbers are copied exactly from ml/smartqueue/ml_output_smartqueue/formula.json;
// nothing here retrains or fetches anything.
export const WAIT_MODEL = {
  name: 'Linear Regression',
  featureNames: ['queue_length', 'arrival_hour', 'peak_hour'],
  intercept: 1.881486828662795,
  coefficients: [
    1.4669640345446529,
    -0.04994961652245769,
    -1.1957912144497391,
  ],
  trainedOnRows: 45898,
  totalValidRows: 57373,
  seed: 42,
  metrics: {
    testMae: 1.334,
    testRmse: 2.6616,
    testR2: 0.9503,
    baselineTestMae: 6.7979,
    baselineTestRmse: 11.9369,
    cvMaeMean: 1.336,
    cvMaeStd: 0.027,
    precisionMarginMinutes: 2.6616,
    marginCoveragePct: 86.49,
  },
} as const;

export function isPeakHour(hour: number): boolean {
  const h = Math.floor(hour);
  return (h >= 9 && h <= 11) || (h >= 14 && h <= 16);
}

// Returns the unrounded prediction in minutes.
export function predictWaitMinutes(queueLength: number, hour: number): number {
  const q = Math.max(0, queueLength);
  const h = Math.min(23, Math.max(0, Math.floor(hour)));
  const [cQueue, cHour, cPeak] = WAIT_MODEL.coefficients;
  return (
    WAIT_MODEL.intercept +
    cQueue * q +
    cHour * h +
    cPeak * (isPeakHour(h) ? 1 : 0)
  );
}
