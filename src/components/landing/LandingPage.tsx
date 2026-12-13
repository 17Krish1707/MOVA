import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Loader2,
} from 'lucide-react';
import { MovaLogo } from '../common/MovaLogo';

interface LandingPageProps {
  onExploreWorkspace: () => Promise<void>;
  onNavigateStaff: () => void;
  isEnteringWorkspace: boolean;
  entryError: string | null;
  sessionNotice?: string | null;
  hasActiveSession?: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreWorkspace,
  onNavigateStaff,
  isEnteringWorkspace,
  entryError,
  sessionNotice,
  hasActiveSession = false,
}) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col overflow-x-hidden relative">
      {/* Subtle coordinate grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Minimal Top Navigation */}
      <header className="relative z-20 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <MovaLogo size="sm" subtitle="Operations Platform" />

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onNavigateStaff}
              className="px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={onExploreWorkspace}
              disabled={isEnteringWorkspace}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-60"
            >
              {isEnteringWorkspace ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Opening...</span>
                </>
              ) : (
                <>
                  <span>{hasActiveSession ? 'Open Workspace' : 'Open Workspace'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Single-Viewport Main Hero */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="mx-auto max-w-[1360px] w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-md border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] text-sky-300 uppercase">
                <Compass className="w-3.5 h-3.5 text-sky-400" />
                Last-Mile Delivery Operations
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[3.25rem] font-extrabold tracking-tight text-slate-100 leading-[1.06]">
                Move every delivery with precision.
              </h1>

              <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-md">
                Coordinate deliveries, manage your fleet, plan routes and monitor operational performance from one unified workspace.
              </p>

              {(entryError || sessionNotice) && (
                <div
                  role={entryError ? 'alert' : 'status'}
                  className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                    entryError
                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{entryError || sessionNotice}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onExploreWorkspace}
                  disabled={isEnteringWorkspace}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-60"
                >
                  {isEnteringWorkspace ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Preparing Workspace...
                    </>
                  ) : (
                    <>
                      {hasActiveSession ? 'Continue to Workspace' : 'Open Workspace'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNavigateStaff}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-lg text-sm font-semibold border border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Staff Sign In
                </button>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Interactive workspace · Sample operational data. Changes in the public sandbox are isolated from production and may be visible to other visitors.
              </p>
            </div>

            {/* Right Route Visualization & Sample Manifest Preview */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-slate-900/95 shadow-2xl overflow-hidden">
                {/* Window Chrome */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/90">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-700 shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-700 shrink-0" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-700 shrink-0" />
                    <span className="ml-2 font-mono text-[11px] text-slate-400 truncate">
                      mova / dispatch-console
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400 shrink-0">
                    Sample Topology
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Prominent Route Corridor SVG */}
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-4 sm:p-5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                      <span>MULTI-STOP DISPATCH CORRIDOR</span>
                      <span className="text-emerald-400">STOP-01 COMPLETED</span>
                    </div>
                    <svg
                      viewBox="0 0 580 155"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-full h-auto"
                      role="img"
                      aria-label="MOVA multi-stop delivery route network preview"
                    >
                      {/* Secondary feeder corridors */}
                      <path
                        d="M46 108 C120 108, 138 42, 215 42 L360 42 C430 42, 455 92, 534 92"
                        stroke="#1E293B"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                      />
                      <path
                        d="M46 108 L168 108 C240 108, 275 118, 360 118 L534 92"
                        stroke="#1E293B"
                        strokeWidth="2"
                      />

                      {/* Primary active route */}
                      <path
                        d="M46 108 C118 108, 140 64, 215 64 L360 64 C428 64, 455 34, 534 34"
                        stroke="#0EA5E9"
                        strokeWidth="2.75"
                        strokeLinecap="round"
                      />

                      {/* Origin Hub */}
                      <circle cx="46" cy="108" r="9" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                      <circle cx="46" cy="108" r="3.5" fill="#38BDF8" />
                      <text x="26" y="134" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        HUB-01
                      </text>

                      {/* Stop 1 Completed */}
                      <circle cx="215" cy="64" r="8" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
                      <circle cx="215" cy="64" r="3.2" fill="#10B981" />
                      <text x="191" y="90" fill="#10B981" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        STOP-01
                      </text>

                      {/* Stop 2 Active */}
                      <circle cx="360" cy="64" r="8" fill="#0F172A" stroke="#0EA5E9" strokeWidth="2" />
                      <circle cx="360" cy="64" r="3.2" fill="#38BDF8" />
                      <text x="336" y="90" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        STOP-02
                      </text>

                      {/* Stop 3 Destination */}
                      <circle
                        cx="534"
                        cy="34"
                        r="12"
                        stroke="#0EA5E9"
                        strokeOpacity="0.35"
                        strokeWidth="2"
                        className="motion-safe:animate-pulse"
                      />
                      <circle cx="534" cy="34" r="6" fill="#0EA5E9" />
                      <circle cx="534" cy="34" r="2" fill="#E0F2FE" />
                      <text x="514" y="62" fill="#38BDF8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        STOP-03
                      </text>
                    </svg>
                  </div>

                  {/* Sample Manifest Preview */}
                  <div className="rounded-lg border border-slate-800 bg-slate-950/75 divide-y divide-slate-800/80 text-xs">
                    <div className="px-3.5 py-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span>Sample Manifest Preview</span>
                      <span>Status</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-semibold text-sky-400 shrink-0">
                          MOV-DEMO-0002
                        </span>
                        <span className="text-slate-300 truncate">
                          Horizon Diagnostics · Santacruz West
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-sky-500/20 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-400">
                        In Transit
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-semibold text-sky-400 shrink-0">
                          MOV-DEMO-0006
                        </span>
                        <span className="text-slate-300 truncate">
                          Metro Office Supplies · Lower Parel
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-400">
                        Delayed
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-semibold text-sky-400 shrink-0">
                          MOV-DEMO-0009
                        </span>
                        <span className="text-slate-300 truncate">
                          Crestline Books · Dadar West
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                        Pending
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compact Bottom Capability Strip */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-slate-950/90">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="font-mono text-[11px] text-slate-400 tracking-wide text-center sm:text-left">
            Deliveries · Fleet · Dispatch · Routes · Incidents · Analytics
          </div>
          <div className="text-[11px] text-slate-500">
            MOVA Last-Mile Operations Platform
          </div>
        </div>
      </footer>
    </div>
  );
};
