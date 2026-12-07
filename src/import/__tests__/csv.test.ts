import { describe, it, expect } from 'vitest'
import { readCsvFile } from '../csv'

function csvFile(text: string): File {
  return new File([text], 'data.csv', { type: 'text/csv' })
}

describe('readCsvFile', () => {
  it('parses a simple CSV with headers', async () => {
    const file = csvFile(
      'Date,Description,Category,Price,Transaction Type,Hours,Workdays\n' +
        '2026-01-02,Lunch,Food,375.00,Expense,20,1.18\n' +
        '2026-01-03,Salary,Investment,5000,Income,0,0\n',
    )
    const rows = await readCsvFile(file)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toEqual({
      date: '2026-01-02',
      description: 'Lunch',
      category: 'Food',
      price: '375.00',
      'transaction type': 'Expense',
      hours: '20',
      workdays: '1.18',
    })
  })

  it('handles quoted fields containing commas', async () => {
    const file = csvFile(
      'Date,Description,Category,Price,Transaction Type\n' +
        '2026-01-02,"Lunch, dinner",Food,375,Expense\n',
    )
    const rows = await readCsvFile(file)
    expect(rows).toHaveLength(1)
    expect(rows[0].description).toBe('Lunch, dinner')
  })

  it('handles CRLF line endings', async () => {
    const file = csvFile(
      'Date,Description,Category,Price,Transaction Type\r\n' +
        '2026-01-02,Lunch,Food,375,Expense\r\n',
    )
    const rows = await readCsvFile(file)
    expect(rows).toHaveLength(1)
    expect(rows[0].date).toBe('2026-01-02')
  })

  it('skips empty rows and returns empty array for header-only', async () => {
    const file = csvFile('Date,Description,Category,Price,Transaction Type\n\n')
    const rows = await readCsvFile(file)
    expect(rows).toEqual([])
  })
})
