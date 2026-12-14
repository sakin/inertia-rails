import { useCallback, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Badge, Card, CardContent, cx } from '@/components/controls'
import { firstError } from '@/components/field-error'
import { SelectCellDropdown, type SelectController } from '@/components/sheet/select-cell'
import { Sheet, SheetCell, SheetEditor, SheetGrid, SheetHeader } from '@/components/sheet/sheet-parts'
import { cellName, columnLetter } from '@/components/sheet/sheet-primitive'

type Column = { label: string; type: 'text' | 'number' | 'select'; options?: string[] }
type Status = { kind: 'idle' | 'saving' | 'saved' | 'error'; text: string }

// Same rule as Sheet::NUMBER on the server. The client checks first for instant feedback,
// and the server checks again, so a request that skips the page still cannot save text into a number column.
const NUMBER = /^-?(\d+(\.\d+)?|\.\d+)$/
const toNumber = (text: string) => (NUMBER.test(text.trim()) ? Number(text) : null)

export default function SpreadsheetShow({
  columns,
  cells: savedCells,
}: {
  columns: Column[]
  cells: string[][]
  saved_at: string
}) {
  // The page keeps its own copy of the grid. Edits show at once, and are sent to the server one cell at a time.
  const [cells, setCells] = useState(savedCells)
  const cellsRef = useRef(cells)
  const [status, setStatus] = useState<Status>({ kind: 'idle', text: 'Loaded from the server' })
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const inFlight = useRef(0)

  // Controllers of the mounted select-cell dropdowns (only the active cell has one), keyed by A1 name.
  const lists = useRef(new Map<string, SelectController>())
  const register = useCallback((name: string, controller: SelectController | null) => {
    if (controller) lists.current.set(name, controller)
    else lists.current.delete(name)
  }, [])

  const rows = cells.length
  const read = (row: number, col: number) => cellsRef.current[row]?.[col] ?? ''

  const writeLocal = (row: number, col: number, value: string) => {
    cellsRef.current = cellsRef.current.map((r, i) => (i === row ? r.map((c, j) => (j === col ? value : c)) : r))
    setCells(cellsRef.current)
  }

  // Called by the inline edit when the user saves. Returns a message to keep the editor open.
  const commit = (row: number, col: number, raw: string): string | null => {
    let text = raw.trim()
    const column = columns[col]
    if (column.type === 'number' && text !== '' && toNumber(text) === null) {
      return `${column.label} must be a number.`
    }
    if (column.type === 'select' && text !== '') {
      // Typing a value that matches an option, in any case, sets that option. Anything else is refused
      // and the old value stays (Excel's "Stop" style).
      const match = column.options?.find((o) => o.toLowerCase() === text.toLowerCase())
      if (!match) return `${column.label} must be one of ${column.options?.join(', ')}.`
      text = match
    }
    if (text === read(row, col)) return null

    const before = read(row, col)
    writeLocal(row, col, text)
    setServerErrors(({ [`${row}:${col}`]: _gone, ...rest }) => rest)
    inFlight.current += 1
    setStatus({ kind: 'saving', text: `Saving ${cellName(row, col)}…` })

    router.patch(
      '/inertia/spreadsheet',
      { row, col, value: text },
      {
        preserveScroll: true,
        preserveState: true,
        async: true, // keep earlier edits in flight when the next one is saved
        only: ['saved_at'], // the grid is already up to date here, so do not send it back
        onError: (errors) => {
          writeLocal(row, col, before) // the server refused it: put the old value back
          const message = firstError(Object.values(errors)[0]) ?? 'The server refused it.'
          setServerErrors((prev) => ({ ...prev, [`${row}:${col}`]: message }))
          setStatus({ kind: 'error', text: `${cellName(row, col)} not saved: ${message}` })
        },
        onSuccess: () => setStatus({ kind: 'saved', text: `Saved ${cellName(row, col)}` }),
        onFinish: () => {
          inFlight.current -= 1
          if (inFlight.current === 0) setStatus((s) => (s.kind === 'saving' ? { kind: 'saved', text: 'All changes saved' } : s))
        },
      },
    )
    return null
  }

  return (
    <AppShell>
      <PageHeader
        title="Spreadsheet (UI SDK grid behaviors)"
        lead="Arrow keys move, Shift+arrows or a drag select a range, Ctrl+C copies it as tab-separated text. Enter or F2 edits, typing starts over, Escape restores, Enter moves down, Tab moves right. Number columns refuse text. Status and Priority are select columns: the active cell shows a ▼ arrow, and Alt+Down, Enter, F2 or a click on the arrow opens the list (arrows choose, Enter or a click picks, Escape closes). Typing an option sets it, and anything else is refused. Edits are saved through Inertia, one cell at a time."
      />
      <Sheet
        rows={rows}
        cols={columns.length}
        read={read}
        commit={commit}
        isSelect={(col) => columns[col].type === 'select'}
        openList={(row, col) => {
          void lists.current.get(cellName(row, col))?.open()
        }}
        data-testid="sheet">
        {({ bounds }) => {
          const nums: number[] = []
          if (bounds) {
            for (let r = bounds.top; r <= bounds.bottom; r++)
              for (let c = bounds.left; c <= bounds.right; c++) {
                const n = toNumber(cells[r][c])
                if (n !== null && cells[r][c].trim() !== '') nums.push(n)
              }
          }
          const sum = nums.reduce((a, b) => a + b, 0)
          const selection = bounds
            ? bounds.top === bounds.bottom && bounds.left === bounds.right
              ? cellName(bounds.top, bounds.left)
              : `${cellName(bounds.top, bounds.left)}:${cellName(bounds.bottom, bounds.right)}`
            : 'nothing'
          const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

          return (
            <Card>
              <CardContent className="space-y-4 py-4">
                <div className="overflow-x-auto">
                  <SheetGrid aria-label="Budget" className="sheet-grid border-separate border-spacing-0 text-sm select-none" style={{ touchAction: 'none' }}>
                    <thead>
                      <tr>
                        <th className="sheet-corner" aria-hidden="true" />
                        {columns.map((column, c) => (
                          <SheetHeader key={c} axis="col" index={c} scope="col" className="sheet-head cursor-pointer" data-testid={`col-${columnLetter(c)}`}>
                            {columnLetter(c)}
                            <span className="ml-1 font-normal text-muted-foreground">{column.label}</span>
                          </SheetHeader>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {cells.map((row, r) => (
                        <tr key={r}>
                          <SheetHeader axis="row" index={r} scope="row" className="sheet-head w-10 cursor-pointer" data-testid={`row-${r + 1}`}>
                            {r + 1}
                          </SheetHeader>
                          {row.map((value, c) => (
                            <SheetCell
                              key={c}
                              row={r}
                              col={c}
                              data-cell={cellName(r, c)}
                              className={cx('sheet-cell relative h-8 px-2', columns[c].type === 'number' ? 'min-w-20' : columns[c].type === 'select' ? 'min-w-28' : c === 0 ? 'min-w-24' : 'min-w-40', columns[c].type === 'number' ? 'text-right tabular-nums' : 'text-left', columns[c].type === 'select' && 'pr-6')}
                            >
                              {({ editing, error, active }) => {
                                const shownError = error ?? serverErrors[`${r}:${c}`] ?? null
                                return (
                                  <>
                                    <span aria-hidden={editing || undefined} className={cx('block truncate', editing && 'invisible')}>
                                      {value || ' '}
                                    </span>
                                    {editing && (
                                      <SheetEditor
                                        aria-label={`Edit ${cellName(r, c)}`}
                                        aria-invalid={error ? true : undefined}
                                        className={cx(
                                          'absolute inset-0 z-10 block h-full w-full rounded-none border-0 bg-white px-2 py-0 text-sm outline-2 -outline-offset-2 focus:ring-0',
                                          columns[c].type === 'number' && 'text-right',
                                          error ? 'outline-destructive' : 'outline-blue-600',
                                        )}
                                        data-testid="cell-editor"
                                      />
                                    )}
                                    {columns[c].type === 'select' && active && !editing && (
                                      <SelectCellDropdown
                                        cellName={cellName(r, c)}
                                        label={columns[c].label}
                                        value={value}
                                        options={columns[c].options ?? []}
                                        register={register}
                                        onPick={(option) => {
                                          const message = commit(r, c, option)
                                          if (message) setServerErrors((prev) => ({ ...prev, [`${r}:${c}`]: message }))
                                        }}
                                      />
                                    )}
                                    {shownError && (
                                      <span role="alert" data-testid="cell-error" className={cx('absolute top-full z-20 mt-0.5', c >= columns.length - 2 ? 'right-0' : 'left-0', ' rounded bg-destructive px-2 py-0.5 text-xs whitespace-nowrap text-white shadow')}>
                                        {shownError}
                                      </span>
                                    )}
                                  </>
                                )
                              }}
                            </SheetCell>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </SheetGrid>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-3 text-sm" data-testid="sheet-stats">
                  <span>Selected: <strong data-testid="stat-selection">{selection}</strong></span>
                  <span>Numbers: <strong data-testid="stat-count">{nums.length}</strong></span>
                  <span>Sum: <strong data-testid="stat-sum">{nums.length ? fmt(sum) : '–'}</strong></span>
                  <span>Average: <strong data-testid="stat-average">{nums.length ? fmt(sum / nums.length) : '–'}</strong></span>
                  <span className="ml-auto flex items-center gap-2" data-testid="save-status" data-state={status.kind}>
                    <Badge variant={status.kind === 'error' ? 'destructive' : status.kind === 'saving' ? 'secondary' : 'outline'}>
                      {status.kind === 'saving' ? 'Saving' : status.kind === 'error' ? 'Error' : status.kind === 'saved' ? 'Saved' : 'Ready'}
                    </Badge>
                    <span className="text-muted-foreground">{status.text}</span>
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        }}
      </Sheet>
    </AppShell>
  )
}
