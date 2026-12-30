import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Camera,
  ClipboardList,
  FilePlus2,
  Lock,
  LockKeyhole,
  Map,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserCheck,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const RESOURCES = [
  {
    to: '/dashboard',
    icon: ShieldAlert,
    title: 'One-tap SOS',
    description: 'Trigger an emergency alert with your live GPS location to notify response teams immediately.',
    accent: 'bg-red-50 text-red-600',
  },
  {
    to: '/report',
    icon: FilePlus2,
    title: 'Report an incident',
    description: 'Submit safety reports with category, description, photo evidence, and exact coordinates.',
    accent: 'bg-navy-50 text-navy-700',
  },
  {
    to: '/incidents',
    icon: ClipboardList,
    title: 'Track my incidents',
    description: 'Follow status updates on every report you submit from review through resolution.',
    accent: 'bg-navy-50 text-navy-700',
  },
  {
    to: '/map',
    icon: Map,
    title: 'Safety map',
    description: 'Explore nearby hospitals, police stations, emergency services, and reported incident areas.',
    accent: 'bg-leaf-50 text-leaf-700',
  },
  {
    to: '/assistant',
    icon: Bot,
    title: 'Safety assistant',
    description: 'Get instant guidance on emergency procedures, local precautions, and travel safety questions.',
    accent: 'bg-leaf-50 text-leaf-700',
  },
  {
    to: '/profile',
    icon: UserCheck,
    title: 'Profile & contacts',
    description: 'Keep your contact details and emergency contact information ready when help is needed.',
    accent: 'bg-navy-50 text-navy-700',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Create your account',
    description: 'Register with your name, phone number, and a quick email OTP verification.',
  },
  {
    number: '02',
    title: 'Access safety resources',
    description: 'Sign in to unlock the live safety map, SOS button, incident reporter, and AI assistant.',
  },
  {
    number: '03',
    title: 'Stay connected',
    description: 'Receive real-time alerts and status updates as administrators coordinate response teams.',
  },
];

const HELPLINES = [
  { label: 'All-in-one Emergency', number: '112' },
  { label: 'Police', number: '100' },
  { label: 'Ambulance', number: '108' },
  { label: 'Women Helpline', number: '1091' },
  { label: 'Tourist Helpline', number: '1363' },
];

export default function Home() {
  const { user, loading } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';

  const resourceTarget = (to) => {
    if (!user) return '/login';
    return user.role === 'admin' ? '/admin' : to;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-navy-800">
              <ShieldCheck className="h-5 w-5 text-leaf-200" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-navy-900">SafeYatra</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#resources" className="hover:text-navy-800">Resources</a>
            <a href="#how-it-works" className="hover:text-navy-800">How it works</a>
            <a href="#helplines" className="hover:text-navy-800">Emergency numbers</a>
          </nav>

          <div className="flex items-center gap-2">
            {!loading && user ? (
              <Link to={dashboardPath} className="btn-primary">
                Go to dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-outline">Log in</Link>
                <Link to="/register" className="btn-primary">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-navy-900 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="lg:col-span-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-leaf-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Tourist Safety &amp; Response Platform
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Explore freely, travel safely.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-navy-200 sm:text-lg">
                SafeYatra connects travelers with one-tap SOS alerts, GPS-tagged incident reporting,
                nearby emergency services, and an AI safety assistant — all coordinated through a live
                command room.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {!loading && user ? (
                  <Link to={dashboardPath} className="btn-green px-5 py-2.5 text-base">
                    Open dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn-green px-5 py-2.5 text-base">
                      Create free account
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="btn border border-white/25 bg-white/10 px-5 py-2.5 text-base text-white hover:bg-white/20"
                    >
                      Log in
                    </Link>
                  </>
                )}
              </div>

              <p className="mt-5 flex items-center gap-2 text-xs text-navy-200">
                <PhoneCall className="h-3.5 w-3.5 text-leaf-200" />
                In an immediate emergency, call <strong className="text-white">112</strong> first.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl border border-white/10 bg-navy-800/80 p-5 shadow-xl">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="text-sm font-semibold text-white">Platform Resources</p>
                    <p className="text-xs text-navy-300">
                      {user ? 'Signed in — all tools unlocked' : 'Sign in or register to use tools'}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${user ? 'bg-leaf-600/30 text-leaf-200' : 'bg-white/10 text-navy-200'}`}>
                    {user ? 'Unlocked' : (
                      <>
                        <Lock className="h-3 w-3" />
                        Account required
                      </>
                    )}
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {[
                    { icon: Siren, label: 'Live SOS alerts & dispatch', note: 'One-tap GPS sharing' },
                    { icon: Map, label: 'Interactive safety map', note: 'Police, hospitals & zones' },
                    { icon: FilePlus2, label: 'Incident reporting & tracking', note: 'Photos & status updates' },
                    { icon: Camera, label: 'Crowd monitoring (Admin)', note: 'Command-room surveillance' },
                    { icon: UsersRound, label: 'Response team coordination', note: 'Real-time notifications' },
                  ].map(({ icon: Icon, label, note }) => (
                    <li
                      key={label}
                      className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/5 px-3 py-2.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                        <Icon className="h-4 w-4 text-leaf-200" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{label}</p>
                        <p className="truncate text-xs text-navy-300">{note}</p>
                      </div>
                      {!user && <Lock className="h-3.5 w-3.5 shrink-0 text-navy-300" />}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Safety resources */}
        <section id="resources" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-leaf-700">Safety resources</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Everything you need while travelling
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                {user
                  ? 'Select a resource below to jump straight into your SafeYatra workspace.'
                  : 'All interactive resources require a SafeYatra account. Log in or register to get started.'}
              </p>
            </div>
            {!user && (
              <Link to="/register" className="btn-outline shrink-0">
                Register to unlock
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCES.map(({ to, icon: Icon, title, description, accent }) => (
              <Link
                key={to}
                to={resourceTarget(to)}
                state={!user ? { from: to } : undefined}
                className="card group flex flex-col p-5 transition-shadow hover:border-navy-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-md ${accent}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {!user && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      <Lock className="h-3 w-3" />
                      Login required
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy-900 group-hover:text-navy-700">
                  {title}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">{description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-navy-700">
                  {user ? 'Open resource' : 'Sign in to access'}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-leaf-700">How it works</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Protected in three simple steps
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ number, title, description }) => (
                <div key={number} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <span className="text-sm font-bold text-leaf-700">{number}</span>
                  <h3 className="mt-2 text-base font-semibold text-navy-900">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Public emergency numbers */}
        <section id="helplines" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-600">Emergency numbers</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-navy-900">
                Always available, no login needed
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                If you are in immediate danger, dial the emergency helpline directly before filing a
                report on SafeYatra.
              </p>
              <Link
                to="/admin/login"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline"
              >
                <LockKeyhole className="h-4 w-4" />
                Administrator portal
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
              {HELPLINES.map(({ label, number }) => (
                <a
                  key={number}
                  href={`tel:${number}`}
                  className="card flex items-center justify-between p-4 transition-colors hover:border-red-200 hover:bg-red-50/40"
                >
                  <div>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-0.5 text-xl font-bold text-navy-900">{number}</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-red-50 text-red-600">
                    <PhoneCall className="h-4 w-4" />
                  </span>
                </a>
              ))}
            </div>
          </div>

          {!user && (
            <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl bg-navy-800 px-6 py-8 text-white sm:flex-row sm:items-center sm:px-8">
              <div>
                <h3 className="text-lg font-semibold text-white">Ready to travel with peace of mind?</h3>
                <p className="mt-1 text-sm text-navy-200">
                  Create your account or log in to access SafeYatra&apos;s map, SOS alerts, reporting, and assistant.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Link to="/login" className="btn border border-white/25 bg-white/10 text-white hover:bg-white/20">
                  Log in
                </Link>
                <Link to="/register" className="btn-green">
                  Register now
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-navy-700" />
            <span className="font-medium text-navy-900">SafeYatra</span>
            <span>· Explore freely, travel safely.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-navy-800">Log in</Link>
            <Link to="/register" className="hover:text-navy-800">Register</Link>
            <Link to="/admin/login" className="hover:text-navy-800">Admin</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
