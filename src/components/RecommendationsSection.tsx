import { useState } from 'react';
import { Check, Pencil, RotateCcw } from 'lucide-react';
import type { AnalyticsSummary, RecommendationItem } from '../types/analytics';

interface RecommendationsSectionProps {
  summary: AnalyticsSummary;
  recommendations: RecommendationItem[];
  hasCustomEdits: boolean;
  onUpdateRecommendation: (id: string, patch: Partial<RecommendationItem>) => void;
  onResetRecommendations: () => void;
  onOpenReport: () => void;
}

export function RecommendationsSection({
  summary,
  recommendations,
  hasCustomEdits,
  onUpdateRecommendation,
  onResetRecommendations,
  onOpenReport,
}: RecommendationsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Data-Backed Recommendations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            3 prioritized actions tied directly to observed figures · {summary.dateRangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {hasCustomEdits && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                onResetRecommendations();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Computed
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReport}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Preview in Google Docs Report
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec, index) => {
          const isEditing = editingId === rec.id;

          return (
            <article
              key={rec.id}
              className="bg-white border border-slate-200 rounded-lg p-6 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-[260px]">
                  <div className="text-xs text-slate-500 tabular-nums">
                    <span>{rec.category}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono text-slate-700">{rec.evidenceMetric}</span>
                  </div>

                  {isEditing ? (
                    <input
                      type="text"
                      value={rec.title}
                      onChange={(e) => onUpdateRecommendation(rec.id, { title: e.target.value })}
                      className="mt-1 w-full px-3 py-1.5 text-base font-semibold border border-slate-300 rounded-md text-slate-900"
                    />
                  ) : (
                    <h3 className="text-base font-semibold text-slate-900">
                      0{index + 1}. {rec.title}
                    </h3>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setEditingId(isEditing ? null : rec.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEditing ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Save
                    </>
                  ) : (
                    <>
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Wording
                    </>
                  )}
                </button>
              </div>

              <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    Supporting Data ({summary.dateRangeLabel})
                  </div>
                  {isEditing ? (
                    <textarea
                      rows={4}
                      value={rec.finding}
                      onChange={(e) => onUpdateRecommendation(rec.id, { finding: e.target.value })}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md text-slate-800"
                    />
                  ) : (
                    <p className="text-sm text-slate-600 leading-relaxed tabular-nums">{rec.finding}</p>
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    Recommended Action
                  </div>
                  {isEditing ? (
                    <textarea
                      rows={4}
                      value={rec.action}
                      onChange={(e) => onUpdateRecommendation(rec.id, { action: e.target.value })}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md text-slate-800"
                    />
                  ) : (
                    <p className="text-sm text-slate-600 leading-relaxed">{rec.action}</p>
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">
                    Expected Outcome
                  </div>
                  {isEditing ? (
                    <textarea
                      rows={4}
                      value={rec.expectedImpact}
                      onChange={(e) => onUpdateRecommendation(rec.id, { expectedImpact: e.target.value })}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md text-slate-800"
                    />
                  ) : (
                    <p className="text-sm text-slate-700 leading-relaxed tabular-nums font-medium">
                      {rec.expectedImpact}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
