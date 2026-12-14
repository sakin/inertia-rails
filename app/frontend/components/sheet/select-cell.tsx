'use client'
import { useEffect, useState } from 'react'
import { createSelectController, Select, SelectContent, SelectItem, SelectTrigger } from '@ui-sdk/react/select'

export type SelectController = ReturnType<typeof createSelectController<string>>

// The dropdown of a select cell, like an Excel data validation list: a small arrow in the active cell, and a
// list of the allowed options under the cell. It is a UI SDK Select whose popup is anchored to the CELL
// (not to the arrow) and whose focus goes back to the cell when it closes.
// The grid opens it from the keyboard through a controller (Alt+Down, Enter, F2); the arrow opens it on a click.
// Only the active cell mounts one, so a 12-row sheet does not carry a Select per cell.
export function SelectCellDropdown({
  cellName,
  label,
  value,
  options,
  register,
  onPick,
}: {
  cellName: string
  label: string
  value: string
  options: string[]
  register: (cellName: string, controller: SelectController | null) => void
  onPick: (option: string) => void
}) {
  const [controller] = useState(() => createSelectController<string>())
  useEffect(() => {
    register(cellName, controller)
    return () => register(cellName, null)
  }, [cellName, controller, register])

  const cell = `[data-cell=${cellName}]`
  return (
    <Select
      items={options}
      value={options.includes(value) ? value : null}
      onValueChange={(next) => next != null && onPick(next as string)}
      controller={controller}
      modal={false} // an outside press must reach the cell under it, so one click closes the list AND selects that cell
    >
      <SelectTrigger
        tabIndex={-1}
        aria-label={`Open ${label} options for ${cellName}`}
        data-testid="select-arrow"
        className="absolute inset-y-0 right-0 z-10 flex w-5 cursor-pointer items-center justify-center border-l bg-muted text-[10px] text-muted-foreground outline-none hover:bg-accent"
      >
        <span aria-hidden="true">▼</span>
      </SelectTrigger>
      <SelectContent
        anchor={cell}
        finalFocus={cell}
        align="start"
        sideOffset={1}
        data-testid="select-list"
        className="z-50 m-0 min-w-(--anchor-width) rounded-sm border bg-popover p-0.5 text-sm text-popover-foreground shadow-md"
      >
        {options.map((option) => (
          <SelectItem
            key={option}
            value={option}
            className="cursor-default rounded-sm px-2 py-1 text-left outline-none data-highlighted:bg-blue-600 data-highlighted:text-white data-selected:font-semibold"
          >
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
