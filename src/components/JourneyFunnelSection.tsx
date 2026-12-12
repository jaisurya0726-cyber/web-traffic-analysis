import { useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Download, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { AnalyticsSummary, FunnelStepConfig } from '../types/analytics';
import { DEFAULT_FUNNEL_STEPS } from '../utils/analyticsEngine';
import { exportSvgContainerToPng } from '../utils/exportUtils';

interface JourneyFunnelSectionProps {
  summary: AnalyticsSummary;
  funnelConfig: FunnelStepConfig[];
  onChangeFunnelConfig: (next: FunnelStepConfig[]) => void;
}

export function JourneyFunnelSection({
  summary,
  funnelConfig,
  onChangeFunnelConfig,
}: JourneyFunnelSectionProps) {
  const [editingSteps, setEditingSteps] = useState(false);
  const funnelChartRef = useRef<HTMLDivElement>(null);

  const dropOff = summary.biggestDropOffStep;

  const chartData = summary.funnelSteps.map((step, idx) => ({
    step: `${idx + 1}. ${step.label}`,
    retained: step.sessions,
    dropped: step.dropOffCount,
    pctOfStart: Number(step.pctOfStart.toFixed(1)),
  }));

  const handleStepUpdate = (idx: number, field: 'label' | 'matchPrefix', value: string) => {
    const next = funnelConfig.map((item, i) =>
      i === idx
        ? { ...item, [field]: value, exactMatch: field === 'matchPrefix' ? value.trim() === '/' : item.exactMatch }
        : item
    );
    onChangeFunnelConfig(next);
  };

  return (
    <div className="space-y-8">
      {/* Header & Primary Drop-Off Finding */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Visitor Journey &amp; Drop-Off Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Sequential path progression · {summary.dateRangeLabel}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingSteps((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {editingSteps ? 'Done Editing Steps' : 'Customize Steps'}
            </button>
            <button
              type="button"
              onClick={() =>
                exportSvgContainerToPng(
                  funnelChartRef.current,
                  `visitor-journey-funnel-${summary.dateRangeStart}.png`,
                  `Visitor Journey Funnel (${summary.dateRangeLabel})`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export PNG
            </button>
          </div>
        </div>

        {/* Optional Funnel Step Remapper for Uploaded CSVs */}
        {editingSteps && (
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-medium text-slate-700">
                Map journey steps to URL path prefixes in your page_views.csv
              </div>
              <button
                type="button"
                onClick={() => onChangeFunnelConfig(DEFAULT_FUNNEL_STEPS)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Default
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {funnelConfig.map((step, idx) => (
                <div key={step.id} className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-500">
                    Step {idx + 1} Label
                  </label>
                  <input
                    type="text"
                    value={step.label}
                    onChange={(e) => handleStepUpdate(idx, 'label', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-900"
                  />
                  <label className="block text-[11px] font-medium text-slate-500">
                    Path Prefix
                  </label>
                  <input
                    type="text"
                    value={step.matchPrefix}
                    onChange={(e) => handleStepUpdate(idx, 'matchPrefix', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Primary Drop-Off Finding Summary — Clean Hairline Surface (Zero thick left borders) */}
        {dropOff && (
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-medium text-red-700">
                  Primary Drop-Off Point · {summary.dateRangeLabel}
                </div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-900 flex flex-wrap items-center gap-2">
                  <span>{dropOff.fromLabel}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span>{dropOff.toLabel}</span>
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Of the <strong className="font-semibold text-slate-900 tabular-nums">{dropOff.fromSessions.toLocaleString()}</strong> sessions
                  that reached {dropOff.fromLabel}, only{' '}
                  <strong className="font-semibold text-slate-900 tabular-nums">{dropOff.toSessions.toLocaleString()}</strong> advanced to{' '}
                  {dropOff.toLabel}. That represents a loss of{' '}
                  <strong className="font-semibold text-red-700 tabular-nums">
                    {dropOff.droppedSessions.toLocaleString()} sessions ({dropOff.dropOffPct.toFixed(1)}% drop-off)
                  </strong>
                  , making this the steepest attrition step in the visitor journey.
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-md">
                <div className="p-3.5">
                  <div className="text-[11px] text-slate-500">Overall Drop-Off</div>
                  <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-red-700">
                    {dropOff.dropOffPct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    -{dropOff.droppedSessions.toLocaleString()} sessions
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] text-slate-500">Mobile Drop-Off</div>
                  <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
                    {dropOff.mobileDropOffPct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">at this step</div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] text-slate-500">Desktop Drop-Off</div>
                  <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
                    {dropOff.desktopDropOffPct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">at this step</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Funnel Visualization + Step Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Journey Funnel Progression
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {funnelConfig.map((s) => s.label).join(' → ')} · {summary.dateRangeLabel}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-2 bg-blue-700 rounded-xs inline-block" />
              Retained Sessions
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-2 bg-red-200 border border-red-400 rounded-xs inline-block" />
              Dropped From Prior Step
            </span>
          </div>
        </div>

        <div ref={funnelChartRef} className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="step"
                tick={{ fontSize: 12, fill: '#334155' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="retained" name="Sessions Reached" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={46} />
              <Bar dataKey="dropped" name="Dropped From Previous Step" fill="#FCA5A5" radius={[4, 4, 0, 0]} barSize={46} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Structured Funnel Metrics Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Journey Step</th>
                <th className="py-2.5 px-3 text-right">Sessions</th>
                <th className="py-2.5 px-3 text-right">% of Entry</th>
                <th className="py-2.5 px-3 text-right">Step Retention</th>
                <th className="py-2.5 px-3 text-right">Dropped Sessions</th>
                <th className="py-2.5 px-3 text-right">Step Drop-Off</th>
                <th className="py-2.5 pl-3 text-right">Mobile vs Desktop Drop</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.funnelSteps.map((step, idx) => {
                const isWorst =
                  dropOff && idx > 0 && summary.funnelSteps[idx - 1].label === dropOff.fromLabel && step.label === dropOff.toLabel;
                return (
                  <tr
                    key={step.id}
                    className={isWorst ? 'bg-red-50/50' : 'hover:bg-slate-50/80 transition-colors'}
                  >
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">
                        {idx + 1}. {step.label}
                        {isWorst && (
                          <span className="ml-2 text-xs font-medium text-red-700">
                            · Highest drop-off
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-slate-500">{step.matchPrefix}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {step.sessions.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      {step.pctOfStart.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {idx === 0 ? '100.0%' : `${step.stepConversionPct.toFixed(1)}%`}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {idx === 0 ? '—' : `-${step.dropOffCount.toLocaleString()}`}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        isWorst ? 'font-semibold text-red-700' : 'text-slate-700'
                      }`}
                    >
                      {idx === 0 ? '—' : `${step.dropOffPct.toFixed(1)}%`}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      {idx === 0
                        ? '—'
                        : `M ${step.mobileDropOffPct.toFixed(1)}% / D ${step.desktopDropOffPct.toFixed(1)}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Where Visitors Go After Dropping Off */}
      {dropOff && dropOff.exitDestinations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Immediate Next Action After Leaving {dropOff.fromLabel}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Breakdown of the {dropOff.droppedSessions.toLocaleString()} sessions that did not reach {dropOff.toLabel} · {summary.dateRangeLabel}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-y border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Next Destination</th>
                  <th className="py-2.5 px-3 text-right">Sessions</th>
                  <th className="py-2.5 pl-3 text-right">Share of Drop-Off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dropOff.exitDestinations.map((dest) => (
                  <tr key={dest.destination} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{dest.destination}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {dest.count.toLocaleString()}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-600">
                      {dest.sharePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
