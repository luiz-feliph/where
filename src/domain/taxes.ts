export interface TaxResult {
  irRate: number
  iofRate: number
  ir: number
  iof: number
  netInterest: number
  netTotal: number
}

export function incomeTaxRate(months: number): number {
  if (months <= 6) return 0.225
  if (months <= 12) return 0.2
  if (months <= 24) return 0.175
  return 0.15
}

export function iofRateForDays(days: number): number {
  if (days <= 0 || days >= 30) return 0
  return Math.max(0, 96 - (Math.ceil(days) - 1) * 3) / 100
}

export function calculateTaxes(
  totals: { total: number; invested: number; interest: number },
  months: number,
): TaxResult {
  const irRate = incomeTaxRate(months)
  const iofRate = iofRateForDays(months * 30)
  const ir = totals.interest * irRate
  const iof = totals.interest * iofRate
  const netInterest = totals.interest - ir - iof
  return {
    irRate,
    iofRate,
    ir,
    iof,
    netInterest,
    netTotal: totals.invested + netInterest,
  }
}
