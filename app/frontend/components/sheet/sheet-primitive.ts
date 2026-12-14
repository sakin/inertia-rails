// A spreadsheet grid, defined once with UI SDK core behaviors:
//   createGridFocus  - one tab stop, arrow keys, Home/End/PageUp/PageDown
//   createCellRange  - drag and Shift+arrow ranges, select row/column/all, copy as tab-separated text
//   createInlineEdit - Enter/F2/typing starts an edit, Enter/Tab save, Escape puts the old value back
// The cell VALUES are not in this primitive. They live in the React page (and on the server),
// and reach the primitive through the `read` and `commit` options.
import {
  createCellRange, createGridFocus, createInlineEdit, definePrimitive,
  type CellBounds, type CellRange, type GridCell,
} from '@ui-sdk/core'

export type SheetOptions = {
  rows: number
  cols: number
  /** Current text of a cell. */
  read: (row: number, col: number) => string
  /** Saves new text. Returns an error message to keep the editor open, or null when it went through. */
  commit: (row: number, col: number, text: string) => string | null
}

type SheetState = {
  active: GridCell | null
  range: CellRange | null
  editing: string | null
  error: { id: string; message: string } | null
}

export const cellId = (row: number, col: number) => `${row}:${col}`
const parseId = (id: string) => {
  const [row, col] = id.split(':').map(Number)
  return { row, col }
}

// "A1" style names for tests, labels and the status line.
export const columnLetter = (col: number) => String.fromCharCode(65 + col)
export const cellName = (row: number, col: number) => `${columnLetter(col)}${row + 1}`

const GRID_KEYS = [
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'mod+Home', 'mod+End', 'PageUp', 'PageDown',
  'shift+ArrowUp', 'shift+ArrowDown', 'shift+ArrowLeft', 'shift+ArrowRight', 'shift+Home', 'shift+End',
  'shift+ ', 'mod+ ', 'mod+a', 'Escape', 'Enter', 'F2',
] as const

export const sheet = definePrimitive({
  name: 'sheet',
  options: { rows: 'number', cols: 'number', read: 'action', commit: 'action' },
  state: (_options: SheetOptions): SheetState => ({ active: null, range: null, editing: null, error: null }),
  api: (context) => {
    const { store } = context
    const rows = () => context.options().rows
    const cols = () => context.options().cols

    const grid = createGridFocus<SheetState>(context, { key: 'active', rows, cols })
    const range = createCellRange<SheetState>(context, { key: 'range', grid, rows, cols })
    const edit = createInlineEdit<SheetState>(context, {
      key: 'editing',
      value: (id) => {
        const { row, col } = parseId(id)
        return context.options().read(row, col)
      },
      commit: (id, text) => {
        const { row, col } = parseId(id)
        const message = context.options().commit(row, col, text)
        store.set({ error: message ? { id, message } : null })
        return !message
      },
    })

    return {
      grid,
      range,
      edit,
      clearError: () => store.get().error && store.set({ error: null }),
      // Tab and Enter inside the editor: save, then move on like a spreadsheet does.
      editorKeydown(event: KeyboardEvent) {
        const id = store.get().editing
        if (event.key === 'Tab') event.preventDefault() // never let focus leave the editor, saved or not
        if (event.key === 'Escape') store.set({ error: null })
        const handled = edit.inputKeydown(event)
        if (!handled || !id || store.get().editing) return
        const { row, col } = parseId(id)
        if (event.key === 'Enter') grid.focus({ row: row + (event.shiftKey ? -1 : 1), col })
        if (event.key === 'Tab') grid.focus({ row, col: col + (event.shiftKey ? -1 : 1) })
      },
      // Copy the selected range as tab-separated text, the way spreadsheets paste it.
      copy(event: ClipboardEvent) {
        if ((event.target as HTMLElement).closest('input')) return // let the editor copy its own text
        const state = store.get()
        const text = range.text(state, ({ row, col }) => context.options().read(row, col))
        event.preventDefault()
        event.clipboardData?.setData('text/plain', text)
      },
    }
  },
  slots: (slot) => ({
    // The whole component. Its children can read the selection (for the sum and average).
    root: slot<object, { bounds: CellBounds | null; editing: boolean }>({
      state: (state, { api }) => ({ bounds: api.range.bounds(state), editing: state.editing !== null }),
    }),

    grid: slot({
      role: 'grid',
      keys: { none: 'The cells handle the keys.' },
      attrs: () => ({ 'aria-multiselectable': 'true' }),
      on: { copy: (event, { api }) => api.copy(event as ClipboardEvent) },
    }),

    // Column letters and row numbers. A press selects the whole column or row.
    header: slot<{ id: string; axis: string; index: number }, object>({
      props: { id: 'string', axis: 'string', index: 'number' },
      on: {
        click: (_event, { api, props }) => {
          if (props.axis === 'col') api.range.selectColumns(props.index)
          else api.range.selectRows(props.index)
        },
      },
    }),

    cell: slot<{ id: string; row: number; col: number }, { active: boolean; editing: boolean; error: string | null }>({
      props: { id: 'string', row: 'number', col: 'number' }, // the id is the part's key: without it every cell shares one record of props
      role: 'gridcell',
      focus: 'roving',
      keys: GRID_KEYS,
      state: (state, { props, api }) => {
        const id = cellId(props.row, props.col)
        return {
          active: api.grid.isActive(state, props),
          editing: state.editing === id,
          error: state.error?.id === id ? state.error.message : null,
        }
      },
      attrs: (state, { props, api }) => ({
        tabindex: api.grid.tabIndex(state, props),
        ...api.range.cellAttrs(state, props),
      }),
      on: {
        keydown: (event, { el, api, props }) =>
          event.target === el &&
          (api.edit.keydown(event as KeyboardEvent, cellId(props.row, props.col)) || api.range.keydown(event as KeyboardEvent)),
        dblclick: (event, { api, props }) => api.edit.dblclick(event as MouseEvent, cellId(props.row, props.col)),
        pointerdown: (event, { api, props }) => {
          if ((event.target as HTMLElement).closest('input')) return // a press inside the editor is just a caret move
          api.range.pointerdown(event as PointerEvent, props)
        },
      },
      bind: (el, { api, props }) => api.range.bind(el, props),
    }),

    editor: slot({
      attrs: () => ({ type: 'text', autocomplete: 'off' }),
      on: {
        input: (_event, { api }) => api.clearError(),
        keydown: (event, { api }) => api.editorKeydown(event as KeyboardEvent),
        focusout: (event, { api }) => {
          // Leaving the field saves. A refused value (a bad number) is put back instead of stranding the editor.
          api.edit.end('focus-out', event) || api.edit.cancel()
        },
      },
      bind: (el, { api }) => {
        api.clearError() // a new edit starts clean
        return api.edit.bindInput(el as HTMLInputElement)
      },
    }),
  }),
})

