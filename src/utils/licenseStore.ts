import type { TrialDurationDays } from '../data/catalog';

export interface AppLicenseRecord {
  appId: string;
  trialDays: TrialDurationDays;
  activatedAt: number | null;
  /** Simulated ms offset so the creator can preview expiration without waiting days */
  simulatedOffsetMs: number;
  licensed: boolean;
  licenseKey: string | null;
  licensedAt: number | null;
}

export type LicenseStatus = 'unstarted' | 'trial' | 'expired' | 'licensed';

const STORAGE_KEY = 'autoreveal_licenses_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export function loadAllLicenseRecords(): Record<string, AppLicenseRecord> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, AppLicenseRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllLicenseRecords(records: Record<string, AppLicenseRecord>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota restrictions gracefully
  }
}

export function getOrCreateRecord(
  records: Record<string, AppLicenseRecord>,
  appId: string,
  defaultTrialDays: TrialDurationDays,
): AppLicenseRecord {
  const existing = records[appId];
  if (existing) return existing;
  return {
    appId,
    trialDays: defaultTrialDays,
    activatedAt: null,
    simulatedOffsetMs: 0,
    licensed: false,
    licenseKey: null,
    licensedAt: null,
  };
}

export function evaluateLicense(
  record: AppLicenseRecord,
  nowMs: number = Date.now(),
): {
  status: LicenseStatus;
  remainingMs: number;
  totalTrialMs: number;
  progressFraction: number;
} {
  const totalTrialMs = record.trialDays * DAY_MS;

  if (record.licensed) {
    return {
      status: 'licensed',
      remainingMs: Infinity,
      totalTrialMs,
      progressFraction: 1,
    };
  }

  if (!record.activatedAt) {
    return {
      status: 'unstarted',
      remainingMs: totalTrialMs,
      totalTrialMs,
      progressFraction: 1,
    };
  }

  const effectiveNow = nowMs + record.simulatedOffsetMs;
  const elapsed = Math.max(0, effectiveNow - record.activatedAt);
  const remainingMs = Math.max(0, totalTrialMs - elapsed);

  if (remainingMs <= 0) {
    return {
      status: 'expired',
      remainingMs: 0,
      totalTrialMs,
      progressFraction: 0,
    };
  }

  return {
    status: 'trial',
    remainingMs,
    totalTrialMs,
    progressFraction: Math.min(1, remainingMs / totalTrialMs),
  };
}

export function formatRemainingTime(ms: number): {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  compact: string;
} {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(d),
    hours: pad(h),
    minutes: pad(m),
    seconds: pad(s),
    compact: d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}:${pad(m)}:${pad(s)}`,
  };
}

/** Simple deterministic checksum for creator-generated demo license keys */
function computeChecksum(prefix: string, block: string): string {
  const input = `${prefix}-${block}-AUTOREVEAL`;
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  let val = Math.abs(hash);
  for (let i = 0; i < 4; i++) {
    out += chars[val % chars.length];
    val = Math.floor(val / chars.length) + i * 7;
  }
  return out;
}

export function generateLicenseKey(prefix: string): string {
  const cleanPrefix = (prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'APPS').padEnd(4, 'X');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let block = '';
  for (let i = 0; i < 4; i++) {
    block += chars[Math.floor(Math.random() * chars.length)];
  }
  const check = computeChecksum(cleanPrefix, block);
  return `${cleanPrefix}-${block}-${check}`;
}

export function validateLicenseKey(key: string, prefix: string): boolean {
  const normalized = key.trim().toUpperCase();
  const cleanPrefix = (prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'APPS').padEnd(4, 'X');
  // Accept master demo key for easy testing or any valid checksummed key
  if (normalized === `${cleanPrefix}-2026-PRO!` || normalized === `${cleanPrefix}-DEMO-OPEN`) {
    return true;
  }
  const parts = normalized.split('-');
  if (parts.length !== 3) return false;
  const [p, block, check] = parts;
  if (p !== cleanPrefix || block.length !== 4 || check.length !== 4) return false;
  return computeChecksum(p, block) === check;
}
