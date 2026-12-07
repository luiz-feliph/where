import type { ImportRow } from './parser'
import { normalizeHeader } from './parser'

export async function readCsvFile(file: File): Promise<ImportRow[]> {
  const text = await file.text()
  return parseCsv(text)
}

function parseCsv(text: string): ImportRow[] {
  const records = splitCsvRecords(text)
  if (records.length === 0) return []
  const headers = records[0].map(normalizeHeader)
  const rows: ImportRow[] = []
  for (let i = 1; i < records.length; i++) {
    const record = records[i]
    if (record.every((cell) => cell.trim() === '')) continue
    const obj: ImportRow = {}
    headers.forEach((header, index) => {
      if (header) obj[header] = record[index] ?? ''
    })
    rows.push(obj)
  }
  return rows
}

function splitCsvRecords(text: string): string[][] {
  const records: string[][] = []
  let current: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += ch
      i++
    } else if (ch === '"') {
      inQuotes = true
      i++
    } else if (ch === ',') {
      current.push(field)
      field = ''
      i++
    } else if (ch === '\r') {
      i++
      if (i < text.length && text[i] === '\n') i++
      current.push(field)
      field = ''
      records.push(current)
      current = []
    } else if (ch === '\n') {
      current.push(field)
      field = ''
      records.push(current)
      current = []
      i++
    } else {
      field += ch
      i++
    }
  }
  if (field !== '' || current.length > 0) {
    current.push(field)
    records.push(current)
  }
  return records
}
