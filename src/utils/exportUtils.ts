import type { AnalyticsSummary, RecommendationItem } from '../types/analytics';
import { formatDuration } from './analyticsEngine';

/**
 * Generates clean, semantic HTML that pastes seamlessly into Google Docs
 * with real tables, headings, bold metrics, and bulleted recommendations.
 */
export function buildGoogleDocsHtml(
  datasetName: string,
  summary: AnalyticsSummary,
  recommendations: RecommendationItem[]
): string {
  const dr = summary.dateRangeLabel;

  const topPagesRows = summary.top5Pages
    .map(
      (p, i) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${i + 1}. ${escapeHtml(p.pageTitle)} (${escapeHtml(p.pagePath)})</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${p.pageViews.toLocaleString()}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${p.sharePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${formatDuration(p.avgTimeSec)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${p.exitRatePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td>
      </tr>`
    )
    .join('');

  const topSourcesRows = summary.top3Sources
    .map(
      (s, i) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${i + 1}. ${escapeHtml(s.source)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${s.sessions.toLocaleString()}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${s.sharePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${s.engagementRatePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${formatDuration(s.avgEngagementSec)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td>
      </tr>`
    )
    .join('');

  const funnelRows = summary.funnelSteps
    .map(
      (step, i) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">Step ${i + 1}: ${escapeHtml(step.label)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${step.sessions.toLocaleString()}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${step.pctOfStart.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${i === 0 ? '—' : `-${step.dropOffCount.toLocaleString()} (${step.dropOffPct.toFixed(1)}%)`}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td>
      </tr>`
    )
    .join('');

  const deviceRows = summary.deviceComparison
    .filter((d) => d.device === 'Mobile' || d.device === 'Desktop')
    .map(
      (d) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;font-weight:600;">${escapeHtml(d.device)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${d.users.toLocaleString()}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${d.sessions.toLocaleString()} (${d.sessionSharePct.toFixed(1)}%)</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${formatDuration(d.avgEngagementSec)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${d.engagementRatePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${d.bounceRatePct.toFixed(1)}%</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${d.conversionRatePct.toFixed(1)}%</td>
      </tr>`
    )
    .join('');

  const recItems = recommendations
    .map(
      (r, idx) => `
      <h3 style="font-size:15px;margin:16px 0 6px;color:#0f172a;">Recommendation ${idx + 1}: ${escapeHtml(r.title)}</h3>
      <p style="margin:4px 0;"><strong>Supporting Data (${escapeHtml(dr)}):</strong> ${escapeHtml(r.finding)}</p>
      <p style="margin:4px 0;"><strong>Recommended Action:</strong> ${escapeHtml(r.action)}</p>
      <p style="margin:4px 0;"><strong>Expected Impact:</strong> ${escapeHtml(r.expectedImpact)}</p>`
    )
    .join('');

  const dropOffSummary = summary.biggestDropOffStep
    ? `<p style="margin:10px 0;"><strong>Primary Drop-Off Point (${escapeHtml(dr)}):</strong> The sharpest visitor drop-off occurs moving from <strong>${escapeHtml(summary.biggestDropOffStep.fromLabel)}</strong> (${summary.biggestDropOffStep.fromSessions.toLocaleString()} sessions) to <strong>${escapeHtml(summary.biggestDropOffStep.toLabel)}</strong> (${summary.biggestDropOffStep.toSessions.toLocaleString()} sessions), losing <strong>${summary.biggestDropOffStep.droppedSessions.toLocaleString()} sessions (${summary.biggestDropOffStep.dropOffPct.toFixed(1)}% drop-off)</strong>. Mobile visitors drop off at ${summary.biggestDropOffStep.mobileDropOffPct.toFixed(1)}% compared to ${summary.biggestDropOffStep.desktopDropOffPct.toFixed(1)}% on Desktop.</p>`
    : '';

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;line-height:1.5;max-width:820px;">
      <h1 style="font-size:24px;margin-bottom:4px;">Web Traffic Analytics Report</h1>
      <p style="color:#475569;margin-top:0;">Dataset: ${escapeHtml(datasetName)} · Reporting Period: <strong>${escapeHtml(dr)}</strong> (${summary.totalDays} days)</p>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">1. Monthly Key Metrics (${escapeHtml(dr)})</h2>
      <table style="border-collapse:collapse;width:100%;font-size:13px;margin-top:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Metric</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Value</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Date Range</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Total Users</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${summary.users.toLocaleString()}</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Total Sessions</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${summary.sessions.toLocaleString()}</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Total Page Views</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${summary.pageViews.toLocaleString()}</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Average Engagement Time</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${formatDuration(summary.avgEngagementSec)}</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Engagement Rate</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${summary.engagementRatePct.toFixed(1)}%</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
          <tr><td style="padding:8px 10px;border:1px solid #cbd5e1;">Bounce Rate</td><td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">${summary.bounceRatePct.toFixed(1)}%</td><td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(dr)}</td></tr>
        </tbody>
      </table>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">2. Top 5 Pages (${escapeHtml(dr)})</h2>
      <table style="border-collapse:collapse;width:100%;font-size:13px;margin-top:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Page</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Page Views</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Share</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Avg. Time</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Exit Rate</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Date Range</th>
          </tr>
        </thead>
        <tbody>${topPagesRows}</tbody>
      </table>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">3. Top 3 Traffic Sources (${escapeHtml(dr)})</h2>
      <table style="border-collapse:collapse;width:100%;font-size:13px;margin-top:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Traffic Source</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Sessions</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Share</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Engagement Rate</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Avg. Engagement</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Date Range</th>
          </tr>
        </thead>
        <tbody>${topSourcesRows}</tbody>
      </table>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">4. Visitor Journey &amp; Primary Drop-Off (${escapeHtml(dr)})</h2>
      ${dropOffSummary}
      <table style="border-collapse:collapse;width:100%;font-size:13px;margin-top:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Journey Step</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Sessions</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">% of Entry</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Step Drop-Off</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Date Range</th>
          </tr>
        </thead>
        <tbody>${funnelRows}</tbody>
      </table>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">5. Mobile vs. Desktop Comparison (${escapeHtml(dr)})</h2>
      <table style="border-collapse:collapse;width:100%;font-size:13px;margin-top:8px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">Device</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Users</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Sessions</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Avg. Engagement</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Engagement Rate</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Bounce Rate</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;">Conversion Rate</th>
          </tr>
        </thead>
        <tbody>${deviceRows}</tbody>
      </table>

      <h2 style="font-size:18px;margin-top:24px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;">6. Recommendations to Improve Engagement</h2>
      ${recItems}
    </div>
  `.trim();
}

export function buildMarkdownReport(
  datasetName: string,
  summary: AnalyticsSummary,
  recommendations: RecommendationItem[]
): string {
  const dr = summary.dateRangeLabel;
  const lines: string[] = [
    `# Web Traffic Analytics Report`,
    `Dataset: ${datasetName} | Reporting Period: **${dr}** (${summary.totalDays} days)`,
    ``,
    `## 1. Monthly Key Metrics (${dr})`,
    `| Metric | Value | Date Range |`,
    `| :--- | ---: | :--- |`,
    `| Total Users | ${summary.users.toLocaleString()} | ${dr} |`,
    `| Total Sessions | ${summary.sessions.toLocaleString()} | ${dr} |`,
    `| Total Page Views | ${summary.pageViews.toLocaleString()} | ${dr} |`,
    `| Average Engagement Time | ${formatDuration(summary.avgEngagementSec)} | ${dr} |`,
    `| Engagement Rate | ${summary.engagementRatePct.toFixed(1)}% | ${dr} |`,
    `| Bounce Rate | ${summary.bounceRatePct.toFixed(1)}% | ${dr} |`,
    ``,
    `## 2. Top 5 Pages (${dr})`,
    `| Rank & Page | Page Views | Share | Avg. Time | Exit Rate |`,
    `| :--- | ---: | ---: | ---: | ---: |`,
    ...summary.top5Pages.map(
      (p, i) =>
        `| ${i + 1}. ${p.pageTitle} (\`${p.pagePath}\`) | ${p.pageViews.toLocaleString()} | ${p.sharePct.toFixed(1)}% | ${formatDuration(p.avgTimeSec)} | ${p.exitRatePct.toFixed(1)}% |`
    ),
    ``,
    `## 3. Top 3 Traffic Sources (${dr})`,
    `| Source | Sessions | Share | Engagement Rate | Avg. Engagement |`,
    `| :--- | ---: | ---: | ---: | ---: |`,
    ...summary.top3Sources.map(
      (s, i) =>
        `| ${i + 1}. ${s.source} | ${s.sessions.toLocaleString()} | ${s.sharePct.toFixed(1)}% | ${s.engagementRatePct.toFixed(1)}% | ${formatDuration(s.avgEngagementSec)} |`
    ),
    ``,
    `## 4. Visitor Journey & Drop-Off (${dr})`,
    summary.biggestDropOffStep
      ? `**Primary Drop-Off:** Moving from **${summary.biggestDropOffStep.fromLabel}** (${summary.biggestDropOffStep.fromSessions.toLocaleString()} sessions) to **${summary.biggestDropOffStep.toLabel}** (${summary.biggestDropOffStep.toSessions.toLocaleString()} sessions) loses **${summary.biggestDropOffStep.droppedSessions.toLocaleString()} sessions (${summary.biggestDropOffStep.dropOffPct.toFixed(1)}%)**.`
      : '',
    ``,
    `| Step | Sessions | % of Entry | Step Drop-Off |`,
    `| :--- | ---: | ---: | ---: |`,
    ...summary.funnelSteps.map(
      (st, i) =>
        `| ${i + 1}. ${st.label} | ${st.sessions.toLocaleString()} | ${st.pctOfStart.toFixed(1)}% | ${i === 0 ? '—' : `-${st.dropOffCount.toLocaleString()} (${st.dropOffPct.toFixed(1)}%)`} |`
    ),
    ``,
    `## 5. Mobile vs. Desktop Comparison (${dr})`,
    `| Device | Users | Sessions | Avg. Engagement | Engagement Rate | Bounce Rate | Conversion Rate |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...summary.deviceComparison
      .filter((d) => d.device === 'Mobile' || d.device === 'Desktop')
      .map(
        (d) =>
          `| ${d.device} | ${d.users.toLocaleString()} | ${d.sessions.toLocaleString()} (${d.sessionSharePct.toFixed(1)}%) | ${formatDuration(d.avgEngagementSec)} | ${d.engagementRatePct.toFixed(1)}% | ${d.bounceRatePct.toFixed(1)}% | ${d.conversionRatePct.toFixed(1)}% |`
      ),
    ``,
    `## 6. Recommendations to Improve Engagement`,
    ...recommendations.flatMap((r, i) => [
      `### ${i + 1}. ${r.title}`,
      `- **Supporting Data (${dr}):** ${r.finding}`,
      `- **Action:** ${r.action}`,
      `- **Expected Impact:** ${r.expectedImpact}`,
      ``,
    ]),
  ];
  return lines.join('\n');
}

export async function copyRichReportForGoogleDocs(
  datasetName: string,
  summary: AnalyticsSummary,
  recommendations: RecommendationItem[]
): Promise<'rich' | 'plain'> {
  const html = buildGoogleDocsHtml(datasetName, summary, recommendations);
  const plain = buildMarkdownReport(datasetName, summary, recommendations);

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return 'rich';
    } catch {
      // Fallback to plain text
    }
  }
  await navigator.clipboard.writeText(plain);
  return 'plain';
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Exports any Recharts SVG container as a crisp 2x PNG image ready to paste into Google Docs.
 */
export function exportSvgContainerToPng(containerEl: HTMLElement | null, filename: string, title?: string): boolean {
  if (!containerEl) return false;
  const svg = containerEl.querySelector('svg');
  if (!svg) return false;

  const rect = svg.getBoundingClientRect();
  const width = Math.max(600, Math.round(rect.width));
  const height = Math.max(300, Math.round(rect.height));
  const headerHeight = title ? 44 : 16;
  const padding = 24;

  const cloned = svg.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(width));
  cloned.setAttribute('height', String(height));

  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = (width + padding * 2) * scale;
    canvas.height = (height + headerHeight + padding) * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return;
    }

    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width + padding * 2, height + headerHeight + padding);

    if (title) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 15px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(title, padding, 28);
    }

    ctx.drawImage(img, padding, headerHeight, width, height);
    URL.revokeObjectURL(url);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
  };
  img.src = url;
  return true;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
