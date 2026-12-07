import { describe, it, expect } from 'vitest'
import ExcelJS from 'exceljs'
import { readXlsxFile } from '../xlsx'

async function workbookToFile(sheets: { name: string; rows: Record<string, unknown>[] }[]): Promise<File> {
  const workbook = new ExcelJS.Workbook()
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name)
    if (sheet.rows.length === 0) continue
    const headers = Object.keys(sheet.rows[0])
    worksheet.columns = headers.map((h) => ({ header: h, key: h }))
    for (const row of sheet.rows) worksheet.addRow(row)
  }
  const buffer = await workbook.xlsx.writeBuffer()
  return new File([buffer], 'data.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

describe('readXlsxFile', () => {
  it('reads all sheets into rows keyed by header', async () => {
    const file = await workbookToFile([
      {
        name: '2026-01 January',
        rows: [
          { Date: '2026-01-02', Description: 'Lunch', Category: 'Food', Price: 375, 'Transaction Type': 'Expense', Hours: 20, Workdays: 1.18 },
          { Date: '2026-01-03', Description: 'Salary', Category: 'Investment', Price: 5000, 'Transaction Type': 'Income', Hours: 0, Workdays: 0 },
        ],
      },
      {
        name: '2026-02 February',
        rows: [
          { Date: '2026-02-01', Description: 'Fund', Category: 'Investment', Price: 100, 'Transaction Type': 'Expense', Hours: 5.33, Workdays: 0.31 },
        ],
      },
    ])
    const rows = await readXlsxFile(file)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toEqual({
      date: '2026-01-02',
      description: 'Lunch',
      category: 'Food',
      price: 375,
      'transaction type': 'Expense',
      hours: 20,
      workdays: 1.18,
    })
    expect(rows[2].date).toBe('2026-02-01')
  })

  it('returns an empty array for a workbook without data rows', async () => {
    const file = await workbookToFile([{ name: 'Empty', rows: [] }])
    const rows = await readXlsxFile(file)
    expect(rows).toEqual([])
  })
})
