'use client'
import { createParts } from '@ui-sdk/react/primitive'
import { sheet } from './sheet-primitive'

// One element per slot: a div root, a <table role="grid">, <th> headers, <td> cells and an <input> editor.
export const { Root: Sheet, Grid: SheetGrid, Header: SheetHeader, Cell: SheetCell, Editor: SheetEditor } = createParts(sheet, {
  root: 'div',
  grid: 'table',
  header: 'th',
  cell: 'td',
  editor: 'input',
})
