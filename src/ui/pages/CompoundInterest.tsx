import { useState } from 'react'
import {
  simulateCompoundInterest,
  validateCompoundInterestInput,
  type CompoundInterestPoint,
  type CompoundInterestResult,
  type RatePeriod,
} from '../../domain/compoundInterest'
import { formatBRLPtBR, formatPercentPtBR, parseDecimalPtBR } from '../../domain/compoundFormatting'
import { calculateTaxes } from '../../domain/taxes'
import { CompoundInterestChart, type ChartPoint } from '../components/CompoundInterest/CompoundInterestChart'

type PeriodUnit = 'years' | 'months'
type View = 'monthly' | 'yearly'

function periodLabel(point: CompoundInterestPoint, view: View): string {
  if (view === 'monthly') return `Month ${point.month}`
  const year = Math.ceil(point.month / 12)
  const partialMonths = point.month % 12
  if (partialMonths === 0) return `Year ${year}`
  return `Year ${year} (${partialMonths} ${partialMonths === 1 ? 'month' : 'months'})`
}

function buildChartPoints(result: CompoundInterestResult, view: View): ChartPoint[] {
  if (view === 'monthly') {
    return result.points.map((point) => ({
      label: point.month === 0 ? 'Start' : `Month ${point.month}`,
      shortLabel: String(point.month),
      total: point.total,
      interest: point.interest,
    }))
  }

  return [result.points[0], ...result.annualPoints].map((point) => {
    if (point.month === 0) {
      return { label: 'Start', shortLabel: '0', total: point.total, interest: point.interest }
    }
    const year = Math.ceil(point.month / 12)
    return {
      label: periodLabel(point, view),
      shortLabel: String(year),
      total: point.total,
      interest: point.interest,
    }
  })
}

export function CompoundInterestPage() {
  const [initial, setInitial] = useState('')
  const [contribution, setContribution] = useState('')
  const [rate, setRate] = useState('')
  const [ratePeriod, setRatePeriod] = useState<RatePeriod>('yearly')
  const [duration, setDuration] = useState('')
  const [periodUnit, setPeriodUnit] = useState<PeriodUnit>('years')
  const [view, setView] = useState<View>('yearly')
  const [showNet, setShowNet] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [result, setResult] = useState<CompoundInterestResult | null>(null)

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault()
    const initialValue = parseDecimalPtBR(initial)
    const contributionValue = parseDecimalPtBR(contribution)
    const rateValue = parseDecimalPtBR(rate)
    const durationValue = parseDecimalPtBR(duration)

    const values = [initialValue, contributionValue, rateValue, durationValue]
    if (values.some((value) => Number.isNaN(value))) {
      setErrors(['Enter valid numbers.'])
      setResult(null)
      return
    }

    const months = periodUnit === 'years' ? durationValue * 12 : durationValue
    const input = {
      initial: initialValue,
      monthlyContribution: contributionValue,
      ratePercent: rateValue,
      ratePeriod,
      months,
    }
    const validationErrors = validateCompoundInterestInput(input)
    if (validationErrors.length > 0) {
      setErrors(validationErrors)
      setResult(null)
      return
    }

    setErrors([])
    setResult(simulateCompoundInterest(input))
  }

  function handleClear() {
    setInitial('')
    setContribution('')
    setRate('')
    setRatePeriod('yearly')
    setDuration('')
    setPeriodUnit('years')
    setView('yearly')
    setShowNet(false)
    setErrors([])
    setResult(null)
  }

  const taxes = result && showNet ? calculateTaxes(result, result.points.length - 1) : null

  const tablePoints = result
    ? view === 'monthly'
      ? result.points.slice(1)
      : result.annualPoints
    : []

  return (
    <section className="compound-interest">
      <h2>Compound Interest Calculator</h2>
      <form className="compound-form" onSubmit={handleCalculate} noValidate>
        <div className="compound-grid">
          <label>
            Initial amount (R$)
            <input
              aria-label="Initial amount (R$)"
              value={initial}
              onChange={(e) => setInitial(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
            />
          </label>
          <label>
            Monthly contribution (R$)
            <input
              aria-label="Monthly contribution (R$)"
              value={contribution}
              onChange={(e) => setContribution(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
            />
          </label>
          <label>
            Interest rate (%)
            <div className="compound-input-group">
              <input
                aria-label="Interest rate (%)"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                inputMode="decimal"
                placeholder="0,00"
              />
              <select
                aria-label="Rate period"
                value={ratePeriod}
                onChange={(e) => setRatePeriod(e.target.value as RatePeriod)}
              >
                <option value="yearly">per year</option>
                <option value="monthly">per month</option>
              </select>
            </div>
          </label>
          <label>
            Period
            <div className="compound-input-group">
              <input
                aria-label="Period"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                inputMode="decimal"
                placeholder="0"
              />
              <select
                aria-label="Period unit"
                value={periodUnit}
                onChange={(e) => setPeriodUnit(e.target.value as PeriodUnit)}
              >
                <option value="years">years</option>
                <option value="months">months</option>
              </select>
            </div>
          </label>
        </div>

        {errors.length > 0 && (
          <ul role="alert" className="errors">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}

        <div className="compound-actions">
          <button type="submit" className="btn primary">Calculate</button>
          <button type="button" className="btn" onClick={handleClear}>Clear</button>
        </div>
      </form>

      {result && (
        <div className="compound-results">
          <div className="summary">
            <div className="summary-item">
              <span>Total value</span>
              <strong>{formatBRLPtBR(result.total)}</strong>
            </div>
            <div className="summary-item">
              <span>Invested value</span>
              <strong>{formatBRLPtBR(result.invested)}</strong>
            </div>
            <div className="summary-item">
              <span>Total interest</span>
              <strong>{formatBRLPtBR(result.interest)}</strong>
            </div>
          </div>

          <label className="compound-toggle">
            <input
              type="checkbox"
              aria-label="Show net value (after IR and IOF)"
              checked={showNet}
              onChange={(e) => setShowNet(e.target.checked)}
            />
            <span>Show net value (after IR and IOF)</span>
          </label>

          {taxes && (
            <div className="summary compound-net">
              <div className="summary-item">
                <span>Net value</span>
                <strong>{formatBRLPtBR(taxes.netTotal)}</strong>
              </div>
              <div className="summary-item">
                <span>IR ({formatPercentPtBR(taxes.irRate)})</span>
                <strong>{formatBRLPtBR(taxes.ir)}</strong>
              </div>
              <div className="summary-item">
                <span>IOF ({formatPercentPtBR(taxes.iofRate)})</span>
                <strong>{formatBRLPtBR(taxes.iof)}</strong>
              </div>
            </div>
          )}

          <div className="compound-view-header">
            <h3>Evolution</h3>
            <div className="segmented" role="group" aria-label="Results view">
              <button
                type="button"
                className={view === 'monthly' ? 'active' : ''}
                aria-pressed={view === 'monthly'}
                onClick={() => setView('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={view === 'yearly' ? 'active' : ''}
                aria-pressed={view === 'yearly'}
                onClick={() => setView('yearly')}
              >
                Yearly
              </button>
            </div>
          </div>

          <CompoundInterestChart
            points={buildChartPoints(result, view)}
            xAxisLabel={view === 'monthly' ? 'Months' : 'Years'}
          />

          <div className="table-scroll">
            <table className="compound-table">
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">Invested value</th>
                  <th scope="col">Accrued interest</th>
                  <th scope="col">Total value</th>
                </tr>
              </thead>
              <tbody>
                {tablePoints.map((point) => (
                  <tr key={point.month}>
                    <td>{periodLabel(point, view)}</td>
                    <td className="num">{formatBRLPtBR(point.invested)}</td>
                    <td className="num">{formatBRLPtBR(point.interest)}</td>
                    <td className="num">{formatBRLPtBR(point.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
