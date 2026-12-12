export type DeviceCategory = 'Mobile' | 'Desktop' | 'Tablet';

export interface SessionRecord {
  session_id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  session_start: string;
  device_category: DeviceCategory;
  traffic_source: string;
  engagement_time_sec: number;
  engaged_session: boolean;
  bounced: boolean;
  converted: boolean;
  landing_page: string;
  exit_page: string;
}

export interface PageViewRecord {
  event_id: string;
  session_id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  page_path: string;
  page_title: string;
  step_order: number;
  time_on_page_sec: number;
  device_category: DeviceCategory;
}

export interface DatasetBundle {
  id: string;
  name: string;
  sourceLabel: string;
  description: string;
  sessions: SessionRecord[];
  pageViews: PageViewRecord[];
}

export interface FunnelStepConfig {
  id: string;
  label: string;
  matchPrefix: string;
  exactMatch?: boolean;
}

export interface DailyMetricPoint {
  date: string;
  shortDate: string;
  users: number;
  sessions: number;
  pageViews: number;
  engagementRate: number;
  avgEngagementSec: number;
}

export interface TopPageMetric {
  pagePath: string;
  pageTitle: string;
  pageViews: number;
  sharePct: number;
  uniqueSessions: number;
  avgTimeSec: number;
  exitCount: number;
  exitRatePct: number;
}

export interface TrafficSourceMetric {
  source: string;
  sessions: number;
  sharePct: number;
  users: number;
  pageViews: number;
  engagementRatePct: number;
  bounceRatePct: number;
  avgEngagementSec: number;
  conversionRatePct: number;
}

export interface FunnelStepResult {
  id: string;
  label: string;
  matchPrefix: string;
  sessions: number;
  mobileSessions: number;
  desktopSessions: number;
  pctOfStart: number;
  stepConversionPct: number; // relative to previous step (100 for step 0)
  dropOffCount: number; // visitors lost entering this step from previous step
  dropOffPct: number; // % lost from previous step
  mobileDropOffPct: number;
  desktopDropOffPct: number;
}

export interface DropOffExitDestination {
  destination: string;
  count: number;
  sharePct: number;
}

export interface DeviceComparisonMetric {
  device: DeviceCategory;
  users: number;
  sessions: number;
  sessionSharePct: number;
  pageViews: number;
  pagesPerSession: number;
  avgEngagementSec: number;
  engagementRatePct: number;
  bounceRatePct: number;
  conversionRatePct: number;
  cartToCheckoutRatePct: number;
}

export interface RecommendationItem {
  id: string;
  title: string;
  category: 'Journey Drop-Off' | 'Mobile Experience' | 'Traffic Acquisition' | 'Page Engagement';
  evidenceMetric: string;
  finding: string;
  action: string;
  expectedImpact: string;
}

export interface AnalyticsSummary {
  dateRangeStart: string;
  dateRangeEnd: string;
  dateRangeLabel: string;
  totalDays: number;
  users: number;
  sessions: number;
  pageViews: number;
  sessionsPerUser: number;
  pagesPerSession: number;
  avgEngagementSec: number;
  engagementRatePct: number;
  bounceRatePct: number;
  conversionRatePct: number;
  dailySeries: DailyMetricPoint[];
  allPages: TopPageMetric[];
  top5Pages: TopPageMetric[];
  allSources: TrafficSourceMetric[];
  top3Sources: TrafficSourceMetric[];
  funnelSteps: FunnelStepResult[];
  biggestDropOffStep: {
    fromLabel: string;
    toLabel: string;
    fromSessions: number;
    toSessions: number;
    droppedSessions: number;
    dropOffPct: number;
    mobileDropOffPct: number;
    desktopDropOffPct: number;
    exitDestinations: DropOffExitDestination[];
  } | null;
  deviceComparison: DeviceComparisonMetric[];
  mobileMetrics: DeviceComparisonMetric | null;
  desktopMetrics: DeviceComparisonMetric | null;
  recommendations: RecommendationItem[];
}
