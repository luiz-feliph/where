import { describe, it, expect } from 'vitest'
import { calculateTaxes, incomeTaxRate, iofRateForDays } from '../taxes'

describe('investment taxes', () => {
  it('applies the regressive income tax table by months', () => {
    expect(incomeTaxRate(1)).toBe(0.225)
    expect(incomeTaxRate(6)).toBe(0.225)
    expect(incomeTaxRate(7)).toBe(0.2)
    expect(incomeTaxRate(12)).toBe(0.2)
    expect(incomeTaxRate(13)).toBe(0.175)
    expect(incomeTaxRate(24)).toBe(0.175)
    expect(incomeTaxRate(25)).toBe(0.15)
  })

  it('applies the IOF table only for periods under 30 days', () => {
    expect(iofRateForDays(0)).toBe(0)
    expect(iofRateForDays(1)).toBeCloseTo(0.96, 10)
    expect(iofRateForDays(2)).toBeCloseTo(0.93, 10)
    expect(iofRateForDays(15)).toBeCloseTo(0.54, 10)
    expect(iofRateForDays(29)).toBeCloseTo(0.12, 10)
    expect(iofRateForDays(30)).toBe(0)
    expect(iofRateForDays(60)).toBe(0)
  })

  it('calculates IR, IOF and net value from the interest', () => {
    const result = calculateTaxes({ total: 1120, invested: 1000, interest: 120 }, 12)
    expect(result.irRate).toBe(0.2)
    expect(result.iofRate).toBe(0)
    expect(result.ir).toBeCloseTo(24, 10)
    expect(result.iof).toBe(0)
    expect(result.netInterest).toBeCloseTo(96, 10)
    expect(result.netTotal).toBeCloseTo(1096, 10)
  })

  it('charges no tax when there is no interest', () => {
    const result = calculateTaxes({ total: 1000, invested: 1000, interest: 0 }, 10)
    expect(result.ir).toBe(0)
    expect(result.iof).toBe(0)
    expect(result.netTotal).toBe(1000)
  })

  it('applies IOF for periods shorter than one month', () => {
    const result = calculateTaxes({ total: 110, invested: 100, interest: 10 }, 0.5)
    expect(result.irRate).toBe(0.225)
    expect(result.iofRate).toBeCloseTo(0.54, 10)
    expect(result.ir).toBeCloseTo(2.25, 10)
    expect(result.iof).toBeCloseTo(5.4, 10)
    expect(result.netTotal).toBeCloseTo(102.35, 10)
  })
})
