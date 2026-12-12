import { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, FileText, Printer } from 'lucide-react';
import type { AnalyticsSummary, RecommendationItem } from '../types/analytics';
import { formatDuration } from '../utils/analyticsEngine';
import {
  buildGoogleDocsHtml,
  buildMarkdownReport,
  copyRichReportForGoogleDocs,
  triggerFileDownload,
} from '../utils/exportUtils';

interface GoogleDocsReportSectionProps {
  datasetName: string;
  sourceLabel: string;
  summary: AnalyticsSummary;
  recommendations: RecommendationItem[];
}

export function GoogleDocsReportSection({
  datasetName,
  sourceLabel,
  summary,
  recommendations,
}: GoogleDocsReportSectionProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const [shareReminderChecked, setShareReminderChecked] = useState(false);

  const hasDateRange = Boolean(summary.dateRangeStart && summary.dateRangeEnd);
  const hasSupportedDropOff = Boolean(
    summary.biggestDropOffStep &&
      summary.biggestDropOffStep.fromSessions > 0 &&
      summary.biggestDropOffStep.droppedSessions > 0
  );
  const allRecsHaveNumbers =
    recommendations.length === 3 &&
    recommendations.every((r) => /\d/.test(r.finding) && /\d/.test(r.expectedImpact));

  const handleCopyForGoogleDocs = async () => {
    await copyRichReportForGoogleDocs(datasetName, summary, recommendations);
    setCopyStatus('copied');
    window.setTimeout(() => setCopyStatus('idle'), 3000);
  };

  const handleDownloadHtml = () => {
    const body = buildGoogleDocsHtml(datasetName, summary, recommendations);
    const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>Web Traffic Analytics Report</title></head><body style="padding:32px;background:#fff;">${body}</body></html>`;
    triggerFileDownload(doc, `web-traffic-report-${summary.dateRangeStart}.html`, 'text/html;charset=utf-8;');
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(datasetName, summary, recommendations);
    triggerFileDownload(md, `web-traffic-report-${summary.dateRangeStart}.md`, 'text/markdown;charset=utf-8;');
  };

  return (
    <div className="space-y-6">
      {/* Export Controls & Pre-Submission Audit */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Google Docs Report &amp; Submission Checklist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Copy the formatted report directly into a blank Google Doc, attach exported chart PNGs, and set sharing to Anyone with the link can view.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyForGoogleDocs}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied — Paste into Google Docs
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy for Google Docs
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              HTML
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Markdown
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Automated Pre-Submission Verification */}
        <div className="border-t border-slate-200 pt-4">
          <div className="text-xs font-semibold text-slate-700 mb-3">Before You Submit Check</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${hasDateRange ? 'text-emerald-700' : 'text-amber-600'}`}
              />
              <div>
                <div className="font-medium text-slate-900">Every number has its date range</div>
                <div className="text-slate-500 mt-0.5 tabular-nums">
                  {hasDateRange ? `Tagged: ${summary.dateRangeLabel}` : 'Missing date range'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${hasSupportedDropOff ? 'text-emerald-700' : 'text-amber-600'}`}
              />
              <div>
                <div className="font-medium text-slate-900">Drop-off point supported by numbers</div>
                <div className="text-slate-500 mt-0.5 tabular-nums">
                  {summary.biggestDropOffStep
                    ? `${summary.biggestDropOffStep.fromLabel} → ${summary.biggestDropOffStep.toLabel}: -${summary.biggestDropOffStep.dropOffPct.toFixed(1)}%`
                    : 'No funnel drop-off detected'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${allRecsHaveNumbers ? 'text-emerald-700' : 'text-amber-600'}`}
              />
              <div>
                <div className="font-medium text-slate-900">Each recommendation follows data</div>
                <div className="text-slate-500 mt-0.5">
                  {allRecsHaveNumbers ? '3/3 cite observed metrics' : 'Check recommendation evidence'}
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shareReminderChecked}
                onChange={(e) => setShareReminderChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <div>
                <div className="font-medium text-slate-900">Google Doc sharing set</div>
                <div className="text-slate-500 mt-0.5">Anyone with the link can view</div>
              </div>
            </label>
          </div>
        </div>
      </section>

      {/* Clean Printable / Google-Docs Formatted Report Preview */}
      <article className="bg-white border border-slate-200 rounded-lg p-8 lg:p-10 max-w-4xl mx-auto space-y-8">
        <header className="border-b border-slate-200 pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Web Traffic Analytics Report
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 tabular-nums">
            <span>{datasetName}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>{sourceLabel}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="font-medium text-slate-900">Reporting Period: {summary.dateRangeLabel}</span>
          </p>
        </header>

        {/* 1. Key Metrics Table */}
        <section className="print-break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            1. Monthly Key Metrics ({summary.dateRangeLabel})
          </h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-3">Metric</th>
                <th className="py-2.5 px-3 text-right">Value</th>
                <th className="py-2.5 px-3">Date Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Total Users</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {summary.users.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Total Sessions</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {summary.sessions.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Total Page Views</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {summary.pageViews.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Average Engagement Time</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {formatDuration(summary.avgEngagementSec)}
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Engagement Rate</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {summary.engagementRatePct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-slate-800">Bounce Rate</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                  {summary.bounceRatePct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 text-xs text-slate-500 tabular-nums">{summary.dateRangeLabel}</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 2. Top 5 Pages & 3. Top 3 Sources */}
        <section className="print-break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            2. Top 5 Pages ({summary.dateRangeLabel})
          </h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2 px-3">Page</th>
                <th className="py-2 px-3 text-right">Page Views</th>
                <th className="py-2 px-3 text-right">Share</th>
                <th className="py-2 px-3 text-right">Avg. Time</th>
                <th className="py-2 px-3 text-right">Exit Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.top5Pages.map((p, idx) => (
                <tr key={p.pagePath}>
                  <td className="py-2 px-3 text-slate-800">
                    {idx + 1}. {p.pageTitle} <span className="font-mono text-xs text-slate-500">({p.pagePath})</span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{p.pageViews.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{p.sharePct.toFixed(1)}%</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{formatDuration(p.avgTimeSec)}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{p.exitRatePct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="print-break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            3. Top 3 Traffic Sources ({summary.dateRangeLabel})
          </h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2 px-3">Source</th>
                <th className="py-2 px-3 text-right">Sessions</th>
                <th className="py-2 px-3 text-right">Share</th>
                <th className="py-2 px-3 text-right">Engagement Rate</th>
                <th className="py-2 px-3 text-right">Avg. Engagement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.top3Sources.map((s, idx) => (
                <tr key={s.source}>
                  <td className="py-2 px-3 font-medium text-slate-800">
                    {idx + 1}. {s.source}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{s.sessions.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{s.sharePct.toFixed(1)}%</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{s.engagementRatePct.toFixed(1)}%</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{formatDuration(s.avgEngagementSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* 4. Visitor Journey */}
        <section className="print-break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-900 mb-2">
            4. Visitor Journey &amp; Primary Drop-Off ({summary.dateRangeLabel})
          </h2>
          {summary.biggestDropOffStep && (
            <p className="text-sm text-slate-700 leading-relaxed mb-3 tabular-nums">
              The steepest visitor drop-off between {summary.dateRangeLabel} occurs between{' '}
              <strong>{summary.biggestDropOffStep.fromLabel}</strong> (
              {summary.biggestDropOffStep.fromSessions.toLocaleString()} sessions) and{' '}
              <strong>{summary.biggestDropOffStep.toLabel}</strong> (
              {summary.biggestDropOffStep.toSessions.toLocaleString()} sessions), where{' '}
              <strong>
                {summary.biggestDropOffStep.droppedSessions.toLocaleString()} sessions (
                {summary.biggestDropOffStep.dropOffPct.toFixed(1)}%)
              </strong>{' '}
              leave the funnel (Mobile drop-off: {summary.biggestDropOffStep.mobileDropOffPct.toFixed(1)}% vs Desktop:{' '}
              {summary.biggestDropOffStep.desktopDropOffPct.toFixed(1)}%).
            </p>
          )}
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2 px-3">Step</th>
                <th className="py-2 px-3 text-right">Sessions</th>
                <th className="py-2 px-3 text-right">% of Entry</th>
                <th className="py-2 px-3 text-right">Step Drop-Off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.funnelSteps.map((st, idx) => (
                <tr key={st.id}>
                  <td className="py-2 px-3 text-slate-800">
                    Step {idx + 1}: {st.label}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{st.sessions.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{st.pctOfStart.toFixed(1)}%</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                    {idx === 0 ? '—' : `-${st.dropOffCount.toLocaleString()} (${st.dropOffPct.toFixed(1)}%)`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* 5. Mobile vs Desktop */}
        <section className="print-break-inside-avoid">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            5. Mobile vs. Desktop Comparison ({summary.dateRangeLabel})
          </h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2 px-3">Device</th>
                <th className="py-2 px-3 text-right">Users</th>
                <th className="py-2 px-3 text-right">Sessions (Share)</th>
                <th className="py-2 px-3 text-right">Avg. Eng. Time</th>
                <th className="py-2 px-3 text-right">Eng. Rate</th>
                <th className="py-2 px-3 text-right">Bounce Rate</th>
                <th className="py-2 px-3 text-right">Conv. Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.deviceComparison
                .filter((d) => d.device === 'Mobile' || d.device === 'Desktop')
                .map((d) => (
                  <tr key={d.device}>
                    <td className="py-2 px-3 font-medium text-slate-900">{d.device}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{d.users.toLocaleString()}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {d.sessions.toLocaleString()} ({d.sessionSharePct.toFixed(1)}%)
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatDuration(d.avgEngagementSec)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{d.engagementRatePct.toFixed(1)}%</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{d.bounceRatePct.toFixed(1)}%</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{d.conversionRatePct.toFixed(1)}%</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>

        {/* 6. Recommendations */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            6. Three Recommendations to Improve Engagement ({summary.dateRangeLabel})
          </h2>
          {recommendations.map((rec, i) => (
            <div key={rec.id} className="print-break-inside-avoid border-t border-slate-100 pt-3 space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">
                {i + 1}. {rec.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                <strong className="font-medium text-slate-900">Data Evidence ({summary.dateRangeLabel}):</strong>{' '}
                {rec.finding}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong className="font-medium text-slate-900">Action:</strong> {rec.action}
              </p>
              <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                <strong className="font-medium text-slate-900">Target Impact:</strong> {rec.expectedImpact}
              </p>
            </div>
          ))}
        </section>
      </article>
    </div>
  );
}
