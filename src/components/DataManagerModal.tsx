import { useState, type ChangeEvent } from 'react';
import { Check, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import type { DatasetBundle } from '../types/analytics';
import {
  derivePageViewsFromSessions,
  deriveSessionsFromPageViews,
  parsePageViewsCsv,
  parseSessionsCsv,
  serializePageViewsToCsv,
  serializeSessionsToCsv,
} from '../utils/csvParser';
import { triggerFileDownload } from '../utils/exportUtils';

interface DataManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  presets: DatasetBundle[];
  activeDataset: DatasetBundle;
  onSelectDataset: (bundle: DatasetBundle) => void;
}

export function DataManagerModal({
  isOpen,
  onClose,
  presets,
  activeDataset,
  onSelectDataset,
}: DataManagerModalProps) {
  const [sessionsFileText, setSessionsFileText] = useState<string | null>(null);
  const [sessionsFileName, setSessionsFileName] = useState<string>('');
  const [pageViewsFileText, setPageViewsFileText] = useState<string | null>(null);
  const [pageViewsFileName, setPageViewsFileName] = useState<string>('');
  const [customName, setCustomName] = useState('Custom Uploaded Traffic Dataset');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (kind: 'sessions' | 'pageviews') => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    const text = await file.text();
    if (kind === 'sessions') {
      setSessionsFileText(text);
      setSessionsFileName(file.name);
    } else {
      setPageViewsFileText(text);
      setPageViewsFileName(file.name);
    }
  };

  const handleImportCustom = () => {
    if (!sessionsFileText && !pageViewsFileText) {
      setErrorMsg('Upload web_sessions.csv, page_views.csv, or both to import.');
      return;
    }
    try {
      let parsedSessions = sessionsFileText ? parseSessionsCsv(sessionsFileText) : [];
      let parsedPageViews = pageViewsFileText ? parsePageViewsCsv(pageViewsFileText) : [];

      if (parsedSessions.length === 0 && parsedPageViews.length > 0) {
        parsedSessions = deriveSessionsFromPageViews(parsedPageViews);
      }
      if (parsedPageViews.length === 0 && parsedSessions.length > 0) {
        parsedPageViews = derivePageViewsFromSessions(parsedSessions);
      }

      if (parsedSessions.length === 0) {
        setErrorMsg('No valid rows found. Check that your CSV has a header row.');
        return;
      }

      const customBundle: DatasetBundle = {
        id: `custom-${Date.now()}`,
        name: customName.trim() || 'Uploaded Traffic CSV',
        sourceLabel: [sessionsFileName, pageViewsFileName].filter(Boolean).join(' & '),
        description: `Imported ${parsedSessions.length.toLocaleString()} sessions and ${parsedPageViews.length.toLocaleString()} page views.`,
        sessions: parsedSessions,
        pageViews: parsedPageViews,
      };
      onSelectDataset(customBundle);
      onClose();
    } catch {
      setErrorMsg('Could not parse the uploaded CSV files. Please check file formatting.');
    }
  };

  const handleDownloadCsv = (type: 'sessions' | 'pageviews') => {
    if (type === 'sessions') {
      const csv = serializeSessionsToCsv(activeDataset.sessions);
      triggerFileDownload(csv, 'web_sessions.csv', 'text/csv;charset=utf-8;');
    } else {
      const csv = serializePageViewsToCsv(activeDataset.pageViews);
      triggerFileDownload(csv, 'page_views.csv', 'text/csv;charset=utf-8;');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="data-modal-title" className="text-base font-semibold text-slate-900">
              Data Source &amp; CSV Import
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Switch sample datasets, download CSV source files, or upload web_sessions.csv and page_views.csv
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data manager"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Built-in Datasets */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-3">Built-In One-Month Datasets</h3>
            <div className="space-y-2.5">
              {presets.map((preset) => {
                const isSelected = activeDataset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectDataset(preset);
                      onClose();
                    }}
                    className={`w-full text-left p-4 rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50/40'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{preset.name}</span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                          <Check className="w-3.5 h-3.5" />
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{preset.description}</p>
                    <div className="text-[11px] font-mono text-slate-500 mt-2 tabular-nums">
                      {preset.sessions.length.toLocaleString()} sessions · {preset.pageViews.length.toLocaleString()} page views
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Export Current CSV Files */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-xs font-semibold text-slate-700 mb-2">Download Active Source CSVs</h3>
            <p className="text-xs text-slate-500 mb-3">
              Export the exact row-level tables backing every metric in this report.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleDownloadCsv('sessions')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download web_sessions.csv ({activeDataset.sessions.length.toLocaleString()} rows)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCsv('pageviews')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download page_views.csv ({activeDataset.pageViews.length.toLocaleString()} rows)
              </button>
            </div>
          </div>

          {/* Upload Custom CSVs */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-700">Upload Your Own CSV Files</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports course project files (web_sessions.csv, page_views.csv), GA4 exports, or Kaggle traffic datasets. Columns are auto-mapped.
              </p>
            </div>

            <div>
              <label htmlFor="dataset-name-input" className="block text-xs font-medium text-slate-600 mb-1">
                Report Dataset Name
              </label>
              <input
                id="dataset-name-input"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block p-4 border border-dashed border-slate-300 rounded-md hover:border-blue-600 hover:bg-slate-50/60 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <FileSpreadsheet className="w-4 h-4 text-blue-700" />
                  web_sessions.csv
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {sessionsFileName ? `Selected: ${sessionsFileName}` : 'Click to select sessions CSV'}
                </p>
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange('sessions')} />
              </label>

              <label className="block p-4 border border-dashed border-slate-300 rounded-md hover:border-blue-600 hover:bg-slate-50/60 transition-colors cursor-pointer">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                  page_views.csv
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {pageViewsFileName ? `Selected: ${pageViewsFileName}` : 'Click to select page views CSV'}
                </p>
                <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange('pageviews')} />
              </label>
            </div>

            {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportCustom}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Analyze Uploaded CSVs
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
