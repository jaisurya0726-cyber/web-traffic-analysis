import Papa from 'papaparse';
import type { DeviceCategory, PageViewRecord, SessionRecord } from '../types/analytics';

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getField(row: Record<string, unknown>, candidates: string[]): string {
  const normalizedMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) {
    normalizedMap.set(normalizeKey(k), v);
  }
  for (const candidate of candidates) {
    const val = normalizedMap.get(normalizeKey(candidate));
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

function normalizeDevice(raw: string): DeviceCategory {
  const lower = raw.toLowerCase();
  if (lower.includes('mob') || lower.includes('phone') || lower.includes('ios') || lower.includes('android')) {
    return 'Mobile';
  }
  if (lower.includes('tab') || lower.includes('ipad')) {
    return 'Tablet';
  }
  return 'Desktop';
}

function normalizeDate(raw: string): string {
  if (!raw) return '2026-10-01';
  const isoMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '2026-10-01';
}

function parseBool(raw: string, fallback: boolean): boolean {
  if (!raw) return fallback;
  const lower = raw.toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(lower)) return true;
  if (['false', '0', 'no', 'n'].includes(lower)) return false;
  return fallback;
}

function parseNum(raw: string, fallback = 0): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function prettifyPath(path: string): string {
  if (!path || path === '/') return 'Home';
  const seg = path.split('/').filter(Boolean).pop() || path;
  return seg
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function parseSessionsCsv(csvText: string): SessionRecord[] {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  return parsed.data
    .map((row, idx): SessionRecord | null => {
      const sessionId = getField(row, ['session_id', 'sessionid', 'visit_id', 'visitid', 'id']) || `S-UP-${idx + 1}`;
      const userId = getField(row, ['user_id', 'userid', 'client_id', 'visitor_id', 'user']) || `U-UP-${idx + 1}`;
      const rawDate = getField(row, ['date', 'session_date', 'session_start', 'timestamp', 'start_time', 'created_at']);
      const date = normalizeDate(rawDate);
      const sessionStart = rawDate && rawDate.includes('T') ? rawDate : `${date}T12:00:00.000Z`;
      const device = normalizeDevice(getField(row, ['device_category', 'device', 'device_type', 'platform']) || 'Desktop');
      const trafficSource =
        getField(row, ['traffic_source', 'source', 'channel', 'utm_source', 'acquisition_source', 'medium']) ||
        'Direct';
      const engSec = Math.max(
        0,
        parseNum(
          getField(row, [
            'engagement_time_sec',
            'engagement_time',
            'session_duration',
            'duration_sec',
            'duration',
            'time_on_site',
          ]),
          45
        )
      );

      const bouncedRaw = getField(row, ['bounced', 'is_bounce', 'bounce']);
      const engagedRaw = getField(row, ['engaged_session', 'engaged', 'is_engaged']);

      let engaged: boolean;
      if (engagedRaw) {
        engaged = parseBool(engagedRaw, engSec >= 10);
      } else if (bouncedRaw) {
        engaged = !parseBool(bouncedRaw, engSec < 10);
      } else {
        engaged = engSec >= 10;
      }

      const converted = parseBool(getField(row, ['converted', 'conversion', 'purchased', 'has_purchase']), false);
      const landingPage = getField(row, ['landing_page', 'entry_page', 'first_page']) || '/';
      const exitPage = getField(row, ['exit_page', 'last_page']) || landingPage;

      return {
        session_id: sessionId,
        user_id: userId,
        date,
        session_start: sessionStart,
        device_category: device,
        traffic_source: trafficSource,
        engagement_time_sec: engSec,
        engaged_session: engaged,
        bounced: !engaged,
        converted,
        landing_page: landingPage.startsWith('/') ? landingPage : `/${landingPage}`,
        exit_page: exitPage.startsWith('/') ? exitPage : `/${exitPage}`,
      };
    })
    .filter((r): r is SessionRecord => r !== null);
}

export function parsePageViewsCsv(csvText: string): PageViewRecord[] {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const stepCounters = new Map<string, number>();

  return parsed.data
    .map((row, idx): PageViewRecord | null => {
      const sessionId = getField(row, ['session_id', 'sessionid', 'visit_id', 'visitid']) || `S-UP-${idx + 1}`;
      const userId = getField(row, ['user_id', 'userid', 'client_id', 'visitor_id']) || `U-${sessionId}`;
      const rawTs = getField(row, ['timestamp', 'event_time', 'viewed_at', 'date', 'session_date']);
      const date = normalizeDate(rawTs);
      const timestamp = rawTs && rawTs.includes('T') ? rawTs : `${date}T12:00:00.000Z`;
      let pagePath = getField(row, ['page_path', 'page', 'url', 'path', 'screen_name']) || '/';
      if (pagePath.startsWith('http')) {
        try {
          pagePath = new URL(pagePath).pathname || '/';
        } catch {
          // keep as is
        }
      }
      if (!pagePath.startsWith('/')) pagePath = `/${pagePath}`;

      const pageTitle = getField(row, ['page_title', 'title']) || prettifyPath(pagePath);
      const nextStep = (stepCounters.get(sessionId) ?? 0) + 1;
      stepCounters.set(sessionId, nextStep);
      const stepOrder = Math.max(1, Math.round(parseNum(getField(row, ['step_order', 'step', 'page_order', 'sequence']), nextStep)));
      const timeSec = Math.max(
        1,
        parseNum(getField(row, ['time_on_page_sec', 'time_on_page', 'engagement_time_sec', 'duration_sec', 'duration']), 25)
      );
      const device = normalizeDevice(getField(row, ['device_category', 'device', 'device_type']) || 'Desktop');

      return {
        event_id: getField(row, ['event_id', 'pageview_id', 'id']) || `PV-UP-${idx + 1}`,
        session_id: sessionId,
        user_id: userId,
        date,
        timestamp,
        page_path: pagePath,
        page_title: pageTitle,
        step_order: stepOrder,
        time_on_page_sec: timeSec,
        device_category: device,
      };
    })
    .filter((r): r is PageViewRecord => r !== null);
}

/**
 * Derive SessionRecord[] if a user only uploads page_views.csv
 */
export function deriveSessionsFromPageViews(pageViews: PageViewRecord[]): SessionRecord[] {
  const bySession = new Map<string, PageViewRecord[]>();
  for (const pv of pageViews) {
    const list = bySession.get(pv.session_id) ?? [];
    list.push(pv);
    bySession.set(pv.session_id, list);
  }

  const sessions: SessionRecord[] = [];
  bySession.forEach((views, sessionId) => {
    const sorted = [...views].sort((a, b) => a.step_order - b.step_order);
    const totalSec = sorted.reduce((acc, v) => acc + v.time_on_page_sec, 0);
    const converted = sorted.some(
      (v) => v.page_path.includes('confirm') || v.page_path.includes('thank') || v.page_path.includes('success')
    );
    const engaged = sorted.length >= 2 || totalSec >= 18 || converted;

    sessions.push({
      session_id: sessionId,
      user_id: sorted[0].user_id,
      date: sorted[0].date,
      session_start: sorted[0].timestamp,
      device_category: sorted[0].device_category,
      traffic_source: 'Direct',
      engagement_time_sec: totalSec,
      engaged_session: engaged,
      bounced: !engaged,
      converted,
      landing_page: sorted[0].page_path,
      exit_page: sorted[sorted.length - 1].page_path,
    });
  });

  return sessions;
}

/**
 * Derive minimal PageViewRecord[] if a user only uploads web_sessions.csv
 */
export function derivePageViewsFromSessions(sessions: SessionRecord[]): PageViewRecord[] {
  const views: PageViewRecord[] = [];
  let counter = 1;
  for (const s of sessions) {
    views.push({
      event_id: `PV-DER-${counter++}`,
      session_id: s.session_id,
      user_id: s.user_id,
      date: s.date,
      timestamp: s.session_start,
      page_path: s.landing_page,
      page_title: prettifyPath(s.landing_page),
      step_order: 1,
      time_on_page_sec: s.exit_page !== s.landing_page ? Math.round(s.engagement_time_sec * 0.5) : s.engagement_time_sec,
      device_category: s.device_category,
    });
    if (s.exit_page && s.exit_page !== s.landing_page) {
      views.push({
        event_id: `PV-DER-${counter++}`,
        session_id: s.session_id,
        user_id: s.user_id,
        date: s.date,
        timestamp: s.session_start,
        page_path: s.exit_page,
        page_title: prettifyPath(s.exit_page),
        step_order: 2,
        time_on_page_sec: Math.round(s.engagement_time_sec * 0.5),
        device_category: s.device_category,
      });
    }
  }
  return views;
}

export function serializeSessionsToCsv(sessions: SessionRecord[]): string {
  return Papa.unparse(sessions);
}

export function serializePageViewsToCsv(pageViews: PageViewRecord[]): string {
  return Papa.unparse(pageViews);
}
