import { useState } from 'react'
import { useApp } from '../../state/context'
import { parseBRLToReais } from '../../domain/formatting'
import { validateSettings } from '../../domain/validation'
import { importFromFile, type ImportResult } from '../../import'

export function SettingsPage() {
  const { state, dispatch } = useApp()
  const [income, setIncome] = useState(state.settings ? state.settings.monthlyIncome.toFixed(2) : '')
  const [weeklyHours, setWeeklyHours] = useState(state.settings ? String(state.settings.weeklyHours) : '')
  const [hoursPerWorkday, setHoursPerWorkday] = useState(state.settings ? String(state.settings.hoursPerWorkday) : '17')
  const [errors, setErrors] = useState<string[]>([])
  const [saved, setSaved] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importing, setImporting] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const settings = {
      monthlyIncome: parseBRLToReais(income),
      weeklyHours: Number(weeklyHours),
      hoursPerWorkday: Number(hoursPerWorkday),
    }
    const errs = validateSettings(settings)
    if (errs.length > 0) {
      setErrors(errs)
      setSaved(false)
      return
    }
    setErrors([])
    dispatch({ type: 'SET_SETTINGS', payload: settings })
    setSaved(true)
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setErrors([])
    setSaved(false)
    setImportResult(null)
    setImporting(true)
    try {
      const result = await importFromFile(file, state)
      if (result.errors.length > 0) {
        setErrors(result.errors)
        setImportResult(null)
        return
      }
      for (const category of result.categories) {
        dispatch({ type: 'ADD_CATEGORY', payload: category })
      }
      for (const entry of result.entries) {
        dispatch({ type: 'ADD_ENTRY', payload: entry })
      }
      setImportResult(result)
    } catch {
      setErrors(['Could not read the file. Make sure it is a valid .xlsx or .csv.'])
    } finally {
      setImporting(false)
      ;(e.target as HTMLInputElement).value = ''
    }
  }

  return (
    <section className="settings-page">
      <h2>Settings</h2>
      <form onSubmit={handleSubmit} noValidate>
        <label>
          Monthly income (R$)
          <input aria-label="Monthly income (R$)" value={income} onChange={(e) => setIncome(e.target.value)} inputMode="decimal" />
        </label>
        <label>
          Hours worked per week
          <input aria-label="Hours worked per week" value={weeklyHours} onChange={(e) => setWeeklyHours(e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Hours that count as 1 workday
          <input aria-label="Hours that count as 1 workday" value={hoursPerWorkday} onChange={(e) => setHoursPerWorkday(e.target.value)} inputMode="numeric" />
        </label>
        {errors.length > 0 && (
          <ul role="alert" className="errors">
            {errors.map((err) => <li key={err}>{err}</li>)}
          </ul>
        )}
        {saved && <p role="status" className="saved">Saved</p>}
        <button type="button" className="btn primary">Save</button>
      </form>
      <h3>Import / Export</h3>
      <div className="import-export">
        <label>
          Import spreadsheet (.xlsx or .csv)
          <input
            type="file"
            accept=".xlsx,.csv"
            disabled={importing}
            onChange={handleFileChange}
          />
        </label>
        {importing && <p className="saved">Importing…</p>}
        {importResult && (
          <p role="status" className="saved">
            Imported {importResult.entries.length} entry(ies) and {importResult.categories.length} category(ies).
          </p>
        )}
        <button
          type="button"
          className="btn export"
          onClick={async () => {
            const { downloadExport } = await import('../../export/exportXlsx')
            await downloadExport(state)
          }}
        >
          Export spreadsheet (.xlsx)
        </button>
      </div>
    </section>
  )
}
