import React, { useId, useState } from 'react';
import {
  Lock,
  Mail,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Route as RouteIcon,
  Truck,
} from 'lucide-react';
import { MovaLogo } from '../common/MovaLogo';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onDemoLogin: () => Promise<void>;
  notice?: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  onDemoLogin,
  notice,
}) => {
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy = isSubmitting || isDemoLoading;

  const handleDemoClick = async () => {
    setError(null);
    try {
      setIsDemoLoading(true);
      await onDemoLogin();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Interactive demo mode is currently unavailable.';
      setError(message);
    } finally {
      setIsDemoLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onLogin(trimmedEmail, password);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:grid lg:grid-cols-12">
      {/* Left Brand & Route Network Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between border-r border-slate-800/90 bg-slate-900/40 p-10 xl:p-14 relative overflow-hidden">
        {/* Subtle coordinate grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10">
          <MovaLogo size="md" subtitle="Last-Mile Operations Platform" />
        </div>

        {/* Center Narrative + Stylized Route Network Illustration */}
        <div className="relative z-10 my-auto py-8 max-w-xl space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Precision Dispatch Console
            </div>
            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight text-slate-100 leading-tight">
              Coordinated last-mile dispatch, built for real-time execution.
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
              Manage active manifests, driver and vehicle assignments, multi-stop route sequences, and operational incidents from a unified control room.
            </p>
          </div>

          {/* Original Stylized Route Network SVG */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-3">
              <span>DISPATCH CORRIDOR TOPOLOGY</span>
              <span className="text-sky-400">MULTI-STOP ROUTING</span>
            </div>

            <svg
              viewBox="0 0 520 190"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto"
              role="img"
              aria-label="Stylized MOVA multi-stop delivery route network"
            >
              {/* Secondary feeder corridors */}
              <path
                d="M52 142 C120 142, 130 52, 205 52 L315 52 C375 52, 395 110, 468 110"
                stroke="#1E293B"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <path
                d="M52 142 L155 142 C215 142, 240 120, 315 120 L468 110"
                stroke="#1E293B"
                strokeWidth="2"
              />

              {/* Primary active dispatch route */}
              <path
                d="M52 142 C110 142, 132 76, 205 76 L315 76 C370 76, 395 44, 468 44"
                stroke="#0EA5E9"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Origin Hub Node */}
              <circle cx="52" cy="142" r="10" fill="#0F172A" stroke="#334155" strokeWidth="2" />
              <circle cx="52" cy="142" r="4" fill="#38BDF8" />
              <text x="40" y="168" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                HUB-01
              </text>

              {/* Stop 1 */}
              <circle cx="205" cy="76" r="8" fill="#0F172A" stroke="#0EA5E9" strokeWidth="2" />
              <circle cx="205" cy="76" r="3" fill="#38BDF8" />
              <text x="184" y="100" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                STOP-01
              </text>

              {/* Stop 2 */}
              <circle cx="315" cy="76" r="8" fill="#0F172A" stroke="#0EA5E9" strokeWidth="2" />
              <circle cx="315" cy="76" r="3" fill="#38BDF8" />
              <text x="294" y="100" fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                STOP-02
              </text>

              {/* Destination Node with reduced-motion-safe subtle pulse */}
              <circle
                cx="468"
                cy="44"
                r="13"
                stroke="#0EA5E9"
                strokeOpacity="0.35"
                strokeWidth="2"
                className="motion-safe:animate-pulse"
              />
              <circle cx="468" cy="44" r="7" fill="#0EA5E9" />
              <circle cx="468" cy="44" r="2.5" fill="#E0F2FE" />
              <text x="444" y="72" fill="#38BDF8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                DEST
              </text>

              {/* Secondary completed waypoint */}
              <circle cx="315" cy="120" r="6" fill="#0F172A" stroke="#10B981" strokeWidth="2" />
              <circle cx="315" cy="120" r="2.5" fill="#10B981" />
              <text x="296" y="142" fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
                DONE
              </text>
            </svg>
          </div>
        </div>

        {/* Bottom Capability Strip */}
        <div className="relative z-10 grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 text-xs">
          <div className="flex items-start gap-2.5">
            <Truck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-200">Fleet Dispatch</div>
              <div className="text-slate-500 mt-0.5">Atomic resource claiming</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <RouteIcon className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-200">Multi-Stop Routes</div>
              <div className="text-slate-500 mt-0.5">Ordered stop execution</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-200">Role-Based Access</div>
              <div className="text-slate-500 mt-0.5">Session & CSRF protected</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Sign-In Form Column */}
      <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center items-center p-5 sm:p-8 lg:p-12 min-h-screen">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile / Tablet Compact Brand Header */}
          <div className="lg:hidden flex justify-center">
            <MovaLogo size="md" subtitle="Last-Mile Operations Platform" />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-100">
                Access MOVA Console
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Explore the live platform in interactive demo mode or sign in with your account.
              </p>
            </div>

            {notice && !error && (
              <div
                role="status"
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* One-Click Read-Only Recruiter Demo CTA */}
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Recruiter & Reviewer Access
                </span>
                <span className="rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Interactive
                </span>
              </div>
              <button
                type="button"
                onClick={handleDemoClick}
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDemoLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Starting Demo Session...
                  </>
                ) : (
                  <>
                    Explore Interactive Demo
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                No account required · Full interactive workflows
              </p>
            </div>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Or sign in with credentials
              </span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor={emailId}
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isBusy}
                    placeholder="name@company.com"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 transition-colors disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={passwordId}
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isBusy}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-10 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 transition-colors disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isBusy}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Admin / Staff Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-[11px] text-slate-500 text-center">
            Authorized personnel only. Contact an administrator to provision an account.
          </p>
        </div>
      </main>
    </div>
  );
};
