import { useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import type { AnalyticsSummary } from '../types/analytics';
import { formatDuration } from '../utils/analyticsEngine';
import { exportSvgContainerToPng } from '../utils/exportUtils';

interface OverviewSectionProps {
  summary: AnalyticsSummary;
}

type TrendMode = 'traffic' | 'pageviews' | 'engagement';

export function OverviewSection({ summary }: OverviewSectionProps) {
  const [trendMode, setTrendMode] = useState<TrendMode>('traffic');
  const [showAllPages, setShowAllPages] = useState(false);
  const [showAllSources, setShowAllSources] = useState(false);

  const trendChartRef = useRef<HTMLDivElement>(null);
  const pagesChartRef = useRef<HTMLDivElement>(null);
  const sourcesChartRef = useRef<HTMLDivElement>(null);

  const displayedPages = showAllPages ? summary.allPages : summary.top5Pages;
  const displayedSources = showAllSources ? summary.allSources : summary.top3Sources;

  const avgViewsPerDay = summary.totalDays > 0 ? Math.round(summary.pageViews / summary.totalDays) : 0;

  return (
    <div className="space-y-8">
      {/* Monthly Key Metrics — Single flat surface with hairline dividers */}
      <section aria-labelledby="kpi-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 id="kpi-heading" className="text-lg font-semibold tracking-tight text-slate-900">
            Monthly Key Metrics
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Date range: {summary.dateRangeLabel} · {summary.totalDays} days analyzed
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">Users</div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {summary.users.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {summary.sessionsPerUser.toFixed(2)} sessions / user
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">{summary.dateRangeLabel}</div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">Sessions</div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {summary.sessions.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {summary.pagesPerSession.toFixed(2)} pages / session
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">{summary.dateRangeLabel}</div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">Page Views</div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {summary.pageViews.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {avgViewsPerDay.toLocaleString()} views / day
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">{summary.dateRangeLabel}</div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">Avg. Engagement Time</div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {formatDuration(summary.avgEngagementSec)}
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              {Math.round(summary.avgEngagementSec)}s per session
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">{summary.dateRangeLabel}</div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">Engagement / Bounce Rate</div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {summary.engagementRatePct.toFixed(1)}%
            </div>
            <div className="mt-2 text-xs text-slate-500 tabular-nums">
              Bounce rate: {summary.bounceRatePct.toFixed(1)}%
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">{summary.dateRangeLabel}</div>
          </div>
        </div>
      </section>

      {/* Daily Traffic Trend Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Daily Traffic Trend</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {summary.dateRangeLabel} · Daily volume computed directly from session timestamps
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md" role="tablist" aria-label="Trend metric">
              <button
                type="button"
                role="tab"
                aria-selected={trendMode === 'traffic'}
                onClick={() => setTrendMode('traffic')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trendMode === 'traffic'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sessions &amp; Users
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={trendMode === 'pageviews'}
                onClick={() => setTrendMode('pageviews')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trendMode === 'pageviews'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Page Views
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={trendMode === 'engagement'}
                onClick={() => setTrendMode('engagement')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trendMode === 'engagement'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Engagement Rate
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                exportSvgContainerToPng(
                  trendChartRef.current,
                  `daily-traffic-${summary.dateRangeStart}.png`,
                  `Daily Traffic Trend (${summary.dateRangeLabel})`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export PNG
            </button>
          </div>
        </div>

        <div ref={trendChartRef} className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={summary.dailySeries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="fillPrimary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="fillSecondary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                width={46}
                unit={trendMode === 'engagement' ? '%' : ''}
                domain={trendMode === 'engagement' ? [0, 100] : ['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '6px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              {trendMode === 'traffic' && (
                <>
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    name="Sessions"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    fill="url(#fillPrimary)"
                  />
                  <Area
                    type="monotone"
                    dataKey="users"
                    name="Users"
                    stroke="#0F766E"
                    strokeWidth={2}
                    fill="url(#fillSecondary)"
                  />
                </>
              )}
              {trendMode === 'pageviews' && (
                <Area
                  type="monotone"
                  dataKey="pageViews"
                  name="Page Views"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="url(#fillPrimary)"
                />
              )}
              {trendMode === 'engagement' && (
                <Area
                  type="monotone"
                  dataKey="engagementRate"
                  name="Engagement Rate (%)"
                  stroke="#0F766E"
                  strokeWidth={2}
                  fill="url(#fillSecondary)"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Top 5 Pages & Top 3 Traffic Sources — Balanced 2-Column Split */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Top 5 Pages */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {showAllPages ? `All Pages (${summary.allPages.length})` : 'Top 5 Pages'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Ranked by page views · {summary.dateRangeLabel}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {summary.allPages.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllPages((v) => !v)}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showAllPages ? 'Show Top 5' : `View all ${summary.allPages.length}`}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  exportSvgContainerToPng(
                    pagesChartRef.current,
                    `top-5-pages-${summary.dateRangeStart}.png`,
                    `Top 5 Pages by Page Views (${summary.dateRangeLabel})`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
            </div>
          </div>

          <div ref={pagesChartRef} className="h-[190px] w-full mb-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.top5Pages}
                layout="vertical"
                margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="pagePath"
                  width={132}
                  tick={{ fontSize: 11, fill: '#334155', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [Number(value).toLocaleString(), 'Page Views']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pageViews" radius={[0, 4, 4, 0]} barSize={20}>
                  {summary.top5Pages.map((_, index) => (
                    <Cell key={`page-bar-${index}`} fill={index === 0 ? '#1D4ED8' : '#3B82F6'} fillOpacity={1 - index * 0.12} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto mt-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-3">Page</th>
                  <th className="py-2.5 px-2 text-right">Views</th>
                  <th className="py-2.5 px-2 text-right">Share</th>
                  <th className="py-2.5 px-2 text-right">Avg. Time</th>
                  <th className="py-2.5 pl-2 text-right">Exit Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedPages.map((p, idx) => (
                  <tr key={p.pagePath} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900 leading-snug">
                        {idx + 1}. {p.pageTitle}
                      </div>
                      <div className="text-xs font-mono text-slate-500">{p.pagePath}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-900">
                      {p.pageViews.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {p.sharePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {formatDuration(p.avgTimeSec)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-700">
                      {p.exitRatePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Top 3 Traffic Sources */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {showAllSources ? `All Traffic Sources (${summary.allSources.length})` : 'Top 3 Traffic Sources'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Ranked by sessions · {summary.dateRangeLabel}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {summary.allSources.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllSources((v) => !v)}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showAllSources ? 'Show Top 3' : `View all ${summary.allSources.length}`}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  exportSvgContainerToPng(
                    sourcesChartRef.current,
                    `top-3-sources-${summary.dateRangeStart}.png`,
                    `Top 3 Traffic Sources (${summary.dateRangeLabel})`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
            </div>
          </div>

          <div ref={sourcesChartRef} className="h-[190px] w-full mb-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.top3Sources}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="source"
                  tick={{ fontSize: 12, fill: '#334155' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(value: unknown) => [Number(value).toLocaleString(), 'Sessions']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="sessions" radius={[4, 4, 0, 0]} barSize={44}>
                  {summary.top3Sources.map((_, index) => (
                    <Cell
                      key={`src-bar-${index}`}
                      fill={index === 0 ? '#0F766E' : index === 1 ? '#1D4ED8' : '#D97706'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto mt-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-3">Traffic Source</th>
                  <th className="py-2.5 px-2 text-right">Sessions</th>
                  <th className="py-2.5 px-2 text-right">Share</th>
                  <th className="py-2.5 px-2 text-right">Engaged</th>
                  <th className="py-2.5 pl-2 text-right">Avg. Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedSources.map((s, idx) => (
                  <tr key={s.source} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900">
                        {idx + 1}. {s.source}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {s.users.toLocaleString()} users · {s.bounceRatePct.toFixed(1)}% bounce
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-900">
                      {s.sessions.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {s.sharePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      <span
                        className={
                          s.engagementRatePct < 55
                            ? 'text-amber-700 font-medium'
                            : 'text-emerald-700 font-medium'
                        }
                      >
                        {s.engagementRatePct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-600">
                      {formatDuration(s.avgEngagementSec)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
