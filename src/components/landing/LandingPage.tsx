import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Compass,
  Menu,
  Package,
  Route as RouteIcon,
  Send,
  ShieldAlert,
  Truck,
  Users,
  X,
  AlertCircle,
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

type ShowcaseTab = 'overview' | 'routes' | 'analytics';

const CAPABILITIES = [
  {
    id: 'deliveries',
    title: 'Delivery Management',
    tag: 'MANIFEST LIFECYCLE',
    icon: Package,
    featured: true,
    description:
      'Create, search, filter, and track delivery manifests with unique tracking-code enforcement, priority levels, package weights, and guarded terminal status transitions.',
    highlights: [
      'Unique tracking-code indexing',
      'Pending, in-transit, delayed, delivered & cancelled states',
      'Terminal record immutability',
    ],
  },
  {
    id: 'dispatch',
    title: 'Dispatch Coordination',
    tag: 'ATOMIC PAIRING',
    icon: Send,
    featured: false,
    description:
      'Pair unassigned deliveries with active available drivers and idle vehicles inside MongoDB transactions, preventing concurrent double-booking.',
  },
  {
    id: 'routes',
    title: 'Route & Stop Management',
    tag: 'MULTI-STOP',
    icon: RouteIcon,
    featured: false,
    description:
      'Build ordered multi-stop routes from pending deliveries, reorder planned stops, track live stop completion, and automatically release fleet resources on the final drop.',
  },
  {
    id: 'drivers',
    title: 'Driver Management',
    tag: 'ROSTER & DROPS',
    icon: Users,
    featured: false,
    description:
      'Track driver availability, vehicle pairings, soft-deactivation history, and daily completed drops aggregated from real delivery timestamps.',
  },
  {
    id: 'vehicles',
    title: 'Fleet & Vehicle Management',
    tag: 'CAPACITY & STATUS',
    icon: Truck,
    featured: false,
    description:
      'Manage Electric Vans, EV Trucks, Cargo Bikes, and Standard Vans with normalized plate uniqueness, payload capacity, and maintenance states.',
  },
  {
    id: 'incidents',
    title: 'Incident Management',
    tag: 'EXCEPTIONS',
    icon: ShieldAlert,
    featured: false,
    description:
      'Log traffic delays, customer unavailability, vehicle malfunctions, and address errors linked to deliveries, with immutable resolution audit notes.',
  },
  {
    id: 'analytics',
    title: 'Operational Analytics',
    tag: 'AGGREGATED INSIGHTS',
    icon: BarChart3,
    featured: true,
    description:
      'Server-side MongoDB aggregations across 7-day, 30-day, 90-day, and all-time UTC windows covering completion rates, daily created volume, fleet utilization, and route durations.',
    highlights: [
      'Zero-denominator-safe completion rate',
      'Live fleet activation vs operational status',
      'UTC daily volume bucketing',
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Organize deliveries',
    detail:
      'Capture customer manifests with validated tracking codes, package counts, weights, and priority tiers.',
  },
  {
    step: '02',
    title: 'Coordinate drivers & vehicles',
    detail:
      'Keep driver duty statuses and vehicle availability synchronized so dispatchers only select ready resources.',
  },
  {
    step: '03',
    title: 'Dispatch & monitor routes',
    detail:
      'Assign single orders or multi-stop routes transactionally, reorder planned stops, and complete drops in sequence.',
  },
  {
    step: '04',
    title: 'Resolve incidents & analyse',
    detail:
      'Log operational exceptions, lock resolved records, and inspect time-windowed performance across the fleet.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreWorkspace,
  onNavigateStaff,
  isEnteringWorkspace,
  entryError,
  sessionNotice,
  hasActiveSession = false,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('overview');

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      {/* 1. Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#platform"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('platform');
            }}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
          >
            <MovaLogo size="sm" subtitle="Operations Platform" />
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300"
          >
            <a
              href="#platform"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('platform');
              }}
              className="hover:text-sky-400 transition-colors focus:outline-none focus-visible:text-sky-400"
            >
              Platform
            </a>
            <a
              href="#capabilities"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('capabilities');
              }}
              className="hover:text-sky-400 transition-colors focus:outline-none focus-visible:text-sky-400"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('workflow');
              }}
              className="hover:text-sky-400 transition-colors focus:outline-none focus-visible:text-sky-400"
            >
              How it works
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateStaff}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={onExploreWorkspace}
              disabled={isEnteringWorkspace}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-60"
            >
              {isEnteringWorkspace ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Opening...
                </>
              ) : (
                <>
                  {hasActiveSession ? 'Open workspace' : 'Explore the workspace'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-slate-300">
              <a
                href="#platform"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('platform');
                }}
                className="px-2 py-1.5 rounded-md hover:bg-slate-900"
              >
                Platform
              </a>
              <a
                href="#capabilities"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('capabilities');
                }}
                className="px-2 py-1.5 rounded-md hover:bg-slate-900"
              >
                Capabilities
              </a>
              <a
                href="#workflow"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('workflow');
                }}
                className="px-2 py-1.5 rounded-md hover:bg-slate-900"
              >
                How it works
              </a>
            </div>
            <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void onExploreWorkspace();
                }}
                disabled={isEnteringWorkspace}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-60"
              >
                {isEnteringWorkspace ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Opening workspace...
                  </>
                ) : (
                  <>
                    {hasActiveSession ? 'Open workspace' : 'Explore the workspace'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateStaff();
                }}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 border border-slate-800"
              >
                Staff Sign In
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. Hero Section */}
        <section
          id="platform"
          className="relative border-b border-slate-800/80 overflow-hidden"
        >
          {/* Restrained coordinate grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-md border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] text-sky-300 uppercase">
                  <Compass className="w-3.5 h-3.5 text-sky-400" />
                  Last-Mile Delivery Operations
                </div>

                <h1 className="text-3xl sm:text-5xl xl:text-[3.25rem] font-extrabold tracking-tight text-slate-100 leading-[1.08]">
                  Move every delivery with precision.
                </h1>

                <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-lg">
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
                        {hasActiveSession ? 'Open workspace' : 'Explore the workspace'}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <a
                    href="#capabilities"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('capabilities');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold border border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    Discover the platform
                  </a>
                </div>

                <p className="text-xs text-slate-500 font-mono">
                  Interactive workspace · Sample operational data
                </p>
              </div>

              {/* Right Product Preview & Route Visual */}
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 shadow-2xl overflow-hidden">
                  {/* Window Top Bar */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/80">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                      <span className="ml-2 font-mono text-[11px] text-slate-400">
                        mova / operations-console
                      </span>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
                      Console Preview · Sample Topology
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Route Corridor Topology SVG */}
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                        <span>MULTI-STOP DISPATCH CORRIDOR</span>
                        <span className="text-emerald-400">STOP-01 COMPLETED</span>
                      </div>
                      <svg
                        viewBox="0 0 560 130"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-full h-auto"
                        role="img"
                        aria-label="MOVA multi-stop delivery corridor diagram"
                      >
                        <path
                          d="M44 88 C115 88, 130 38, 200 38 L345 38 C410 38, 435 76, 512 76"
                          stroke="#1E293B"
                          strokeWidth="2"
                          strokeDasharray="5 5"
                        />
                        <path
                          d="M44 88 C115 88, 135 56, 205 56 L345 56 C410 56, 435 32, 512 32"
                          stroke="#0EA5E9"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle cx="44" cy="88" r="8" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                        <circle cx="44" cy="88" r="3" fill="#38BDF8" />
                        <text x="26" y="112" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                          HUB-01
                        </text>

                        <circle cx="205" cy="56" r="7" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
                        <circle cx="205" cy="56" r="3" fill="#10B981" />
                        <text x="182" y="80" fill="#10B981" fontSize="10" fontFamily="JetBrains Mono, monospace">
                          STOP-01
                        </text>

                        <circle cx="345" cy="56" r="7" fill="#0F172A" stroke="#0EA5E9" strokeWidth="2" />
                        <circle cx="345" cy="56" r="3" fill="#38BDF8" />
                        <text x="322" y="80" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                          STOP-02
                        </text>

                        <circle
                          cx="512"
                          cy="32"
                          r="11"
                          stroke="#0EA5E9"
                          strokeOpacity="0.35"
                          strokeWidth="2"
                          className="motion-safe:animate-pulse"
                        />
                        <circle cx="512" cy="32" r="5.5" fill="#0EA5E9" />
                        <text x="494" y="58" fill="#38BDF8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                          STOP-03
                        </text>
                      </svg>
                    </div>

                    {/* Sample Manifest Rows */}
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 divide-y divide-slate-800/80 text-xs">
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
        </section>

        {/* 3. Product Capabilities (All 7 MOVA Modules) */}
        <section id="capabilities" className="border-b border-slate-800/80 bg-slate-900/25">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-3">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-400">
                Platform Modules
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                Every operational workflow, backed by transactional integrity.
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Built around seven tightly integrated modules that coordinate manifests, fleet availability, route execution, exception handling, and operational reporting.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <article
                    key={cap.id}
                    className={`rounded-xl border border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-colors p-6 flex flex-col justify-between gap-4 ${
                      cap.featured ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="w-9 h-9 rounded-lg border border-slate-800 bg-slate-950 flex items-center justify-center text-sky-400">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-500">
                          {cap.tag}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-100">{cap.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {cap.description}
                      </p>
                    </div>

                    {cap.highlights && (
                      <ul className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-300">
                        {cap.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. How MOVA Works */}
        <section id="workflow" className="border-b border-slate-800/80">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-xl space-y-3">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-400">
                  Operational Flow
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                  From manifest intake to final proof of delivery.
                </h2>
              </div>
              <p className="text-xs text-slate-400 max-w-sm">
                Each step preserves historical driver and vehicle attribution while preventing conflicting assignments.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {WORKFLOW_STEPS.map((item, idx) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                      {item.step}
                    </span>
                    {idx < WORKFLOW_STEPS.length - 1 && (
                      <ChevronRight className="hidden lg:block w-4 h-4 text-slate-700" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Interactive Product Showcase */}
        <section className="border-b border-slate-800/80 bg-slate-900/25">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-400">
                  Product Showcase
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                  Inspect the console before you enter.
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Console preview tabs"
                className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1 self-start"
              >
                {(
                  [
                    { id: 'overview', label: 'Overview' },
                    { id: 'routes', label: 'Routes' },
                    { id: 'analytics', label: 'Analytics' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === tab.id}
                    onClick={() => setShowcaseTab(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      showcaseTab === tab.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              {showcaseTab === 'overview' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">
                      Operations Overview Layout (Sample Preview)
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      KPIs · Recent Orders · Fleet Readiness
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: 'Active Deliveries', val: 'In Transit + Delayed' },
                      { label: 'Pending Dispatch', val: 'Unassigned Queue' },
                      { label: 'Delayed', val: 'Exception Watch' },
                      { label: 'Delivered', val: 'Completed Drops' },
                      { label: 'Completion Rate', val: 'Excludes Cancelled' },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          {card.label}
                        </div>
                        <div className="text-xs font-mono text-sky-400">{card.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showcaseTab === 'routes' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">
                      Multi-Stop Route Execution (Sample Preview)
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      Planned · In Progress · Completed
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <span className="font-mono text-emerald-400 font-semibold">STOP 01</span>
                      <div className="font-semibold text-slate-200">Completed Drop</div>
                      <p className="text-slate-400">
                        Marks delivery delivered with timestamp & driver attribution while keeping vehicle occupied if stops remain.
                      </p>
                    </div>
                    <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3.5 space-y-1.5">
                      <span className="font-mono text-sky-400 font-semibold">STOP 02</span>
                      <div className="font-semibold text-slate-200">Active Next Stop</div>
                      <p className="text-slate-400">
                        Highlighted in route drawer; transactional completion updates delivery and route progress atomically.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <span className="font-mono text-slate-400 font-semibold">STOP 03</span>
                      <div className="font-semibold text-slate-200">Final Release</div>
                      <p className="text-slate-400">
                        Final stop marks route completed and releases driver and vehicle back to available/idle.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {showcaseTab === 'analytics' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">
                      MongoDB-Aggregated Operational Analytics (Sample Preview)
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      7d · 30d · 90d · All Time (UTC)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <div className="font-semibold text-slate-200">Delivery Volume & Mix</div>
                      <p className="text-slate-400">
                        UTC daily created volume, status breakdown, priority mix, and zero-safe completion rate.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <div className="font-semibold text-slate-200">Fleet Utilization</div>
                      <p className="text-slate-400">
                        Live driver & vehicle snapshots paired with period delivery attributions and active load counts.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 space-y-1.5">
                      <div className="font-semibold text-slate-200">Routes & Incidents</div>
                      <p className="text-slate-400">
                        Stop completion rates, average route duration, incident severity distribution, and resolution time.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Final CTA */}
        <section className="border-b border-slate-800/80">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                  Step inside the MOVA dispatch workspace.
                </h2>
                <p className="text-sm text-slate-400">
                  Create manifests, assign drivers and vehicles, execute multi-stop routes, and inspect live operational analytics with zero sign-up friction.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onExploreWorkspace}
                  disabled={isEnteringWorkspace}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-60"
                >
                  {isEnteringWorkspace ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Opening...
                    </>
                  ) : (
                    <>
                      {hasActiveSession ? 'Open workspace' : 'Explore the workspace'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onNavigateStaff}
                  className="px-4 py-3 rounded-lg text-xs font-semibold text-slate-300 border border-slate-700 hover:bg-slate-800 transition-colors"
                >
                  Staff Sign In
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="bg-slate-950">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <MovaLogo size="sm" subtitle="Last-Mile Delivery Operations" />
            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <a
                href="#platform"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('platform');
                }}
                className="hover:text-slate-100"
              >
                Platform
              </a>
              <a
                href="#capabilities"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('capabilities');
                }}
                className="hover:text-slate-100"
              >
                Capabilities
              </a>
              <a
                href="#workflow"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('workflow');
                }}
                className="hover:text-slate-100"
              >
                How it works
              </a>
              <button
                type="button"
                onClick={onNavigateStaff}
                className="hover:text-slate-100"
              >
                Staff Access
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <p>
              Interactive workspace · Sample operational data. Changes made in the public workspace are stored in an isolated sample database and may be visible to other visitors.
            </p>
            <span className="font-mono shrink-0">MOVA Operations Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
