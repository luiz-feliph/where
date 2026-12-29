import { describe, it, expect, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CompoundInterestPage } from '../pages/CompoundInterest'
import App from '../../App'

async function completeOnboarding() {
  await userEvent.type(screen.getByLabelText(/monthly income/i), '1500.00')
  await userEvent.type(screen.getByLabelText(/hours worked per week/i), '20')
  await userEvent.clear(screen.getByLabelText(/hours that count/i))
  await userEvent.type(screen.getByLabelText(/hours that count/i), '17')
  await userEvent.click(screen.getByRole('button', { name: /get started/i }))
}

describe('CompoundInterestPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('calculates a scenario with initial value and monthly contributions', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    expect(screen.getByLabelText('Rate period')).toHaveValue('yearly')
    expect(screen.getByLabelText('Period unit')).toHaveValue('years')

    await user.type(screen.getByLabelText('Initial amount (R$)'), '1.000,00')
    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '500')
    await user.type(screen.getByLabelText('Interest rate (%)'), '1')
    await user.selectOptions(screen.getByLabelText('Rate period'), 'monthly')
    await user.type(screen.getByLabelText('Period'), '12')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'months')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    expect(screen.getByText('Total value', { selector: '.summary-item span' })).toBeInTheDocument()
    expect(screen.getByText('Invested value', { selector: '.summary-item span' })).toBeInTheDocument()
    expect(screen.getByText('Total interest')).toBeInTheDocument()
    expect(screen.getAllByText('R$ 7.468,08').length).toBeGreaterThan(0)
    expect(screen.getAllByText('R$ 7.000,00').length).toBeGreaterThan(0)
    expect(screen.getAllByText('R$ 468,08').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Yearly' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Year 1')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Monthly' }))
    expect(screen.getByText('Month 1')).toBeInTheDocument()
    expect(screen.getByText('Month 12')).toBeInTheDocument()
    expect(screen.queryByText('Month 13')).not.toBeInTheDocument()
    expect(screen.getByText('Total value', { selector: '.legend-item' })).toBeInTheDocument()
    expect(screen.getByText('Accrued interest', { selector: '.legend-item' })).toBeInTheDocument()
    expect(localStorage.length).toBe(0)
  })

  it('calculates an annual rate converted by equivalence', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.type(screen.getByLabelText('Initial amount (R$)'), '1000,00')
    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '0')
    await user.type(screen.getByLabelText('Interest rate (%)'), '12')
    await user.selectOptions(screen.getByLabelText('Rate period'), 'yearly')
    await user.type(screen.getByLabelText('Period'), '1')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'years')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    expect(screen.getAllByText('R$ 1.120,00').length).toBeGreaterThan(0)
    expect(screen.getAllByText('R$ 120,00').length).toBeGreaterThan(0)
  })

  it('supports zero rate with monthly contributions', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '100')
    await user.type(screen.getByLabelText('Interest rate (%)'), '0')
    await user.type(screen.getByLabelText('Period'), '10')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'months')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    expect(screen.getAllByText('R$ 1.000,00').length).toBeGreaterThan(0)
    expect(screen.getAllByText('R$ 0,00').length).toBeGreaterThan(0)
  })

  it('toggles monthly/annual table and chart together, including partial year', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.type(screen.getByLabelText('Initial amount (R$)'), '1000')
    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '100')
    await user.type(screen.getByLabelText('Interest rate (%)'), '1')
    await user.selectOptions(screen.getByLabelText('Rate period'), 'monthly')
    await user.type(screen.getByLabelText('Period'), '18')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'months')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    expect(screen.getByText('Year 1')).toBeInTheDocument()
    expect(screen.getByText('Year 2 (6 months)')).toBeInTheDocument()
    expect(screen.queryByText('Month 18')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Monthly' }))
    expect(screen.getByText('Month 18')).toBeInTheDocument()
    expect(screen.queryByText('Year 2 (6 months)')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Yearly' }))
    expect(screen.getByText('Year 2 (6 months)')).toBeInTheDocument()
    expect(screen.queryByText('Month 18')).not.toBeInTheDocument()
  })

  it('optionally shows net value after IR and IOF discounts', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.type(screen.getByLabelText('Initial amount (R$)'), '1000')
    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '500')
    await user.type(screen.getByLabelText('Interest rate (%)'), '1')
    await user.selectOptions(screen.getByLabelText('Rate period'), 'monthly')
    await user.type(screen.getByLabelText('Period'), '12')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'months')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    expect(screen.queryByText('Net value')).not.toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: /net value/i }))
    expect(screen.getByText('Net value')).toBeInTheDocument()
    expect(screen.getByText('IR (20%)')).toBeInTheDocument()
    expect(screen.getByText('IOF (0%)')).toBeInTheDocument()
    expect(screen.getAllByText('R$ 7.374,46').length).toBeGreaterThan(0)
    expect(screen.getAllByText('R$ 93,62').length).toBeGreaterThan(0)
    expect(screen.getByText('R$ 0,00')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: /net value/i }))
    expect(screen.queryByText('Net value')).not.toBeInTheDocument()
  })

  it('shows validation errors and clears the form and results', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.click(screen.getByRole('button', { name: 'Calculate' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/greater than zero/i)
    expect(screen.queryByText('Total interest')).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Initial amount (R$)'), '-10')
    await user.type(screen.getByLabelText('Period'), '12')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/negative/i)

    await user.clear(screen.getByLabelText('Initial amount (R$)'))
    await user.type(screen.getByLabelText('Initial amount (R$)'), '1000')
    await user.type(screen.getByLabelText('Period'), '1')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'years')
    await user.clear(screen.getByLabelText('Period'))
    await user.type(screen.getByLabelText('Period'), '101')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/100 years/i)

    await user.clear(screen.getByLabelText('Period'))
    await user.type(screen.getByLabelText('Period'), '1')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))
    expect(screen.getByText('Total interest')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByText('Total interest')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Initial amount (R$)')).toHaveValue('')
    expect(screen.getByLabelText('Monthly contribution (R$)')).toHaveValue('')
    expect(screen.getByLabelText('Interest rate (%)')).toHaveValue('')
    expect(screen.getByLabelText('Period')).toHaveValue('')
    expect(screen.getByLabelText('Rate period')).toHaveValue('yearly')
    expect(screen.getByLabelText('Period unit')).toHaveValue('years')
  })

  it('shows tooltip values on pointer interaction', async () => {
    const user = userEvent.setup()
    render(<CompoundInterestPage />)

    await user.type(screen.getByLabelText('Initial amount (R$)'), '1000')
    await user.type(screen.getByLabelText('Monthly contribution (R$)'), '500')
    await user.type(screen.getByLabelText('Interest rate (%)'), '1')
    await user.selectOptions(screen.getByLabelText('Rate period'), 'monthly')
    await user.type(screen.getByLabelText('Period'), '12')
    await user.selectOptions(screen.getByLabelText('Period unit'), 'months')
    await user.click(screen.getByRole('button', { name: 'Calculate' }))

    const chart = screen.getByRole('img', { name: /Evolution of total value/ })
    chart.getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: 640, bottom: 280, width: 640, height: 280, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect
    fireEvent.pointerDown(chart, { clientX: 640 })

    expect(screen.getByText('Total: R$ 7.468,08')).toBeInTheDocument()
    expect(screen.getByText('Interest: R$ 468,08')).toBeInTheDocument()
  })
})

describe('Compound interest navigation', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('navigates from the top bar to the calculator', async () => {
    render(<App />)
    await completeOnboarding()

    await userEvent.click(screen.getByRole('button', { name: 'Compound Interest' }))
    expect(screen.getByRole('heading', { name: 'Compound Interest Calculator' })).toBeInTheDocument()
  })
})
