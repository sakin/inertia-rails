import { useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Badge, Card, CardContent, cx } from '@/components/controls'
import { firstError } from '@/components/field-error'
import { Sheet, SheetCell, SheetEditor, SheetGrid, SheetHeader } from '@/components/sheet/sheet-parts'
import { cellId, cellName, columnLetter } from '@/components/sheet/sheet-primitive'

type Column = { label: string; type: 'text' | 'number' }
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

  const rows = cells.length
  const read = (row: number, col: number) => cellsRef.current[row]?.[col] ?? ''

  const writeLocal = (row: number, col: number, value: string) => {
    cellsRef.current = cellsRef.current.map((r, i) => (i === row ? r.map((c, j) => (j === col ? value : c)) : r))
    setCells(cellsRef.current)
  }

  // Called by the inline edit when the user saves. Returns a message to keep the editor open.
  const commit = (row: number, col: number, raw: string): string | null => {
    const text = raw.trim()
    if (columns[col].type === 'number' && text !== '' && toNumber(text) === null) {
      return `${columns[col].label} must be a number.`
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
        lead="Arrow keys move, Shift+arrows or a drag select a range, Ctrl+C copies it as tab-separated text. Enter or F2 edits, typing starts over, Escape restores, Enter moves down, Tab moves right. Number columns refuse text. Edits are saved through Inertia, one cell at a time."
      />
      <Sheet rows={rows} cols={columns.length} read={read} commit={commit} data-testid="sheet">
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
                          <SheetHeader key={c} id={`col-${c}`} axis="col" index={c} scope="col" className="sheet-head min-w-28 cursor-pointer" data-testid={`col-${columnLetter(c)}`}>
                            {columnLetter(c)}
                            <span className="ml-1 font-normal text-muted-foreground">{column.label}</span>
                          </SheetHeader>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {cells.map((row, r) => (
                        <tr key={r}>
                          <SheetHeader key="head" id={`row-${r}`} axis="row" index={r} scope="row" className="sheet-head w-10 cursor-pointer" data-testid={`row-${r + 1}`}>
                            {r + 1}
                          </SheetHeader>
                          {row.map((value, c) => (
                            <SheetCell
                              key={c}
                              id={cellId(r, c)}
                              row={r}
                              col={c}
                              data-cell={cellName(r, c)}
                              className={cx('sheet-cell relative h-8 min-w-28 px-2', columns[c].type === 'number' ? 'text-right tabular-nums' : 'text-left')}
                            >
                              {({ editing, error }) => {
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
                                    {shownError && (
                                      <span role="alert" data-testid="cell-error" className="absolute top-full left-0 z-20 mt-0.5 rounded bg-destructive px-2 py-0.5 text-xs whitespace-nowrap text-white shadow">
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
