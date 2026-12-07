import type { AppState } from '../domain/types'
import { readXlsxFile } from './xlsx'
import { readCsvFile } from './csv'
import { parseImportRows, type ImportResult, type ImportRow } from './parser'

export async function importFromFile(file: File, state: AppState): Promise<ImportResult> {
  const rows = file.name.toLowerCase().endsWith('.csv')
    ? await readCsvFile(file)
    : await readXlsxFile(file)
  return parseImportRows(rows, state)
}

export type { ImportRow, ImportResult }
