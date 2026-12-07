import { describe, it, expect } from 'vitest'
import { parseImportRows, type ImportRow } from '../parser'
import type { AppState } from '../../domain/types'

const state: AppState = {
  schemaVersion: 2,
  settings: { monthlyIncome: 1500, weeklyHours: 20, hoursPerWorkday: 17 },
  categories: [{ id: 'c1', name: 'Food & Drinks', color: '#FF6B6B' }],
  entries: [],
  conversionUnit: 'hours',
}

const baseRow: ImportRow = {
  Date: '2026-01-02',
  Description: 'Lunch',
  Category: 'Food & Drinks',
  Price: 375,
  'Transaction Type': 'Expense',
}

describe('parseImportRows', () => {
  it('maps an existing category by name and creates an entry', () => {
    const { entries, categories, errors } = parseImportRows([baseRow], state)
    expect(errors).toEqual([])
    expect(categories).toEqual([])
    expect(entries).toEqual([
      expect.objectContaining({
        description: 'Lunch',
        categoryId: 'c1',
        amount: 375,
        type: 'expense',
        date: '2026-01-02',
      }),
    ])
  })

  it('creates categories that do not exist yet', () => {
    const { entries, categories, errors } = parseImportRows(
      [{ ...baseRow, Category: 'New Cat' }],
      state,
    )
    expect(errors).toEqual([])
    expect(categories).toHaveLength(1)
    expect(categories[0].name).toBe('New Cat')
    expect(entries[0].categoryId).toBe(categories[0].id)
  })

  it('treats Income and Expense transaction types case-insensitively', () => {
    const { entries, errors } = parseImportRows(
      [
        { ...baseRow, 'Transaction Type': 'INCOME', Description: 'Salary' },
        { ...baseRow, 'Transaction Type': 'expense', Description: 'Lunch' },
      ],
      state,
    )
    expect(errors).toEqual([])
    expect(entries[0].type).toBe('income')
    expect(entries[1].type).toBe('expense')
  })

  it('parses price from string with BRL formatting', () => {
    const { entries, errors } = parseImportRows(
      [{ ...baseRow, Price: 'R$ 375,00' }],
      state,
    )
    expect(errors).toEqual([])
    expect(entries[0].amount).toBe(375)
  })

  it('skips fully empty rows', () => {
    const { entries, errors } = parseImportRows(
      [{}, { ...baseRow }, {}],
      state,
    )
    expect(errors).toEqual([])
    expect(entries).toHaveLength(1)
  })

  it('collects validation errors per row', () => {
    const { entries, errors } = parseImportRows(
      [
        { ...baseRow, Date: 'not-a-date' },
        { ...baseRow, Description: '', Price: -10 },
        { ...baseRow },
      ],
      state,
    )
    expect(entries).toHaveLength(1)
    expect(errors.length).toBeGreaterThan(0)
    expect(errors.some((e) => e.includes('invalid date'))).toBe(true)
    expect(errors.some((e) => e.includes('price must be greater than 0'))).toBe(true)
  })
})
