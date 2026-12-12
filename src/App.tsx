import { useMemo, useState } from 'react';
import {
  BarChart3,
  FileText,
  GitBranch,
  Lightbulb,
  Menu,
  MonitorSmartphone,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { getSampleDatasets } from './data/sampleDatasets';
import type { DatasetBundle, DeviceCategory, FunnelStepConfig, RecommendationItem } from './types/analytics';
import { computeAnalytics, DEFAULT_FUNNEL_STEPS } from './utils/analyticsEngine';
import { OverviewSection } from './components/OverviewSection';
import { JourneyFunnelSection } from './components/JourneyFunnelSection';
import { DeviceComparisonSection } from './components/DeviceComparisonSection';
import { RecommendationsSection } from './components/RecommendationsSection';
import { GoogleDocsReportSection } from './components/GoogleDocsReportSection';
import { DataManagerModal } from './components/DataManagerModal';

type NavTab = 'overview' | 'journey' | 'devices' | 'recommendations' | 'report';

const NAV_ITEMS: Array<{ id: NavTab; label: string; breadcrumb: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Overview', breadcrumb: 'Overview & Key Metrics', icon: BarChart3 },
  { id: 'journey', label: 'Visitor Journey', breadcrumb: 'Visitor Journey & Drop-Off', icon: GitBranch },
  { id: 'devices', label: 'Mobile vs. Desktop', breadcrumb: 'Mobile vs. Desktop', icon: MonitorSmartphone },
  { id: 'recommendations', label: 'Recommendations', breadcrumb: 'Engagement Recommendations', icon: Lightbulb },
  { id: 'report', label: 'Google Docs Report', breadcrumb: 'Google Docs Report', icon: FileText },
];

export default function App() {
  const presets = useMemo(() => getSampleDatasets(), []);
  const [activeDataset, setActiveDataset] = useState<DatasetBundle>(presets[0]);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);

  // Filters
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [deviceFilter, setDeviceFilter] = useState<'All' | DeviceCategory>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');

  // Editable funnel steps & recommendation overrides
  const [funnelConfig, setFunnelConfig] = useState<FunnelStepConfig[]>(DEFAULT_FUNNEL_STEPS);
  const [recOverrides, setRecOverrides] = useState<Record<string, Partial<RecommendationItem>>>({});

  // Determine dataset date bounds & distinct sources
  const datasetBounds = useMemo(() => {
    const dates = activeDataset.sessions.map((s) => s.date).sort();
    const sources = Array.from(new Set(activeDataset.sessions.map((s) => s.traffic_source))).sort();
    return {
      minDate: dates[0] || '',
      maxDate: dates[dates.length - 1] || '',
      sources,
    };
  }, [activeDataset]);

  const effectiveStart = startDate || datasetBounds.minDate;
  const effectiveEnd = endDate || datasetBounds.maxDate;

  const summary = useMemo(
    () =>
      computeAnalytics(
        activeDataset.sessions,
        activeDataset.pageViews,
        {
          startDate: effectiveStart,
          endDate: effectiveEnd,
          deviceFilter,
          sourceFilter,
        },
        funnelConfig
      ),
    [activeDataset, effectiveStart, effectiveEnd, deviceFilter, sourceFilter, funnelConfig]
  );

  const mergedRecommendations = useMemo(() => {
    return summary.recommendations.map((rec) => ({
      ...rec,
      ...(recOverrides[rec.id] || {}),
    }));
  }, [summary.recommendations, recOverrides]);

  const hasFiltersActive =
    (startDate !== '' && startDate !== datasetBounds.minDate) ||
    (endDate !== '' && endDate !== datasetBounds.maxDate) ||
    deviceFilter !== 'All' ||
    sourceFilter !== 'All';

  const handleSelectDataset = (next: DatasetBundle) => {
    setActiveDataset(next);
    setStartDate('');
    setEndDate('');
    setDeviceFilter('All');
    setSourceFilter('All');
    setRecOverrides({});
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setDeviceFilter('All');
    setSourceFilter('All');
  };

  const handleUpdateRec = (id: string, patch: Partial<RecommendationItem>) => {
    setRecOverrides((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Desktop Sidebar (248px) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Meridian
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Quiet Footer */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Active Dataset</div>
            <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate" title={activeDataset.name}>
              {activeDataset.name}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
              {activeDataset.sessions.length.toLocaleString()} sessions · {activeDataset.pageViews.length.toLocaleString()} views
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDataModalOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import / Switch CSV
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[260px] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-base font-bold text-slate-900">Meridian</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md ${
                      isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setDataModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md"
              >
                <Upload className="w-3.5 h-3.5" />
                Import / Switch CSV
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Single Primary CTA on Right */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-5 lg:px-8 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Web Traffic Analytics</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{currentNav.breadcrumb}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export to Google Docs
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 lg:px-8 py-6 space-y-6">
          {/* Workspace Filter Bar (below Top Bar, never inside header) */}
          <div className="no-print bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Date Range */}
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="date-start" className="text-slate-500 font-medium whitespace-nowrap">
                  Period
                </label>
                <input
                  id="date-start"
                  type="date"
                  min={datasetBounds.minDate}
                  max={effectiveEnd}
                  value={effectiveStart}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-800"
                />
                <span className="text-slate-400">–</span>
                <input
                  id="date-end"
                  type="date"
                  min={effectiveStart}
                  max={datasetBounds.maxDate}
                  value={effectiveEnd}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-800"
                />
              </div>

              {/* Device Segmented Control */}
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md" role="group" aria-label="Device filter">
                {(['All', 'Mobile', 'Desktop'] as const).map((dev) => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => setDeviceFilter(dev)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      deviceFilter === dev
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {dev}
                  </button>
                ))}
              </div>

              {/* Traffic Source Selector */}
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="source-select" className="text-slate-500 font-medium whitespace-nowrap">
                  Source
                </label>
                <select
                  id="source-select"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-800"
                >
                  <option value="All">All Sources</option>
                  {datasetBounds.sources.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
              {hasFiltersActive && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-blue-700 font-medium hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Filters
                </button>
              )}
              <span>
                Showing <strong className="font-mono text-slate-800">{summary.sessions.toLocaleString()}</strong> sessions
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setDataModalOpen(true)}
                className="text-slate-700 font-medium hover:text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
              >
                Switch / Upload CSV
              </button>
            </div>
          </div>

          {/* Empty State if filters yield zero sessions */}
          {summary.sessions === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
              <h2 className="text-base font-semibold text-slate-900">No sessions match the active filters</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Adjust the date range, device filter, or traffic source to inspect visitor metrics.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && <OverviewSection summary={summary} />}
              {activeTab === 'journey' && (
                <JourneyFunnelSection
                  summary={summary}
                  funnelConfig={funnelConfig}
                  onChangeFunnelConfig={setFunnelConfig}
                />
              )}
              {activeTab === 'devices' && <DeviceComparisonSection summary={summary} />}
              {activeTab === 'recommendations' && (
                <RecommendationsSection
                  summary={summary}
                  recommendations={mergedRecommendations}
                  hasCustomEdits={Object.keys(recOverrides).length > 0}
                  onUpdateRecommendation={handleUpdateRec}
                  onResetRecommendations={() => setRecOverrides({})}
                  onOpenReport={() => setActiveTab('report')}
                />
              )}
              {activeTab === 'report' && (
                <GoogleDocsReportSection
                  datasetName={activeDataset.name}
                  sourceLabel={activeDataset.sourceLabel}
                  summary={summary}
                  recommendations={mergedRecommendations}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Data Manager & CSV Import Modal */}
      <DataManagerModal
        isOpen={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        presets={presets}
        activeDataset={activeDataset}
        onSelectDataset={handleSelectDataset}
      />
    </div>
  );
}
