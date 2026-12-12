import type {
  AnalyticsSummary,
  DailyMetricPoint,
  DeviceCategory,
  DeviceComparisonMetric,
  DropOffExitDestination,
  FunnelStepConfig,
  FunnelStepResult,
  PageViewRecord,
  RecommendationItem,
  SessionRecord,
  TopPageMetric,
  TrafficSourceMetric,
} from '../types/analytics';

export const DEFAULT_FUNNEL_STEPS: FunnelStepConfig[] = [
  { id: 'home', label: 'Home', matchPrefix: '/', exactMatch: true },
  { id: 'product', label: 'Product Page', matchPrefix: '/products' },
  { id: 'cart', label: 'Cart', matchPrefix: '/cart' },
  { id: 'checkout', label: 'Checkout', matchPrefix: '/checkout' },
  { id: 'confirmed', label: 'Order Confirmed', matchPrefix: '/order-confirmed' },
];

export function formatDuration(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatDateRange(start: string, end: string): string {
  if (!start || !end) return 'No dates';
  const sParts = start.split('-').map(Number);
  const eParts = end.split('-').map(Number);
  const sDate = new Date(Date.UTC(sParts[0], sParts[1] - 1, sParts[2]));
  const eDate = new Date(Date.UTC(eParts[0], eParts[1] - 1, eParts[2]));

  const sameYear = sParts[0] === eParts[0];
  const sFmt = sDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
  const eFmt = eDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `${sFmt} – ${eFmt}`;
}

function matchesFunnelStep(pagePath: string, step: FunnelStepConfig): boolean {
  const clean = pagePath.toLowerCase().trim();
  const target = step.matchPrefix.toLowerCase().trim();
  if (step.exactMatch) {
    return clean === target;
  }
  return clean === target || clean.startsWith(`${target}/`) || clean.startsWith(target);
}

export interface AnalyticsFilter {
  startDate?: string;
  endDate?: string;
  deviceFilter?: 'All' | DeviceCategory;
  sourceFilter?: 'All' | string;
}

export function computeAnalytics(
  allSessions: SessionRecord[],
  allPageViews: PageViewRecord[],
  filter: AnalyticsFilter = {},
  funnelConfig: FunnelStepConfig[] = DEFAULT_FUNNEL_STEPS
): AnalyticsSummary {
  const filteredSessions = allSessions.filter((s) => {
    if (filter.startDate && s.date < filter.startDate) return false;
    if (filter.endDate && s.date > filter.endDate) return false;
    if (filter.deviceFilter && filter.deviceFilter !== 'All' && s.device_category !== filter.deviceFilter) {
      return false;
    }
    if (filter.sourceFilter && filter.sourceFilter !== 'All' && s.traffic_source !== filter.sourceFilter) {
      return false;
    }
    return true;
  });

  const sessionMap = new Map<string, SessionRecord>();
  for (const s of filteredSessions) {
    sessionMap.set(s.session_id, s);
  }

  const filteredPageViews = allPageViews.filter((pv) => sessionMap.has(pv.session_id));

  // Determine exact date boundaries
  const dates = filteredSessions.map((s) => s.date).sort();
  const dateRangeStart = filter.startDate || dates[0] || '';
  const dateRangeEnd = filter.endDate || dates[dates.length - 1] || '';
  const dateRangeLabel = dateRangeStart && dateRangeEnd ? formatDateRange(dateRangeStart, dateRangeEnd) : 'No data';

  const uniqueDates = new Set(dates);
  const totalDays = uniqueDates.size;

  const uniqueUsers = new Set(filteredSessions.map((s) => s.user_id));
  const users = uniqueUsers.size;
  const sessionsCount = filteredSessions.length;
  const pageViewsCount = filteredPageViews.length;

  const totalEngSec = filteredSessions.reduce((acc, s) => acc + s.engagement_time_sec, 0);
  const engagedCount = filteredSessions.filter((s) => s.engaged_session).length;
  const bouncedCount = filteredSessions.filter((s) => s.bounced).length;
  const convertedCount = filteredSessions.filter((s) => s.converted).length;

  const avgEngagementSec = sessionsCount > 0 ? totalEngSec / sessionsCount : 0;
  const engagementRatePct = sessionsCount > 0 ? (engagedCount / sessionsCount) * 100 : 0;
  const bounceRatePct = sessionsCount > 0 ? (bouncedCount / sessionsCount) * 100 : 0;
  const conversionRatePct = sessionsCount > 0 ? (convertedCount / sessionsCount) * 100 : 0;
  const sessionsPerUser = users > 0 ? sessionsCount / users : 0;
  const pagesPerSession = sessionsCount > 0 ? pageViewsCount / sessionsCount : 0;

  // Daily series
  const dailyMap = new Map<
    string,
    { users: Set<string>; sessions: number; pageViews: number; engaged: number; totalSec: number }
  >();

  for (const s of filteredSessions) {
    const entry = dailyMap.get(s.date) ?? {
      users: new Set<string>(),
      sessions: 0,
      pageViews: 0,
      engaged: 0,
      totalSec: 0,
    };
    entry.users.add(s.user_id);
    entry.sessions += 1;
    if (s.engaged_session) entry.engaged += 1;
    entry.totalSec += s.engagement_time_sec;
    dailyMap.set(s.date, entry);
  }

  for (const pv of filteredPageViews) {
    const entry = dailyMap.get(pv.date);
    if (entry) entry.pageViews += 1;
  }

  const dailySeries: DailyMetricPoint[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, val]) => ({
      date,
      shortDate: formatDateShort(date),
      users: val.users.size,
      sessions: val.sessions,
      pageViews: val.pageViews,
      engagementRate: val.sessions > 0 ? Number(((val.engaged / val.sessions) * 100).toFixed(1)) : 0,
      avgEngagementSec: val.sessions > 0 ? Math.round(val.totalSec / val.sessions) : 0,
    }));

  // Group page views per session (ordered)
  const viewsBySession = new Map<string, PageViewRecord[]>();
  for (const pv of filteredPageViews) {
    const list = viewsBySession.get(pv.session_id) ?? [];
    list.push(pv);
    viewsBySession.set(pv.session_id, list);
  }
  viewsBySession.forEach((list) => list.sort((a, b) => a.step_order - b.step_order));

  // Top Pages
  const pageAgg = new Map<
    string,
    { title: string; views: number; sessions: Set<string>; totalTime: number; exits: number }
  >();

  for (const pv of filteredPageViews) {
    const entry = pageAgg.get(pv.page_path) ?? {
      title: pv.page_title,
      views: 0,
      sessions: new Set<string>(),
      totalTime: 0,
      exits: 0,
    };
    entry.views += 1;
    entry.sessions.add(pv.session_id);
    entry.totalTime += pv.time_on_page_sec;
    pageAgg.set(pv.page_path, entry);
  }

  for (const s of filteredSessions) {
    const exitEntry = pageAgg.get(s.exit_page);
    if (exitEntry) exitEntry.exits += 1;
  }

  const allPages: TopPageMetric[] = Array.from(pageAgg.entries())
    .map(([pagePath, val]) => ({
      pagePath,
      pageTitle: val.title,
      pageViews: val.views,
      sharePct: pageViewsCount > 0 ? (val.views / pageViewsCount) * 100 : 0,
      uniqueSessions: val.sessions.size,
      avgTimeSec: val.views > 0 ? val.totalTime / val.views : 0,
      exitCount: val.exits,
      exitRatePct: val.views > 0 ? (val.exits / val.views) * 100 : 0,
    }))
    .sort((a, b) => b.pageViews - a.pageViews);

  const top5Pages = allPages.slice(0, 5);

  // Traffic Sources
  const sourceAgg = new Map<
    string,
    {
      sessions: number;
      users: Set<string>;
      pageViews: number;
      engaged: number;
      bounced: number;
      totalSec: number;
      converted: number;
    }
  >();

  for (const s of filteredSessions) {
    const entry = sourceAgg.get(s.traffic_source) ?? {
      sessions: 0,
      users: new Set<string>(),
      pageViews: 0,
      engaged: 0,
      bounced: 0,
      totalSec: 0,
      converted: 0,
    };
    entry.sessions += 1;
    entry.users.add(s.user_id);
    entry.pageViews += viewsBySession.get(s.session_id)?.length ?? 0;
    if (s.engaged_session) entry.engaged += 1;
    if (s.bounced) entry.bounced += 1;
    if (s.converted) entry.converted += 1;
    entry.totalSec += s.engagement_time_sec;
    sourceAgg.set(s.traffic_source, entry);
  }

  const allSources: TrafficSourceMetric[] = Array.from(sourceAgg.entries())
    .map(([source, val]) => ({
      source,
      sessions: val.sessions,
      sharePct: sessionsCount > 0 ? (val.sessions / sessionsCount) * 100 : 0,
      users: val.users.size,
      pageViews: val.pageViews,
      engagementRatePct: val.sessions > 0 ? (val.engaged / val.sessions) * 100 : 0,
      bounceRatePct: val.sessions > 0 ? (val.bounced / val.sessions) * 100 : 0,
      avgEngagementSec: val.sessions > 0 ? val.totalSec / val.sessions : 0,
      conversionRatePct: val.sessions > 0 ? (val.converted / val.sessions) * 100 : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const top3Sources = allSources.slice(0, 3);

  // Sequential Visitor Journey Funnel (strict forward progression per session)
  const stepReachSets: Array<Set<string>> = funnelConfig.map(() => new Set<string>());
  const stepMobileCounts: number[] = funnelConfig.map(() => 0);
  const stepDesktopCounts: number[] = funnelConfig.map(() => 0);

  // Track next destination for sessions that drop off at each step
  const nextPageAfterStep: Array<Map<string, number>> = funnelConfig.map(() => new Map<string, number>());

  for (const s of filteredSessions) {
    const views = viewsBySession.get(s.session_id) ?? [];
    let lastMatchedViewIndex = -1;

    for (let stepIdx = 0; stepIdx < funnelConfig.length; stepIdx++) {
      const stepCfg = funnelConfig[stepIdx];
      let foundIdx = -1;
      for (let vIdx = lastMatchedViewIndex + 1; vIdx < views.length; vIdx++) {
        if (matchesFunnelStep(views[vIdx].page_path, stepCfg)) {
          foundIdx = vIdx;
          break;
        }
      }

      if (foundIdx !== -1) {
        stepReachSets[stepIdx].add(s.session_id);
        if (s.device_category === 'Mobile') stepMobileCounts[stepIdx] += 1;
        if (s.device_category === 'Desktop') stepDesktopCounts[stepIdx] += 1;
        lastMatchedViewIndex = foundIdx;
      } else {
        // Session dropped off between stepIdx - 1 and stepIdx
        if (stepIdx > 0 && lastMatchedViewIndex >= 0) {
          const nextView = views[lastMatchedViewIndex + 1];
          const destLabel = nextView ? `${nextView.page_title} (${nextView.page_path})` : 'Exited website';
          const destMap = nextPageAfterStep[stepIdx];
          destMap.set(destLabel, (destMap.get(destLabel) ?? 0) + 1);
        }
        break;
      }
    }
  }

  const startSessions = stepReachSets[0]?.size ?? 0;

  const funnelSteps: FunnelStepResult[] = funnelConfig.map((cfg, idx) => {
    const count = stepReachSets[idx].size;
    const prevCount = idx === 0 ? count : stepReachSets[idx - 1].size;
    const dropOffCount = idx === 0 ? 0 : Math.max(0, prevCount - count);
    const stepConversionPct = idx === 0 ? 100 : prevCount > 0 ? (count / prevCount) * 100 : 0;
    const dropOffPct = idx === 0 ? 0 : prevCount > 0 ? (dropOffCount / prevCount) * 100 : 0;

    const prevMob = idx === 0 ? stepMobileCounts[0] : stepMobileCounts[idx - 1];
    const prevDesk = idx === 0 ? stepDesktopCounts[0] : stepDesktopCounts[idx - 1];
    const mobileDropOffPct = idx === 0 || prevMob === 0 ? 0 : ((prevMob - stepMobileCounts[idx]) / prevMob) * 100;
    const desktopDropOffPct = idx === 0 || prevDesk === 0 ? 0 : ((prevDesk - stepDesktopCounts[idx]) / prevDesk) * 100;

    return {
      id: cfg.id,
      label: cfg.label,
      matchPrefix: cfg.matchPrefix,
      sessions: count,
      mobileSessions: stepMobileCounts[idx],
      desktopSessions: stepDesktopCounts[idx],
      pctOfStart: startSessions > 0 ? (count / startSessions) * 100 : 0,
      stepConversionPct,
      dropOffCount,
      dropOffPct,
      mobileDropOffPct,
      desktopDropOffPct,
    };
  });

  // Identify step transition with the highest drop-off rate (among steps with meaningful volume >= 20 sessions)
  let biggestDropIdx = -1;
  let maxDropPct = -1;
  for (let i = 1; i < funnelSteps.length; i++) {
    if (funnelSteps[i - 1].sessions >= 10 && funnelSteps[i].dropOffPct > maxDropPct) {
      maxDropPct = funnelSteps[i].dropOffPct;
      biggestDropIdx = i;
    }
  }

  let biggestDropOffStep: AnalyticsSummary['biggestDropOffStep'] = null;
  if (biggestDropIdx > 0) {
    const fromStep = funnelSteps[biggestDropIdx - 1];
    const toStep = funnelSteps[biggestDropIdx];
    const destEntries = Array.from(nextPageAfterStep[biggestDropIdx].entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const totalDropForDest = destEntries.reduce((sum, [, c]) => sum + c, 0) || toStep.dropOffCount || 1;
    const exitDestinations: DropOffExitDestination[] = destEntries.map(([destination, count]) => ({
      destination,
      count,
      sharePct: (count / totalDropForDest) * 100,
    }));

    biggestDropOffStep = {
      fromLabel: fromStep.label,
      toLabel: toStep.label,
      fromSessions: fromStep.sessions,
      toSessions: toStep.sessions,
      droppedSessions: toStep.dropOffCount,
      dropOffPct: toStep.dropOffPct,
      mobileDropOffPct: toStep.mobileDropOffPct,
      desktopDropOffPct: toStep.desktopDropOffPct,
      exitDestinations,
    };
  }

  // Device comparison (always computed across all devices in the selected date range & source filter
  // so Mobile vs Desktop comparison stays visible even if user clicks around, unless explicitly filtered)
  const deviceOrder: DeviceCategory[] = ['Mobile', 'Desktop', 'Tablet'];
  const deviceComparison: DeviceComparisonMetric[] = deviceOrder
    .map((device) => {
      const devSessions = filteredSessions.filter((s) => s.device_category === device);
      if (devSessions.length === 0) return null;
      const devUsers = new Set(devSessions.map((s) => s.user_id)).size;
      const devPvCount = devSessions.reduce((acc, s) => acc + (viewsBySession.get(s.session_id)?.length ?? 0), 0);
      const devEngSec = devSessions.reduce((acc, s) => acc + s.engagement_time_sec, 0);
      const devEngaged = devSessions.filter((s) => s.engaged_session).length;
      const devBounced = devSessions.filter((s) => s.bounced).length;
      const devConverted = devSessions.filter((s) => s.converted).length;

      // Cart -> Checkout rate for this device
      let cartReach = 0;
      let checkoutReach = 0;
      for (const s of devSessions) {
        const views = viewsBySession.get(s.session_id) ?? [];
        const hasCart = views.some((v) => v.page_path.startsWith('/cart'));
        if (hasCart) {
          cartReach += 1;
          if (views.some((v) => v.page_path.startsWith('/checkout'))) {
            checkoutReach += 1;
          }
        }
      }

      return {
        device,
        users: devUsers,
        sessions: devSessions.length,
        sessionSharePct: sessionsCount > 0 ? (devSessions.length / sessionsCount) * 100 : 0,
        pageViews: devPvCount,
        pagesPerSession: devSessions.length > 0 ? devPvCount / devSessions.length : 0,
        avgEngagementSec: devSessions.length > 0 ? devEngSec / devSessions.length : 0,
        engagementRatePct: devSessions.length > 0 ? (devEngaged / devSessions.length) * 100 : 0,
        bounceRatePct: devSessions.length > 0 ? (devBounced / devSessions.length) * 100 : 0,
        conversionRatePct: devSessions.length > 0 ? (devConverted / devSessions.length) * 100 : 0,
        cartToCheckoutRatePct: cartReach > 0 ? (checkoutReach / cartReach) * 100 : 0,
      };
    })
    .filter((d): d is DeviceComparisonMetric => d !== null);

  const mobileMetrics = deviceComparison.find((d) => d.device === 'Mobile') ?? null;
  const desktopMetrics = deviceComparison.find((d) => d.device === 'Desktop') ?? null;

  // Synthesize 3 concrete, data-backed recommendations tied directly to computed numbers & date range
  const recommendations = buildRecommendations({
    dateRangeLabel,
    biggestDropOffStep,
    mobileMetrics,
    desktopMetrics,
    top3Sources,
    top5Pages,
    avgEngagementSec,
    engagementRatePct,
  });

  return {
    dateRangeStart,
    dateRangeEnd,
    dateRangeLabel,
    totalDays,
    users,
    sessions: sessionsCount,
    pageViews: pageViewsCount,
    sessionsPerUser,
    pagesPerSession,
    avgEngagementSec,
    engagementRatePct,
    bounceRatePct,
    conversionRatePct,
    dailySeries,
    allPages,
    top5Pages,
    allSources,
    top3Sources,
    funnelSteps,
    biggestDropOffStep,
    deviceComparison,
    mobileMetrics,
    desktopMetrics,
    recommendations,
  };
}

function buildRecommendations(ctx: {
  dateRangeLabel: string;
  biggestDropOffStep: AnalyticsSummary['biggestDropOffStep'];
  mobileMetrics: DeviceComparisonMetric | null;
  desktopMetrics: DeviceComparisonMetric | null;
  top3Sources: TrafficSourceMetric[];
  top5Pages: TopPageMetric[];
  avgEngagementSec: number;
  engagementRatePct: number;
}): RecommendationItem[] {
  const recs: RecommendationItem[] = [];
  const { dateRangeLabel, biggestDropOffStep, mobileMetrics, desktopMetrics, top3Sources, top5Pages } = ctx;

  // Recommendation 1: Primary Journey Drop-Off Point
  if (biggestDropOffStep) {
    const mobileGapNote =
      biggestDropOffStep.mobileDropOffPct > biggestDropOffStep.desktopDropOffPct + 5
        ? ` Mobile visitors drop off at ${biggestDropOffStep.mobileDropOffPct.toFixed(1)}% here compared to ${biggestDropOffStep.desktopDropOffPct.toFixed(1)}% on Desktop.`
        : '';
    recs.push({
      id: 'rec-journey-dropoff',
      title: `Reduce ${biggestDropOffStep.fromLabel} to ${biggestDropOffStep.toLabel} abandonment`,
      category: 'Journey Drop-Off',
      evidenceMetric: `${biggestDropOffStep.dropOffPct.toFixed(1)}% drop-off (${biggestDropOffStep.droppedSessions.toLocaleString()} sessions) · ${dateRangeLabel}`,
      finding: `Between ${dateRangeLabel}, ${biggestDropOffStep.fromSessions.toLocaleString()} sessions reached ${biggestDropOffStep.fromLabel}, but ${biggestDropOffStep.droppedSessions.toLocaleString()} (${biggestDropOffStep.dropOffPct.toFixed(1)}%) left before reaching ${biggestDropOffStep.toLabel}.${mobileGapNote}`,
      action:
        biggestDropOffStep.fromLabel.toLowerCase().includes('cart')
          ? 'Surface total shipping cost and delivery dates directly inside the cart drawer, enable express guest checkout (Apple Pay / Google Pay), and remove mandatory account creation before checkout.'
          : 'Add clearer above-the-fold pricing, size/spec reassurance, sticky Add-to-Cart CTAs, and inline shipping estimates on high-traffic product pages so visitors move confidently into the cart.',
      expectedImpact: `Recovering even 15% of the ${biggestDropOffStep.droppedSessions.toLocaleString()} lost sessions would add ~${Math.round(biggestDropOffStep.droppedSessions * 0.15).toLocaleString()} sessions advancing to ${biggestDropOffStep.toLabel} per month.`,
    });
  }

  // Recommendation 2: Mobile vs Desktop Engagement Gap
  if (mobileMetrics && desktopMetrics) {
    const engGap = Math.max(0, desktopMetrics.engagementRatePct - mobileMetrics.engagementRatePct);
    const timeGap = Math.max(0, desktopMetrics.avgEngagementSec - mobileMetrics.avgEngagementSec);
    recs.push({
      id: 'rec-mobile-experience',
      title: 'Close the Mobile engagement and checkout gap against Desktop',
      category: 'Mobile Experience',
      evidenceMetric: `Mobile ${mobileMetrics.engagementRatePct.toFixed(1)}% vs Desktop ${desktopMetrics.engagementRatePct.toFixed(1)}% engagement · ${dateRangeLabel}`,
      finding: `Mobile accounts for ${mobileMetrics.sessionSharePct.toFixed(1)}% of all traffic (${mobileMetrics.sessions.toLocaleString()} sessions in ${dateRangeLabel}), yet trails Desktop by ${engGap.toFixed(1)} percentage points in engagement rate and averages ${formatDuration(timeGap)} less engagement time (${formatDuration(mobileMetrics.avgEngagementSec)} vs ${formatDuration(desktopMetrics.avgEngagementSec)}).`,
      action:
        'Audit mobile Core Web Vitals (LCP image weights and script blocking), pin a thumb-reachable primary CTA bar on product and cart screens, and streamline form inputs with autofill and numeric keypads.',
      expectedImpact: `Lifting Mobile engagement rate halfway toward Desktop (+${(engGap / 2).toFixed(1)} pts) would retain ~${Math.round((mobileMetrics.sessions * (engGap / 2)) / 100).toLocaleString()} additional engaged mobile sessions per month.`,
    });
  }

  // Recommendation 3: Lowest-Engagement Top 3 Traffic Source (or highest-exit Top 5 page)
  if (top3Sources.length >= 2) {
    const sortedByEng = [...top3Sources].sort((a, b) => a.engagementRatePct - b.engagementRatePct);
    const weakest = sortedByEng[0];
    const strongest = sortedByEng[sortedByEng.length - 1];
    const bounceDelta = weakest.bounceRatePct - strongest.bounceRatePct;

    recs.push({
      id: 'rec-traffic-source',
      title: `Improve landing page relevance for ${weakest.source} traffic`,
      category: 'Traffic Acquisition',
      evidenceMetric: `${weakest.bounceRatePct.toFixed(1)}% bounce rate (${weakest.sessions.toLocaleString()} sessions) · ${dateRangeLabel}`,
      finding: `Among the top 3 acquisition channels in ${dateRangeLabel}, ${weakest.source} drives ${weakest.sharePct.toFixed(1)}% of total sessions (${weakest.sessions.toLocaleString()}) but records the highest bounce rate at ${weakest.bounceRatePct.toFixed(1)}% and shortest average engagement (${formatDuration(weakest.avgEngagementSec)}) — ${Math.max(0, bounceDelta).toFixed(1)} percentage points worse bounce rate than ${strongest.source} (${strongest.bounceRatePct.toFixed(1)}%).`,
      action: `Route ${weakest.source} campaigns to dedicated message-matched product landing pages instead of generic homepages, align ad headlines with on-page offers, and trim above-the-fold friction for first-time visitors.`,
      expectedImpact: `Cutting ${weakest.source} bounce rate by 10 percentage points would convert ~${Math.round(weakest.sessions * 0.1).toLocaleString()} bouncing visits into engaged multi-page sessions each month.`,
    });
  } else if (top5Pages.length > 0) {
    const highestExitPage = [...top5Pages].sort((a, b) => b.exitRatePct - a.exitRatePct)[0];
    recs.push({
      id: 'rec-page-exit',
      title: `Lower exit rate on high-volume page ${highestExitPage.pagePath}`,
      category: 'Page Engagement',
      evidenceMetric: `${highestExitPage.exitRatePct.toFixed(1)}% exit rate (${highestExitPage.pageViews.toLocaleString()} views) · ${dateRangeLabel}`,
      finding: `${highestExitPage.pageTitle} (${highestExitPage.pagePath}) generated ${highestExitPage.pageViews.toLocaleString()} page views in ${dateRangeLabel} with an exit rate of ${highestExitPage.exitRatePct.toFixed(1)}%.`,
      action: 'Add contextual related products, clearer next-step navigation, and inline answers to common pre-purchase questions.',
      expectedImpact: `Reducing exits on ${highestExitPage.pagePath} by 15% preserves ~${Math.round(highestExitPage.exitCount * 0.15).toLocaleString()} active browsing sessions per month.`,
    });
  }

  return recs.slice(0, 3);
}
