import { describe, it, expect } from 'vitest'
import {
  MAX_MONTHS,
  simulateCompoundInterest,
  toMonthlyRate,
  validateCompoundInterestInput,
} from '../compoundInterest'
import { formatBRLPtBR, formatCompactBRLPtBR, parseDecimalPtBR } from '../compoundFormatting'

describe('compound interest domain', () => {
  it('matches the 12-month scenario with monthly contributions', () => {
    const result = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 500,
      ratePercent: 1,
      ratePeriod: 'monthly',
      months: 12,
    })
    expect(formatBRLPtBR(result.total)).toBe('R$ 7.468,08')
    expect(formatBRLPtBR(result.invested)).toBe('R$ 7.000,00')
    expect(formatBRLPtBR(result.interest)).toBe('R$ 468,08')
  })

  it('matches the annual rate scenario converted by equivalence', () => {
    const result = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 0,
      ratePercent: 12,
      ratePeriod: 'yearly',
      months: 12,
    })
    expect(formatBRLPtBR(result.total)).toBe('R$ 1.120,00')
    expect(formatBRLPtBR(result.interest)).toBe('R$ 120,00')
    expect(result.monthlyRate).toBeCloseTo(Math.pow(1.12, 1 / 12) - 1, 12)
    expect(result.monthlyRate).not.toBeCloseTo(0.12 / 12, 6)
  })

  it('works with zero rate and zero initial value', () => {
    const result = simulateCompoundInterest({
      initial: 0,
      monthlyContribution: 100,
      ratePercent: 0,
      ratePeriod: 'monthly',
      months: 10,
    })
    expect(formatBRLPtBR(result.total)).toBe('R$ 1.000,00')
    expect(formatBRLPtBR(result.invested)).toBe('R$ 1.000,00')
    expect(formatBRLPtBR(result.interest)).toBe('R$ 0,00')
    expect(result.points).toHaveLength(11)
  })

  it('adds contribution at the end of each month', () => {
    const result = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 100,
      ratePercent: 10,
      ratePeriod: 'monthly',
      months: 1,
    })
    expect(result.points[1].interest).toBeCloseTo(100, 10)
    expect(result.points[1].total).toBeCloseTo(1200, 10)
  })

  it('builds annual points and includes a partial final year', () => {
    const wholeYears = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 100,
      ratePercent: 1,
      ratePeriod: 'monthly',
      months: 24,
    })
    expect(wholeYears.annualPoints.map((point) => point.month)).toEqual([12, 24])

    const partial = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 100,
      ratePercent: 1,
      ratePeriod: 'monthly',
      months: 18,
    })
    expect(partial.annualPoints.map((point) => point.month)).toEqual([12, 18])
    expect(partial.annualPoints[1].total).toBe(partial.total)

    const shortPeriod = simulateCompoundInterest({
      initial: 1000,
      monthlyContribution: 0,
      ratePercent: 1,
      ratePeriod: 'monthly',
      months: 6,
    })
    expect(shortPeriod.annualPoints.map((point) => point.month)).toEqual([6])
  })

  it('validates ranges and required values', () => {
    const base = {
      initial: 1000,
      monthlyContribution: 100,
      ratePercent: 1,
      ratePeriod: 'monthly' as const,
      months: 12,
    }
    expect(validateCompoundInterestInput(base)).toEqual([])
    expect(validateCompoundInterestInput({ ...base, initial: -1 }).join(' ')).toMatch(/initial amount/i)
    expect(validateCompoundInterestInput({ ...base, monthlyContribution: -1 }).join(' ')).toMatch(/contribution/i)
    expect(validateCompoundInterestInput({ ...base, ratePercent: -1 }).join(' ')).toMatch(/interest rate/i)
    expect(validateCompoundInterestInput({ ...base, months: 0 }).join(' ')).toMatch(/greater than zero/i)
    expect(validateCompoundInterestInput({ ...base, months: 1.5 }).join(' ')).toMatch(/whole number/i)
    expect(validateCompoundInterestInput({ ...base, months: MAX_MONTHS + 1 }).join(' ')).toMatch(/100 years/i)
    expect(
      validateCompoundInterestInput({ ...base, initial: 0, monthlyContribution: 0 }).join(' '),
    ).toMatch(/initial amount or monthly contribution/i)
    expect(
      validateCompoundInterestInput({ ...base, initial: 0, monthlyContribution: 0, ratePercent: 0, months: 1 }).length,
    ).toBe(1)
    expect(validateCompoundInterestInput({ ...base, initial: Number.NaN }).join(' ')).toMatch(/valid/i)
    expect(validateCompoundInterestInput({ ...base, monthlyContribution: Number.NaN }).join(' ')).toMatch(/valid/i)
    expect(validateCompoundInterestInput({ ...base, ratePercent: Number.NaN }).join(' ')).toMatch(/valid/i)
    expect(validateCompoundInterestInput({ ...base, months: Number.NaN }).join(' ')).toMatch(/greater than zero/i)
  })

  it('converts rates to monthly', () => {
    expect(toMonthlyRate(1, 'monthly')).toBe(0.01)
    expect(toMonthlyRate(12, 'yearly')).toBeCloseTo(Math.pow(1.12, 1 / 12) - 1, 12)
    expect(toMonthlyRate(0, 'yearly')).toBe(0)
  })
})

describe('pt-BR compound formatting', () => {
  it('formats currency and compact currency', () => {
    expect(formatBRLPtBR(7468.0765)).toBe('R$ 7.468,08')
    expect(formatBRLPtBR(0)).toBe('R$ 0,00')
    expect(formatCompactBRLPtBR(1200)).toMatch(/R\$/)
  })

  it('parses values with comma or dot decimals', () => {
    expect(parseDecimalPtBR('1.000,50')).toBe(1000.5)
    expect(parseDecimalPtBR('1000,50')).toBe(1000.5)
    expect(parseDecimalPtBR('1000.50')).toBe(1000.5)
    expect(parseDecimalPtBR('R$ 1.234,56')).toBe(1234.56)
    expect(parseDecimalPtBR('1.000.000,00')).toBe(1000000)
    expect(parseDecimalPtBR('')).toBe(0)
    expect(parseDecimalPtBR('   ')).toBe(0)
    expect(Number.isNaN(parseDecimalPtBR('abc'))).toBe(true)
    expect(Number.isNaN(parseDecimalPtBR('1,2,3'))).toBe(true)
    expect(Number.isNaN(parseDecimalPtBR('-'))).toBe(true)
  })
})
