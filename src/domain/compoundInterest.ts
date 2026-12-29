export type RatePeriod = 'monthly' | 'yearly'

export interface CompoundInterestInput {
  initial: number
  monthlyContribution: number
  ratePercent: number
  ratePeriod: RatePeriod
  months: number
}

export interface CompoundInterestPoint {
  month: number
  invested: number
  interest: number
  total: number
}

export interface CompoundInterestResult {
  monthlyRate: number
  points: CompoundInterestPoint[]
  annualPoints: CompoundInterestPoint[]
  total: number
  invested: number
  interest: number
}

export const MAX_MONTHS = 100 * 12

export function toMonthlyRate(ratePercent: number, ratePeriod: RatePeriod): number {
  if (ratePeriod === 'monthly') {
    return ratePercent / 100
  }
  return Math.pow(1 + ratePercent / 100, 1 / 12) - 1
}

export function validateCompoundInterestInput(input: CompoundInterestInput): string[] {
  const errors: string[] = []

  if (!Number.isFinite(input.initial)) {
    errors.push('Enter a valid initial amount.')
  } else if (input.initial < 0) {
    errors.push('Initial amount cannot be negative.')
  }

  if (!Number.isFinite(input.monthlyContribution)) {
    errors.push('Enter a valid monthly contribution.')
  } else if (input.monthlyContribution < 0) {
    errors.push('Monthly contribution cannot be negative.')
  }

  if (!Number.isFinite(input.ratePercent)) {
    errors.push('Enter a valid interest rate.')
  } else if (input.ratePercent < 0) {
    errors.push('Interest rate cannot be negative.')
  }

  if (!Number.isFinite(input.months) || input.months <= 0) {
    errors.push('Period must be greater than zero.')
  } else if (!Number.isInteger(input.months)) {
    errors.push('Period in months must be a whole number.')
  } else if (input.months > MAX_MONTHS) {
    errors.push('Maximum period is 100 years (1200 months).')
  }

  if (
    Number.isFinite(input.initial) &&
    Number.isFinite(input.monthlyContribution) &&
    input.initial <= 0 &&
    input.monthlyContribution <= 0
  ) {
    errors.push('Enter an initial amount or monthly contribution greater than zero.')
  }

  return errors
}

export function simulateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const monthlyRate = toMonthlyRate(input.ratePercent, input.ratePeriod)
  let balance = input.initial
  let invested = input.initial

  const points: CompoundInterestPoint[] = [
    { month: 0, invested, interest: 0, total: balance },
  ]

  for (let month = 1; month <= input.months; month++) {
    const interest = balance * monthlyRate
    balance = balance + interest + input.monthlyContribution
    invested += input.monthlyContribution
    points.push({
      month,
      invested,
      interest: balance - invested,
      total: balance,
    })
  }

  const annualPoints = points.slice(1).filter((point) => point.month % 12 === 0)
  const last = points[points.length - 1]
  if (last.month % 12 !== 0) {
    annualPoints.push(last)
  }

  return {
    monthlyRate,
    points,
    annualPoints,
    total: last.total,
    invested: last.invested,
    interest: last.total - last.invested,
  }
}
