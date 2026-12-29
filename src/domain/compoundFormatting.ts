const BRL_PT_BR_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const COMPACT_BRL_PT_BR_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatBRLPtBR(value: number): string {
  return BRL_PT_BR_FORMATTER.format(value).replace(/\u00A0/g, ' ')
}

export function formatCompactBRLPtBR(value: number): string {
  return COMPACT_BRL_PT_BR_FORMATTER.format(value).replace(/\u00A0/g, ' ')
}

export function formatPercentPtBR(rate: number): string {
  return `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
}

export function parseDecimalPtBR(value: string): number {
  const trimmed = value.trim()
  if (trimmed === '') return 0

  const cleaned = trimmed.replace(/[^0-9.,-]/g, '')
  if (cleaned === '' || cleaned === '-') return Number.NaN

  let normalized = cleaned
  if (normalized.includes(',')) {
    normalized = normalized.replace(/\./g, '').replace(/,/g, '.')
  } else if ((normalized.match(/\./g) ?? []).length > 1) {
    normalized = normalized.replace(/\./g, '')
  }

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : Number.NaN
}
