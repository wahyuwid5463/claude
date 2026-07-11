/**
 * Simple moving average. Returns an array the same length as `values`;
 * entries before the window has filled are `NaN`.
 */
export function sma(values: number[], period: number): number[] {
  if (period <= 0) throw new Error("period must be positive");
  const result = new Array<number>(values.length).fill(NaN);
  let windowSum = 0;

  for (let i = 0; i < values.length; i++) {
    windowSum += values[i];
    if (i >= period) {
      windowSum -= values[i - period];
    }
    if (i >= period - 1) {
      result[i] = windowSum / period;
    }
  }

  return result;
}

/**
 * Exponential moving average, seeded with the SMA of the first `period`
 * values. Returns an array the same length as `values`; entries before
 * the seed point are `NaN`.
 */
export function ema(values: number[], period: number): number[] {
  if (period <= 0) throw new Error("period must be positive");
  const result = new Array<number>(values.length).fill(NaN);
  if (values.length < period) return result;

  const multiplier = 2 / (period + 1);
  const seed = values.slice(0, period).reduce((sum, v) => sum + v, 0) / period;
  result[period - 1] = seed;

  for (let i = period; i < values.length; i++) {
    result[i] = (values[i] - result[i - 1]) * multiplier + result[i - 1];
  }

  return result;
}

/**
 * Relative Strength Index using Wilder's smoothing. Returns an array the
 * same length as `values`; entries before the window has filled are `NaN`.
 */
export function rsi(values: number[], period: number): number[] {
  if (period <= 0) throw new Error("period must be positive");
  const result = new Array<number>(values.length).fill(NaN);
  if (values.length <= period) return result;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    avgGain += Math.max(change, 0);
    avgLoss += Math.max(-change, 0);
  }
  avgGain /= period;
  avgLoss /= period;
  result[period] = computeRsiFromAverages(avgGain, avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result[i] = computeRsiFromAverages(avgGain, avgLoss);
  }

  return result;
}

function computeRsiFromAverages(avgGain: number, avgLoss: number): number {
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** Standard MACD line, signal line, and histogram. */
export function macd(
  values: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
): { macdLine: number[]; signalLine: number[]; histogram: number[] } {
  const fastEma = ema(values, fastPeriod);
  const slowEma = ema(values, slowPeriod);
  const macdLine = values.map((_, i) =>
    Number.isNaN(fastEma[i]) || Number.isNaN(slowEma[i]) ? NaN : fastEma[i] - slowEma[i],
  );

  const macdValuesOnly = macdLine.filter((v) => !Number.isNaN(v));
  const signalStartIndex = macdLine.findIndex((v) => !Number.isNaN(v));
  const signalEma = ema(macdValuesOnly, signalPeriod);

  const signalLine = new Array<number>(values.length).fill(NaN);
  const histogram = new Array<number>(values.length).fill(NaN);
  if (signalStartIndex >= 0) {
    for (let i = 0; i < signalEma.length; i++) {
      const targetIndex = signalStartIndex + i;
      signalLine[targetIndex] = signalEma[i];
      if (!Number.isNaN(signalEma[i])) {
        histogram[targetIndex] = macdLine[targetIndex] - signalEma[i];
      }
    }
  }

  return { macdLine, signalLine, histogram };
}
