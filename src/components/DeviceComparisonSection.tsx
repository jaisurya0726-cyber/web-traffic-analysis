import { useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import type { AnalyticsSummary } from '../types/analytics';
import { formatDuration } from '../utils/analyticsEngine';
import { exportSvgContainerToPng } from '../utils/exportUtils';

interface DeviceComparisonSectionProps {
  summary: AnalyticsSummary;
}

export function DeviceComparisonSection({ summary }: DeviceComparisonSectionProps) {
  const rateChartRef = useRef<HTMLDivElement>(null);
  const funnelDeviceChartRef = useRef<HTMLDivElement>(null);

  const mobile = summary.mobileMetrics;
  const desktop = summary.desktopMetrics;

  const rateComparisonData =
    mobile && desktop
      ? [
          {
            metric: 'Engagement Rate',
            Mobile: Number(mobile.engagementRatePct.toFixed(1)),
            Desktop: Number(desktop.engagementRatePct.toFixed(1)),
          },
          {
            metric: 'Bounce Rate',
            Mobile: Number(mobile.bounceRatePct.toFixed(1)),
            Desktop: Number(desktop.bounceRatePct.toFixed(1)),
          },
          {
            metric: 'Cart → Checkout',
            Mobile: Number(mobile.cartToCheckoutRatePct.toFixed(1)),
            Desktop: Number(desktop.cartToCheckoutRatePct.toFixed(1)),
          },
          {
            metric: 'Conversion Rate',
            Mobile: Number(mobile.conversionRatePct.toFixed(1)),
            Desktop: Number(desktop.conversionRatePct.toFixed(1)),
          },
        ]
      : [];

  const startMob = summary.funnelSteps[0]?.mobileSessions || 1;
  const startDesk = summary.funnelSteps[0]?.desktopSessions || 1;
  const funnelByDeviceData = summary.funnelSteps.map((step) => ({
    step: step.label,
    Mobile: Number(((step.mobileSessions / startMob) * 100).toFixed(1)),
    Desktop: Number(((step.desktopSessions / startDesk) * 100).toFixed(1)),
  }));

  const engGapPts = mobile && desktop ? desktop.engagementRatePct - mobile.engagementRatePct : 0;
  const timeGapSec = mobile && desktop ? desktop.avgEngagementSec - mobile.avgEngagementSec : 0;
  const convRatio = mobile && desktop && mobile.conversionRatePct > 0 ? desktop.conversionRatePct / mobile.conversionRatePct : 0;

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Mobile vs. Desktop Visitors
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Head-to-head behavioural comparison · {summary.dateRangeLabel}
          </p>
        </div>

        {/* 3-Column Gap Summary Strip */}
        {mobile && desktop ? (
          <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Traffic Volume Share</div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-2xl font-semibold font-mono tabular-nums text-blue-700">
                  {mobile.sessionSharePct.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-500">Mobile</span>
                <span className="text-slate-300">/</span>
                <span className="text-xl font-semibold font-mono tabular-nums text-teal-700">
                  {desktop.sessionSharePct.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-500">Desktop</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 tabular-nums">
                {mobile.sessions.toLocaleString()} mobile vs {desktop.sessions.toLocaleString()} desktop sessions · {summary.dateRangeLabel}
              </p>
            </div>

            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Engagement Depth Gap</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {timeGapSec >= 0 ? `+${formatDuration(timeGapSec)}` : `-${formatDuration(Math.abs(timeGapSec))}`}
              </div>
              <p className="mt-2 text-xs text-slate-500 tabular-nums">
                Desktop averages {formatDuration(desktop.avgEngagementSec)} vs Mobile {formatDuration(mobile.avgEngagementSec)} ({engGapPts >= 0 ? `+${engGapPts.toFixed(1)}` : engGapPts.toFixed(1)} pts engagement rate)
              </p>
            </div>

            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Checkout Conversion Gap</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {convRatio > 0 ? `${convRatio.toFixed(1)}×` : '—'}
              </div>
              <p className="mt-2 text-xs text-slate-500 tabular-nums">
                Desktop converts at {desktop.conversionRatePct.toFixed(1)}% vs Mobile {mobile.conversionRatePct.toFixed(1)}% · {summary.dateRangeLabel}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-600">
            Both Mobile and Desktop sessions are needed in the active filter to display a side-by-side comparison. Clear any device filter above to compare both.
          </div>
        )}
      </section>

      {/* Two Side-by-Side Comparison Charts */}
      {mobile && desktop && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Engagement &amp; Conversion Rates (%)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Mobile vs. Desktop performance · {summary.dateRangeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportSvgContainerToPng(
                    rateChartRef.current,
                    `mobile-vs-desktop-rates-${summary.dateRangeStart}.png`,
                    `Mobile vs. Desktop Rates (${summary.dateRangeLabel})`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
            </div>

            <div ref={rateChartRef} className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rateComparisonData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#334155' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" width={42} />
                  <Tooltip
                    formatter={(val: unknown) => [`${val}%`]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Mobile" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="Desktop" fill="#0F766E" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Journey Funnel Retention by Device (%)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  % of entry sessions reaching each step · {summary.dateRangeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportSvgContainerToPng(
                    funnelDeviceChartRef.current,
                    `mobile-vs-desktop-funnel-${summary.dateRangeStart}.png`,
                    `Funnel Retention by Device (${summary.dateRangeLabel})`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
            </div>

            <div ref={funnelDeviceChartRef} className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelByDeviceData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="step" tick={{ fontSize: 11, fill: '#334155' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" width={42} />
                  <Tooltip
                    formatter={(val: unknown) => [`${val}%`]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Mobile" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={22} />
                  <Bar dataKey="Desktop" fill="#0F766E" radius={[4, 4, 0, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Detailed Device Comparison Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-slate-900">Complete Device Breakdown</h3>
          <span className="text-xs text-slate-500 tabular-nums">Date range: {summary.dateRangeLabel}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Device</th>
                <th className="py-2.5 px-2.5 text-right">Users</th>
                <th className="py-2.5 px-2.5 text-right">Sessions</th>
                <th className="py-2.5 px-2.5 text-right">Share</th>
                <th className="py-2.5 px-2.5 text-right">Pages / Sess.</th>
                <th className="py-2.5 px-2.5 text-right">Avg. Eng. Time</th>
                <th className="py-2.5 px-2.5 text-right">Eng. Rate</th>
                <th className="py-2.5 px-2.5 text-right">Bounce Rate</th>
                <th className="py-2.5 px-2.5 text-right">Cart → Checkout</th>
                <th className="py-2.5 pl-2.5 text-right">Conv. Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.deviceComparison.map((d) => (
                <tr key={d.device} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{d.device}</td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-800">
                    {d.users.toLocaleString()}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {d.sessions.toLocaleString()}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-600">
                    {d.sessionSharePct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-600">
                    {d.pagesPerSession.toFixed(2)}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-800">
                    {formatDuration(d.avgEngagementSec)}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    {d.engagementRatePct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {d.bounceRatePct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-800">
                    {d.cartToCheckoutRatePct.toFixed(1)}%
                  </td>
                  <td className="py-3 pl-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {d.conversionRatePct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
