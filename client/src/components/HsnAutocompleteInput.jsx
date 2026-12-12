import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  loadHsnSearchDataLazy,
  loadSacSearchDataLazy,
  searchHsnItems,
  searchSacItems
} from '../utils/hsnSearch';

/**
 * Lazy HSN/SAC autocomplete input for CreateInvoice line items.
 * - On focus: loads ONLY HSN data (index-light.json).
 * - Loads SAC data (sac.json) ONLY if the user types digits starting with "99"
 *   or explicitly switches the dropdown tab to "SAC (Services)".
 * - Selecting a code sets ONLY item.hsnCode and never alters GST rate.
 */
export default function HsnAutocompleteInput({
  value = '',
  onChange,
  dataRule46Field,
  hasWarningHighlight = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('HSN'); // 'HSN' | 'SAC'
  const [hsnState, setHsnState] = useState({ loading: false, items: null, lookupMap: null });
  const [sacState, setSacState] = useState({ loading: false, items: null });
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const ensureHsnLoaded = async () => {
    if (hsnState.items || hsnState.loading) return;
    setHsnState((prev) => ({ ...prev, loading: true }));
    try {
      const data = await loadHsnSearchDataLazy();
      setHsnState({ loading: false, items: data.items || [], lookupMap: data.lookupMap });
    } catch {
      setHsnState((prev) => ({ ...prev, loading: false }));
    }
  };

  const ensureSacLoaded = async () => {
    if (sacState.items || sacState.loading) return;
    setSacState((prev) => ({ ...prev, loading: true }));
    try {
      const data = await loadSacSearchDataLazy();
      setSacState({ loading: false, items: data.items || [] });
    } catch {
      setSacState((prev) => ({ ...prev, loading: false }));
    }
  };

  // Trigger SAC fetch automatically ONLY when user types digits starting with "99" or selects SAC tab
  useEffect(() => {
    if (!isOpen) return;
    const q = String(value || '').trim();
    if (mode === 'SAC' || /^99\d*$/.test(q)) {
      ensureSacLoaded();
    }
  }, [isOpen, mode, value]);

  const effectiveMode = /^99\d*$/.test(String(value || '').trim()) ? 'SAC' : mode;

  const suggestions = useMemo(() => {
    const q = String(value || '').trim();
    if (!q || !isOpen) return [];

    if (effectiveMode === 'SAC') {
      if (!sacState.items) return [];
      return searchSacItems(q, sacState.items, { limit: 8 }).map((s) => ({ ...s, kind: 'SAC' }));
    }

    if (!hsnState.items) return [];
    return searchHsnItems(q, hsnState.items, {
      limit: 8,
      lookupMap: hsnState.lookupMap
    }).map((h) => ({ ...h, kind: 'HSN' }));
  }, [value, isOpen, effectiveMode, hsnState, sacState]);

  const isLoading = effectiveMode === 'SAC' ? sacState.loading : hsnState.loading;

  return (
    <div className="relative" ref={containerRef}>
      <input
        type="text"
        maxLength={40}
        data-rule46-field={dataRule46Field}
        placeholder="e.g. 8471 or search"
        value={value}
        onFocus={() => {
          setIsOpen(true);
          ensureHsnLoaded();
        }}
        onChange={(e) => {
          setIsOpen(true);
          onChange(e.target.value);
        }}
        onBlur={() => {
          const raw = String(value || '').trim();
          if (/^[\d\s]+$/.test(raw)) {
            const compact = raw.replace(/\s+/g, '');
            if (compact !== value) onChange(compact);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setIsOpen(false);
        }}
        className={`w-full px-2 py-1.5 rounded-lg border font-mono font-semibold text-xs ${
          hasWarningHighlight
            ? 'border-amber-300 bg-amber-50/40 text-amber-900 focus:border-amber-500'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
        autoComplete="off"
      />

      {isOpen && (
        <div
          className="absolute z-40 left-0 mt-1 w-72 sm:w-80 max-w-[calc(100vw-2rem)] max-h-64 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-xl text-left"
          role="listbox"
        >
          {/* Goods vs Services toggle (loads SAC only when clicked or "99..." typed) */}
          <div className="sticky top-0 bg-slate-50 border-b border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-2 z-10">
            <span className="text-[10px] font-bold uppercase text-slate-500">Code Type:</span>
            <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setMode('HSN');
                  ensureHsnLoaded();
                }}
                className={`px-2 py-0.5 rounded transition-colors ${
                  effectiveMode === 'HSN' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                HSN (Goods)
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setMode('SAC');
                  ensureSacLoaded();
                }}
                className={`px-2 py-0.5 rounded transition-colors ${
                  effectiveMode === 'SAC' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                SAC (Services)
              </button>
            </div>
          </div>

          {!String(value || '').trim() ? (
            <div className="px-3 py-2.5 text-[11px] text-slate-500">
              {effectiveMode === 'SAC'
                ? 'Service naam ya 99xx code type karein...'
                : 'Item ka naam (jaise mobile, rice, fan) ya HSN digits type karein...'}
            </div>
          ) : isLoading ? (
            <div className="px-3 py-2.5 text-[11px] text-slate-500">Loading {effectiveMode} codes...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-slate-500">Koi matching {effectiveMode} code nahi mila.</div>
          ) : (
            <div className="py-1">
              {suggestions.map((sug) => (
                <button
                  key={`${sug.kind}-${sug.code}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(sug.code);
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-indigo-50/70 border-b border-slate-50 last:border-0 flex items-start gap-2 transition-colors"
                >
                  <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono font-bold text-[10px] shrink-0 mt-0.5">
                    {sug.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-slate-800 line-clamp-2 leading-snug">
                      {sug.description}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[9px] text-slate-400 font-bold uppercase">{sug.kind}</span>
                      {sug.isPopular && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                          Popular
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
