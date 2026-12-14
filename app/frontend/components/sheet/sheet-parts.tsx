'use client'
import type { ComponentProps } from 'react'
import { createParts } from '@ui-sdk/react/primitive'
import { cellId, sheet } from './sheet-primitive'

// One element per slot: a div root, a <table role="grid">, <th> headers, <td> cells and an <input> editor.
const parts = createParts(sheet, {
  root: 'div',
  grid: 'table',
  header: 'th',
  cell: 'td',
  editor: 'input',
})

export const Sheet = parts.Root
export const SheetGrid = parts.Grid
export const SheetEditor = parts.Editor

// UI SDK keys a part by its `id` prop. A cell or header without one silently shares a single record of props
// with every other one (every handler then sees the LAST rendered cell's row and col), and nothing warns.
// So the raw parts are not exported: these wrappers derive the id from row/col (or axis/index), and cannot forget it.
type RawCellProps = ComponentProps<typeof parts.Cell>
export function SheetCell({ row, col, ...props }: Omit<RawCellProps, 'id'> & { row: number; col: number }) {
  return <parts.Cell {...(props as RawCellProps)} id={cellId(row, col)} row={row} col={col} />
}

type RawHeaderProps = ComponentProps<typeof parts.Header>
export function SheetHeader({ axis, index, ...props }: Omit<RawHeaderProps, 'id'> & { axis: 'col' | 'row'; index: number }) {
  return <parts.Header {...(props as RawHeaderProps)} id={`${axis}-${index}`} axis={axis} index={index} />
}
