import type { AppState, Category, Entry, TransactionType } from '../domain/types'
import { roundMoney } from '../domain/formatting'
import { validateCategoryName } from '../domain/validation'
import { getNextColor } from '../state/reducer'

export interface ImportRow {
  [key: string]: unknown
}

export interface ImportResult {
  entries: Entry[]
  categories: Category[]
  errors: string[]
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function normalizeHeader(value: unknown): string {
  return String(value ?? '').trim().toLowerCase()
}

function parseTransactionType(value: unknown): TransactionType | null {
  const raw = String(value ?? '').trim().toLowerCase()
  return raw === 'income' ? 'income' : raw === 'expense' ? 'expense' : null
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date) {
    const y = value.getUTCFullYear()
    const m = String(value.getUTCMonth() + 1).padStart(2, '0')
    const d = String(value.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return String(value ?? '').trim()
}

function parsePrice(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  if (value == null) return null
  const raw = String(value).replace(/[^0-9.,]/g, '').trim()
  if (raw === '') return null
  const cleaned = raw.includes(',') && !raw.includes('.') ? raw.replace(',', '.') : raw.replace(/,/g, '')
  const parsed = parseFloat(cleaned)
  if (!Number.isFinite(parsed)) return null
  return roundMoney(parsed)
}

export function parseImportRows(rows: ImportRow[], state: AppState): ImportResult {
  const errors: string[] = []
  const entries: Entry[] = []
  const categories: Category[] = []
  const categoryByName = new Map<string, Category>()
  for (const c of state.categories) categoryByName.set(c.name.toLowerCase(), c)

  const allCategories = () => [...state.categories, ...categories]

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNumber = i + 2
    const r: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(row)) {
      r[normalizeHeader(key)] = value
    }
    const get = (key: string): string => String(r[key] ?? '').trim()

    const date = normalizeDate(r['date'])
    const description = get('description')
    const categoryName = get('category')
    const price = parsePrice(r['price'])
    const type = parseTransactionType(r['transaction type'])

    const isEmpty =
      !date && !description && !categoryName && r['price'] == null && r['transaction type'] == null
    if (isEmpty) continue

    const rowErrors: string[] = []
    if (!DATE_PATTERN.test(date)) rowErrors.push(`Row ${rowNumber}: invalid date`)
    if (description.length === 0) rowErrors.push(`Row ${rowNumber}: description is required`)
    if (categoryName.length === 0) rowErrors.push(`Row ${rowNumber}: category is required`)
    if (price == null || price <= 0) rowErrors.push(`Row ${rowNumber}: price must be greater than 0`)
    if (!type) rowErrors.push(`Row ${rowNumber}: transaction type must be Income or Expense`)

    if (rowErrors.length > 0) {
      errors.push(...rowErrors)
      continue
    }

    // Validated above; narrows the types for the rest of the iteration.
    if (price == null || type == null) continue

    let category = categoryByName.get(categoryName.toLowerCase())
    if (!category) {
      const nameErrors = validateCategoryName(categoryName, allCategories().map((c) => c.name))
      if (nameErrors.length > 0) {
        errors.push(`Row ${rowNumber}: ${nameErrors[0]}`)
        continue
      }
      category = {
        id: crypto.randomUUID(),
        name: categoryName,
        color: getNextColor(allCategories()),
      }
      categories.push(category)
      categoryByName.set(categoryName.toLowerCase(), category)
    }

    entries.push({
      id: crypto.randomUUID(),
      date,
      description,
      categoryId: category.id,
      amount: roundMoney(price),
      type,
    })
  }

  return { entries, categories, errors }
}
