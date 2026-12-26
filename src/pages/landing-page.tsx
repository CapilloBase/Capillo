import { ArrowDownRight, ArrowUpRight, ShieldCheck } from 'lucide-react';

const guardrails = [
  ['01', 'Loss-budget caps', 'Open interest scales with what the Well can lose.'],
  ['02', 'Rules-based listings', 'US small caps must pass published market, price, volume, and feed checks.'],
  ['03', 'Direct exits', 'Positions can close at the on-chain mark without a quote server.'],
];

export function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#0a0c0b] text-[#f0f1eb]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 sm:px-10">
        <header className="flex h-20 items-center justify-between border-b border-white/10">
          <a href="#top" className="flex items-center gap-3" aria-label="Capillo home">
            <span className="grid size-8 place-items-center rounded-full border border-lime-300/70 text-xs font-bold text-lime-200">C</span>
            <span className="text-sm font-semibold tracking-[0.24em]">CAPILLO</span>
          </a>
          <div className="flex items-center gap-3 text-xs text-white/55">
            <span className="size-1.5 rounded-full bg-amber-300" />
            DESIGN PHASE
          </div>
        </header>

        <section id="top" className="relative grid flex-1 items-center gap-14 py-20 lg:grid-cols-[1.25fr_0.75fr] lg:py-28">
          <div className="pointer-events-none absolute -left-52 top-16 size-[34rem] rounded-full bg-lime-300/[0.045] blur-3xl" />
          <div className="relative">
            <p className="mb-7 font-mono text-[11px] uppercase tracking-[0.22em] text-lime-200/75">Synthetic perpetuals · Built on Base</p>
            <h1 className="max-w-3xl text-5xl font-medium leading-[1.02] tracking-[-0.055em] sm:text-7xl">
              Small caps.<br />
              <span className="text-lime-200">Sized to the pool.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-7 text-white/58 sm:text-lg">
              A proposed perp venue for US small caps, where every market is sized to what its liquidity pool can lose.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a href="#design" className="inline-flex items-center gap-2 rounded-full bg-lime-200 px-5 py-3 text-sm font-semibold text-[#10140c] transition hover:bg-lime-100">
                Explore the design <ArrowDownRight size={16} />
              </a>
              <span className="text-xs text-white/40">Not deployed · Not audited</span>
            </div>
          </div>

          <aside className="relative rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">Launch design example</p>
                <h2 className="mt-2 text-xl font-medium">The Well</h2>
              </div>
              <ShieldCheck className="text-lime-200/80" size={20} />
            </div>
            <div className="mt-8 border-y border-white/10 py-5">
              <p className="text-xs text-white/45">Proposed pool size</p>
              <p className="mt-2 font-mono text-3xl tracking-tight">25,000 <span className="text-sm text-white/45">USDC</span></p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-5">
              <div className="rounded-xl bg-white/[0.035] p-4">
                <p className="text-[11px] text-white/40">Per-market OI cap</p>
                <p className="mt-2 font-mono text-xl">500 <span className="text-xs text-white/40">USDC</span></p>
                <p className="mt-2 flex items-center gap-1 text-[10px] text-lime-200/70"><ArrowUpRight size={12} /> 2% of pool</p>
              </div>
              <div className="rounded-xl bg-white/[0.035] p-4">
                <p className="text-[11px] text-white/40">Max position</p>
                <p className="mt-2 font-mono text-xl">250 <span className="text-xs text-white/40">USDC</span></p>
                <p className="mt-2 text-[10px] text-white/35">Example launch limit</p>
              </div>
            </div>
            <p className="mt-5 text-[11px] leading-5 text-white/35">Illustrative starting values from the design document. Nothing here is live or set on chain.</p>
          </aside>
        </section>

        <section id="design" className="border-t border-white/10 py-12 sm:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">Principles</p>
              <h2 className="mt-2 text-2xl font-medium tracking-tight">Risk rules shape the venue.</h2>
            </div>
            <span className="font-mono text-xs text-white/30">01 — 03</span>
          </div>
          <div className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {guardrails.map(([number, title, description]) => (
              <article key={number} className="bg-[#0a0c0b] p-5 sm:p-6">
                <p className="font-mono text-xs text-lime-200/55">{number}</p>
                <h3 className="mt-6 text-base font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/45">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-white/10 py-6 text-[11px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <span>CAPILLO · $CPLO</span>
          <span>Synthetic exposure only. No shares, ownership, or dividends.</span>
          <a className="text-white/50 hover:text-lime-200" href="mailto:capillobase@atomicmail.io">Security contact</a>
        </footer>
      </div>
    </main>
  );
}
