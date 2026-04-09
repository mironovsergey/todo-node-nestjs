import * as crypto from 'crypto';

const MULTIPLIERS = { s: 1, m: 60, h: 3600, d: 86400 } as const;

type TimeUnit = keyof typeof MULTIPLIERS;

const isTimeUnit = (value: string): value is TimeUnit => {
  return value in MULTIPLIERS;
};

export const parseTimeToSeconds = (time: string): number => {
  const match = time.match(/^(\d+)([smhd])$/);

  if (!match?.[1] || !match[2]) {
    throw new Error(`Invalid time format: "${time}". Expected: <number><s|m|h|d>`);
  }

  const unit = match[2];

  if (!isTimeUnit(unit)) {
    throw new Error(`Invalid time unit: "${unit}". Expected: s, m, h, d`);
  }

  const value = parseInt(match[1], 10);

  return value * MULTIPLIERS[unit];
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const getExpirationDate = (seconds: number): Date => {
  return new Date(Date.now() + seconds * 1000);
};
