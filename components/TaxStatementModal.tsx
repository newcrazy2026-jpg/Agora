import React from 'react';
import { TaxStatement } from '../src/utils/taxSystem';
import { MONTHS } from '../constants';

interface TaxStatementModalProps {
  statement: TaxStatement;
  artistName: string;
  onAcknowledge: () => void;
}

const fmtCurrency = (val: number) => {
  const abs = Math.abs(Math.floor(val || 0));
  return `${val < 0 ? '-' : ''}$${abs.toLocaleString()}`;
};

export const TaxStatementModal: React.FC<TaxStatementModalProps> = ({
  statement,
  artistName,
  onAcknowledge,
}) => {
  const filedDateStr = `${MONTHS[statement.filedDate.month] || 'Apr'} ${statement.filedDate.day}, ${statement.filedDate.year}`;

  const incomeRows = [
    { label: 'Streaming Royalties', amount: statement.incomeBreakdown.streaming },
    { label: 'Touring & Live Shows', amount: statement.incomeBreakdown.touring },
    { label: 'Merchandise Sales', amount: statement.incomeBreakdown.merch },
    { label: 'Brand Partnerships', amount: statement.incomeBreakdown.brandDeals },
    { label: 'Licensing & Publishing', amount: statement.incomeBreakdown.licensing },
    { label: 'Film & Concert Specials', amount: statement.incomeBreakdown.films },
    { label: 'Other Career Income', amount: statement.incomeBreakdown.other },
  ].filter((r) => r.amount > 0);

  return (
    <div className="fixed inset-0 z-[10000] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-300">
      <div className="w-full max-w-[440px] max-h-[90vh] bg-[#0b0d10] border border-white/12 rounded-3xl shadow-[0_32px_90px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col text-zinc-100">
        {/* Official Header */}
        <div className="px-5 pt-5 pb-4 bg-gradient-to-b from-zinc-900 to-[#0b0d10] border-b border-white/10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-[10px] font-black uppercase tracking-widest text-rose-400">
                  Tax Day Notice
                </span>
                <span className="text-[11px] font-semibold text-zinc-400">{filedDateStr}</span>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white leading-tight">
                {statement.taxYear} Annual Tax Return
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 truncate">
                Prepared for <span className="text-zinc-200 font-semibold">{artistName}</span>
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-lg shrink-0">
              🧾
            </div>
          </div>

          {/* Primary Tax Taken Hero Callout */}
          <div className="mt-4 p-4 rounded-2xl bg-rose-950/35 border border-rose-500/25 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-rose-300/90">
                Total Taxes Deducted
              </p>
              <p className="text-3xl font-black tracking-tight text-rose-400 font-mono tabular-nums mt-0.5">
                -{fmtCurrency(statement.totalTax)}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Effective Rate
              </p>
              <p className="text-xl font-black text-white font-mono tabular-nums mt-0.5">
                {statement.effectiveTaxRate.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Statement Body */}
        <div className="flex-1 overflow-y-auto custom-scroll px-5 py-4 space-y-4">
          {/* Income Breakdown */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Gross Income ({statement.taxYear})
              </h3>
              <span className="text-xs font-black font-mono text-white tabular-nums">
                {fmtCurrency(statement.grossIncome)}
              </span>
            </div>
            <div className="rounded-2xl bg-white/[0.025] border border-white/8 divide-y divide-white/[0.05]">
              {incomeRows.length > 0 ? (
                incomeRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between px-3.5 py-2 text-xs">
                    <span className="text-zinc-300">{row.label}</span>
                    <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                      {fmtCurrency(row.amount)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-3.5 py-2.5 text-xs text-zinc-500">No reportable income.</div>
              )}
            </div>
          </section>

          {/* Deductions */}
          <section className="rounded-2xl bg-white/[0.025] border border-white/8 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Business & Management Deductions</span>
              <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                -{fmtCurrency(statement.businessDeductions)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Standard Deduction</span>
              <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                -{fmtCurrency(statement.standardDeduction)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-white/8 font-bold">
              <span className="text-zinc-200">Taxable Income</span>
              <span className="font-mono text-white tabular-nums">
                {fmtCurrency(statement.taxableIncome)}
              </span>
            </div>
          </section>

          {/* Tax Breakdown */}
          <section className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Taxes Assessed
            </h3>
            <div className="rounded-2xl bg-white/[0.025] border border-white/8 divide-y divide-white/[0.05] text-xs">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <div>
                  <p className="font-semibold text-zinc-100">Federal Income Tax</p>
                  <p className="text-[10px] text-zinc-500">Progressive marginal brackets (10%–37%)</p>
                </div>
                <span className="font-mono font-bold text-rose-400 tabular-nums">
                  -{fmtCurrency(statement.federalTax)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <div>
                  <p className="font-semibold text-zinc-100">State Income Tax</p>
                  <p className="text-[10px] text-zinc-500">
                    {(statement.stateTaxRate * 100).toFixed(1)}% music-hub blended rate
                  </p>
                </div>
                <span className="font-mono font-bold text-rose-400 tabular-nums">
                  -{fmtCurrency(statement.stateTax)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <div>
                  <p className="font-semibold text-zinc-100">Self-Employment & FICA</p>
                  <p className="text-[10px] text-zinc-500">Social Security (capped) + Medicare</p>
                </div>
                <span className="font-mono font-bold text-rose-400 tabular-nums">
                  -{fmtCurrency(statement.selfEmploymentTax)}
                </span>
              </div>
            </div>
          </section>

          {/* Net Summary & Account Balance */}
          <section className="rounded-2xl bg-emerald-950/25 border border-emerald-500/20 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-emerald-200/80 font-medium">Net After-Tax Income ({statement.taxYear})</span>
              <span className="font-mono font-black text-emerald-400 tabular-nums">
                {fmtCurrency(statement.netAfterTaxIncome)}
              </span>
            </div>
            <div className="h-px bg-white/10" />
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Balance Before Taxes</span>
              <span className="font-mono tabular-nums">{fmtCurrency(statement.balanceBefore)}</span>
            </div>
            <div className="flex items-center justify-between font-bold text-sm text-white">
              <span>Updated Balance</span>
              <span className={`font-mono tabular-nums ${statement.balanceAfter < 0 ? 'text-rose-400' : 'text-white'}`}>
                {fmtCurrency(statement.balanceAfter)}
              </span>
            </div>
          </section>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-white/10 bg-[#0b0d10]">
          <button
            type="button"
            onClick={onAcknowledge}
            className="w-full h-12 rounded-2xl bg-white text-black hover:bg-zinc-200 active:scale-[0.99] transition-all font-black text-xs uppercase tracking-[0.14em] cursor-pointer shadow-xl"
          >
            Pay & File Return
          </button>
        </div>
      </div>
    </div>
  );
};
