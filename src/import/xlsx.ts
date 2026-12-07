import ExcelJS from 'exceljs'
import type { ImportRow } from './parser'
import { normalizeHeader } from './parser'

export async function readXlsxFile(file: File): Promise<ImportRow[]> {
  const buffer = await file.arrayBuffer()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const rows: ImportRow[] = []
  for (const worksheet of workbook.worksheets) {
    let headers: string[] | null = null
    worksheet.eachRow((row) => {
      const values = row.values as unknown[]
      if (!headers) {
        headers = values.slice(1).map(normalizeHeader)
        return
      }
      const cellValues = values.slice(1)
      if (cellValues.every((v) => v == null || v === '')) return
      const obj: ImportRow = {}
      headers.forEach((header, index) => {
        if (header) obj[header] = cellValues[index]
      })
      rows.push(obj)
    })
  }
  return rows
}
