import { useState } from 'react';
import { ArrowRight, Check, ChevronRight, CircleHelp, Gauge, GitPullRequest, Layers3, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const roles = {
  Manager: ['Portfolio health and delivery trends', 'Review queues and stalled work', 'Team workload and blockers'],
  Developer: ['Assigned tasks, bugs, and acceptance criteria', 'PR review status and Definition of Done', 'Private personal delivery impact'],
  Client: ['Project progress and release readiness', 'Approved milestones and visible issues', 'Delivery health at a glance'],
  Admin: ['Workspace and user administration', 'Cross-project delivery analytics', 'Quality and access oversight']
};
const features = [
  ['Delivery Health Score', 'A transparent project signal: 0.40T + 0.20O + 0.25B + 0.15R. Team-only privacy keeps the score focused on delivery health.', Gauge, 'large'],
  ['Definition-of-Done Guard', 'Tasks stay open until acceptance criteria are met. Approved pull requests can complete work automatically.', ShieldCheck],
  ['Human-readable ticket keys', 'Keep work easy to discuss with keys like FINPAY-12 and small, verifiable acceptance checklists.', Layers3],
  ['Blockers & stalled aging', 'Surface blockers and work stalled beyond 48 hours before they become release surprises.', CircleHelp],
  ['DORA-style flow metrics', 'Understand median and P85 lead time and cycle time across your delivery flow.', GitPullRequest],
  ['Atomic bugs & release gates', 'Reopened bugs stay visible, while release readiness checks give teams a clear quality bar.', Check]
];
const accounts = [
  ['Manager', 'manager@devtrack.io'], ['Developer', 'dev1@devtrack.io'],
  ['Client', 'client1@devtrack.io'], ['Admin', 'admin@devtrack.io']
];

function ScoreRing() {
  return <div className="relative grid h-28 w-28 shrink-0 place-items-center rounded-full" style={{ background: 'conic-gradient(#34C759 0deg 317deg, #e9eaed 317deg 360deg)' }}><div className="grid h-24 w-24 place-items-center rounded-full bg-white text-center"><div><strong className="block text-3xl tracking-tight">88</strong><span className="text-xs text-[#6E6E73]">Healthy</span></div></div></div>;
}

export default function LandingPage() {
  const [role, setRole] = useState('Manager');
  return <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
    <header className="glass-surface sticky top-0 z-30 border-x-0 border-t-0">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <a href="#top" className="flex items-center gap-2 font-semibold tracking-tight"><img src="/devtrack-logo.svg" alt="" aria-hidden="true" className="h-8 w-8 object-contain"/>DevTrack</a>
        <div className="hidden items-center gap-7 text-xs text-[#6E6E73] md:flex"><a href="#features" className="hover:text-black">Features</a><a href="#health" className="hover:text-black">Health Score</a><a href="#roles" className="hover:text-black">Roles</a><a href="#demo" className="hover:text-black">Demo</a></div>
        <div className="flex items-center gap-2"><Link to="/login" className="rounded-full px-4 py-2 text-xs font-medium hover:bg-black/5">Sign In</Link><Link to="/register" className="rounded-full bg-[#0071E3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077ED]">Get Started</Link></div>
      </nav>
    </header>

    <main id="top">
      <section className="mx-auto max-w-5xl px-5 pb-20 pt-20 text-center sm:pt-28">
        <span className="inline-flex rounded-full border border-black/[0.06] bg-white px-4 py-2 text-xs font-medium text-[#6E6E73] shadow-sm">Engineering Accountability <span className="mx-2 text-[#0071E3]">•</span> Zero Micromanagement</span>
        <h1 className="mx-auto mt-7 max-w-4xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-7xl">Ship reliable software<br className="hidden sm:block"/> with built-in quality gates.</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-[#6E6E73]">A calmer way to manage engineering delivery. Bring quality, accountability, and project health into one shared workspace.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-[#0071E3] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0077ED]">Explore Workspace <ArrowRight size={16}/></Link><a href="#demo" className="rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-semibold hover:bg-black/[0.03]">View Live Demo</a></div>
        <div id="health" className="bento-card mx-auto mt-14 max-w-4xl p-5 text-left sm:p-8">
          <div className="mb-6 flex items-center justify-between"><div><p className="text-xs font-medium uppercase tracking-widest text-[#86868B]">Workspace overview</p><h2 className="mt-1 text-lg font-semibold">Delivery health</h2></div><span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700">Live preview</span></div>
          <div className="grid gap-8 md:grid-cols-[1fr_1.2fr_1fr] md:items-center"><div className="flex items-center gap-4"><ScoreRing/><div><div className="text-sm font-semibold">Delivery Health Score</div><div className="mt-1 text-xs text-[#6E6E73]">Project Atlas</div></div></div>
            <div className="space-y-3">{[['Timeliness', 91, '#0071E3'], ['Ownership', 84, '#34C759'], ['Bug stability', 88, '#FF9F0A'], ['Review speed', 79, '#AF52DE']].map(([label, value, color])=><div key={label}><div className="mb-1 flex justify-between text-xs"><span className="text-[#6E6E73]">{label}</span><span className="font-medium tabular-nums">{value}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#F5F5F7]"><div className="h-full rounded-full" style={{width:`${value}%`,background:color}}/></div></div>)}</div>
            <div className="rounded-2xl bg-[#F5F5F7] p-4"><div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={17} className="text-[#0071E3]"/> Definition of Done</div><p className="mt-2 text-xs leading-5 text-[#6E6E73]">All acceptance criteria complete before closure.</p><div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700"><Check size={14}/> Quality gate enabled</div></div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 py-16"><div className="mb-8 max-w-2xl"><p className="text-sm font-semibold text-[#0071E3]">Thoughtful by design</p><h2 className="mt-2 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Good work, made visible.</h2><p className="mt-4 text-[#6E6E73]">Everything teams need to deliver with confidence, without adding process for process’s sake.</p></div>
        <div className="grid gap-4 md:grid-cols-3">{features.map(([title, copy, Icon, size], i)=><article key={title} className={`bento-card p-7 ${size ? 'md:col-span-2 md:row-span-2 md:p-10' : ''}`}><div className="mb-8 grid h-11 w-11 place-items-center rounded-2xl bg-[#0071E3]/[0.08] text-[#0071E3]"><Icon size={21}/></div><h3 className="text-xl font-semibold tracking-tight">{title}</h3><p className="mt-3 max-w-xl text-sm leading-6 text-[#6E6E73]">{copy}</p>{i===0&&<div className="mt-8 rounded-2xl bg-[#F5F5F7] p-5"><div className="flex items-center justify-between text-xs text-[#6E6E73]"><span>Team health formula</span><span>Private by design</span></div><p className="mt-3 font-mono text-sm tracking-tight sm:text-base">0.40T + 0.20O + 0.25B + 0.15R</p></div>}</article>)}</div>
      </section>

      <section id="roles" className="mx-auto max-w-6xl px-5 py-20"><div className="mb-8 text-center"><p className="text-sm font-semibold text-[#0071E3]">One workspace, four perspectives</p><h2 className="mt-2 text-4xl font-semibold tracking-[-0.045em]">The right view for every role.</h2></div><div className="mx-auto max-w-3xl rounded-full bg-black/[0.04] p-1"><div className="grid grid-cols-4">{Object.keys(roles).map((item)=><button key={item} onClick={()=>setRole(item)} className={`rounded-full px-2 py-3 text-xs font-medium transition sm:text-sm ${role===item?'bg-white text-[#1D1D1F] shadow-sm':'text-[#6E6E73] hover:text-black'}`}>{item}</button>)}</div></div><div className="bento-card mx-auto mt-5 max-w-3xl p-7 sm:p-9"><div className="flex items-start justify-between"><div><p className="text-xs font-medium uppercase tracking-widest text-[#86868B]">{role} workspace</p><h3 className="mt-2 text-2xl font-semibold">Clarity for {role.toLowerCase()}s.</h3></div><ChevronRight className="text-[#86868B]"/></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{roles[role].map((item)=><div key={item} className="flex gap-2 rounded-2xl bg-[#F5F5F7] p-4 text-sm leading-5"><Check size={16} className="mt-0.5 shrink-0 text-[#34C759]"/>{item}</div>)}</div></div></section>

      <section id="demo" className="bg-white py-20"><div className="mx-auto max-w-6xl px-5"><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-[#0071E3]">Try the workspace</p><h2 className="mt-2 text-4xl font-semibold tracking-[-0.045em]">Your demo is ready.</h2><p className="mt-3 text-[#6E6E73]">Use any seeded account with password <strong className="text-[#1D1D1F]">Password123</strong>.</p></div><Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-[#0071E3] px-5 py-3 text-sm font-semibold text-white">Launch Sign In <ArrowRight size={16}/></Link></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{accounts.map(([name,email])=><div key={email} className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-5"><p className="text-sm font-semibold">{name}</p><p className="mt-2 break-all text-xs text-[#6E6E73]">{email}</p></div>)}</div></div></section>
    </main>
    <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-7 text-xs text-[#86868B]"><span>© 2026 DevTrack. Engineering delivery, in focus.</span><span>Built with React · Vite · Tailwind · Recharts</span></footer>
  </div>;
}
