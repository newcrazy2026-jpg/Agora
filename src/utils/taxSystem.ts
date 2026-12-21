export interface TaxIncomeLedger {
  year: number;
  streaming: number;
  touring: number;
  merch: number;
  brandDeals: number;
  licensing: number;
  films: number;
  other: number;
  deductibleExpenses: number;
}

export interface TaxBracketLine {
  label: string;
  rate: number;
  taxableInBracket: number;
  taxAmount: number;
}

export interface TaxStatement {
  id: string;
  taxYear: number;
  filedDate: { day: number; month: number; year: number };
  grossIncome: number;
  incomeBreakdown: {
    streaming: number;
    touring: number;
    merch: number;
    brandDeals: number;
    licensing: number;
    films: number;
    other: number;
  };
  standardDeduction: number;
  businessDeductions: number;
  totalDeductions: number;
  taxableIncome: number;
  federalTax: number;
  federalBrackets: TaxBracketLine[];
  stateTax: number;
  stateTaxRate: number;
  selfEmploymentTax: number;
  totalTax: number;
  effectiveTaxRate: number; // 0-100 percentage
  netAfterTaxIncome: number;
  balanceBefore: number;
  balanceAfter: number;
}

export function createEmptyTaxLedger(year: number): TaxIncomeLedger {
  return {
    year,
    streaming: 0,
    touring: 0,
    merch: 0,
    brandDeals: 0,
    licensing: 0,
    films: 0,
    other: 0,
    deductibleExpenses: 0,
  };
}

export function getLedgerGrossIncome(ledger?: TaxIncomeLedger | null): number {
  if (!ledger) return 0;
  return Math.max(
    0,
    Math.floor(
      (ledger.streaming || 0) +
        (ledger.touring || 0) +
        (ledger.merch || 0) +
        (ledger.brandDeals || 0) +
        (ledger.licensing || 0) +
        (ledger.films || 0) +
        (ledger.other || 0)
    )
  );
}

const FEDERAL_BRACKETS: Array<{ max: number; rate: number; label: string }> = [
  { max: 11_600, rate: 0.10, label: '10% Bracket ($0 – $11.6K)' },
  { max: 47_150, rate: 0.12, label: '12% Bracket ($11.6K – $47.2K)' },
  { max: 100_525, rate: 0.22, label: '22% Bracket ($47.2K – $100.5K)' },
  { max: 191_950, rate: 0.24, label: '24% Bracket ($100.5K – $192K)' },
  { max: 243_725, rate: 0.32, label: '32% Bracket ($192K – $243.7K)' },
  { max: 609_350, rate: 0.35, label: '35% Bracket ($243.7K – $609.4K)' },
  { max: Infinity, rate: 0.37, label: '37% Bracket ($609.4K+)' },
];

const SOCIAL_SECURITY_WAGE_CAP = 168_600;
const ADDITIONAL_MEDICARE_THRESHOLD = 200_000;
const STATE_TAX_RATE = 0.065; // Realistic music-hub blended state tax (CA/NY/TN avg)
const STANDARD_DEDUCTION = 14_600;

export function calculateAnnualTaxStatement(params: {
  ledger: TaxIncomeLedger;
  filedDate: { day: number; month: number; year: number };
  balanceBefore: number;
}): TaxStatement {
  const { ledger, filedDate, balanceBefore } = params;

  const incomeBreakdown = {
    streaming: Math.max(0, Math.floor(ledger.streaming || 0)),
    touring: Math.max(0, Math.floor(ledger.touring || 0)),
    merch: Math.max(0, Math.floor(ledger.merch || 0)),
    brandDeals: Math.max(0, Math.floor(ledger.brandDeals || 0)),
    licensing: Math.max(0, Math.floor(ledger.licensing || 0)),
    films: Math.max(0, Math.floor(ledger.films || 0)),
    other: Math.max(0, Math.floor(ledger.other || 0)),
  };

  const grossIncome = getLedgerGrossIncome(ledger);

  // Business expense write-offs (management, promo, video production, studio) capped at 45% of gross
  const maxBusinessWriteOff = Math.floor(grossIncome * 0.45);
  const rawTrackedExpenses = Math.max(0, Math.floor(ledger.deductibleExpenses || 0));
  const baselineAgentWriteOff = Math.floor(grossIncome * 0.08); // realistic legal/accounting/agent fee write-off
  const businessDeductions = Math.min(
    maxBusinessWriteOff,
    Math.max(baselineAgentWriteOff, rawTrackedExpenses)
  );

  const standardDeduction = Math.min(
    STANDARD_DEDUCTION,
    Math.max(0, grossIncome - businessDeductions)
  );
  const totalDeductions = businessDeductions + standardDeduction;
  const taxableIncome = Math.max(0, grossIncome - totalDeductions);

  // Progressive federal income tax
  let remaining = taxableIncome;
  let prevMax = 0;
  let federalTax = 0;
  const federalBrackets: TaxBracketLine[] = [];

  for (const b of FEDERAL_BRACKETS) {
    if (remaining <= 0) break;
    const width = b.max === Infinity ? remaining : b.max - prevMax;
    const taxableInBracket = Math.min(remaining, width);
    const taxAmount = Math.floor(taxableInBracket * b.rate);
    federalBrackets.push({
      label: b.label,
      rate: b.rate,
      taxableInBracket: Math.floor(taxableInBracket),
      taxAmount,
    });
    federalTax += taxAmount;
    remaining -= taxableInBracket;
    prevMax = b.max;
  }

  // State income tax (blended artist hub rate, $0 below $15K taxable)
  const effectiveStateRate = taxableIncome < 15_000 ? 0 : STATE_TAX_RATE;
  const stateTax = Math.floor(taxableIncome * effectiveStateRate);

  // Self-employment / FICA tax (92.35% net earnings base per IRS Schedule SE)
  const seBase = Math.floor(Math.max(0, grossIncome - businessDeductions) * 0.9235);
  const ssTax = Math.floor(Math.min(seBase, SOCIAL_SECURITY_WAGE_CAP) * 0.124);
  const medicareTax = Math.floor(seBase * 0.029);
  const addlMedicareTax =
    seBase > ADDITIONAL_MEDICARE_THRESHOLD
      ? Math.floor((seBase - ADDITIONAL_MEDICARE_THRESHOLD) * 0.009)
      : 0;
  const selfEmploymentTax = ssTax + medicareTax + addlMedicareTax;

  const totalTax = federalTax + stateTax + selfEmploymentTax;
  const effectiveTaxRate =
    grossIncome > 0 ? Math.round((totalTax / grossIncome) * 1000) / 10 : 0;
  const netAfterTaxIncome = Math.max(0, grossIncome - totalTax);
  const balanceAfter = Math.floor(balanceBefore - totalTax);

  return {
    id: `tax-${ledger.year}-${filedDate.year}${filedDate.month}${filedDate.day}`,
    taxYear: ledger.year,
    filedDate,
    grossIncome,
    incomeBreakdown,
    standardDeduction,
    businessDeductions,
    totalDeductions,
    taxableIncome,
    federalTax,
    federalBrackets,
    stateTax,
    stateTaxRate: effectiveStateRate,
    selfEmploymentTax,
    totalTax,
    effectiveTaxRate,
    netAfterTaxIncome,
    balanceBefore: Math.floor(balanceBefore),
    balanceAfter,
  };
}
