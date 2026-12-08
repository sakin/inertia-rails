import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FieldError, type ErrorValue } from '@/components/field-error'
import type { ContactAddress } from '@/types'

// Nested array fields for the Inertia forms.
// Each row posts names like addresses_attributes[0][street], which Rails' accepts_nested_attributes_for reads.
// Error keys look like addresses_attributes.0.street, matching the names.
export type AddressRow = ContactAddress & { key: string }

export function newAddressRow(): AddressRow {
  return { key: crypto.randomUUID(), label: 'home', street: '', city: '', postcode: '' }
}

export function AddressRows({
  rows,
  onChange,
  errors,
  fieldPrefix = 'addresses_attributes',
}: {
  rows: AddressRow[]
  onChange: (rows: AddressRow[]) => void
  errors: Record<string, ErrorValue>
  fieldPrefix?: string
}) {
  const update = (index: number, patch: Partial<AddressRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  return (
    <div className="space-y-3" data-testid="address-rows">
      {rows.map((row, index) => {
        const name = (field: string) => `${fieldPrefix}[${index}][${field}]`
        const err = (field: string) => errors[`${fieldPrefix}.${index}.${field}`]
        if (row._destroy) {
          // Keep the id and _destroy in the request so Rails removes the existing record.
          return (
            <div key={row.key} hidden>
              <input type="hidden" name={name('id')} value={row.id} />
              <input type="hidden" name={name('_destroy')} value="1" />
            </div>
          )
        }
        return (
          <div key={row.key} className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-2" data-testid="address-row">
            {row.id !== undefined && <input type="hidden" name={name('id')} value={row.id} />}
            <div className="space-y-1.5">
              <Label htmlFor={`addr-${row.key}-label`}>Label</Label>
              <select
                id={`addr-${row.key}-label`}
                name={name('label')}
                value={row.label ?? 'home'}
                onChange={(e) => update(index, { label: e.target.value })}
                className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              >
                <option value="home">Home</option>
                <option value="work">Work</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`addr-${row.key}-street`}>Street</Label>
              <Input
                id={`addr-${row.key}-street`}
                name={name('street')}
                value={row.street}
                onChange={(e) => update(index, { street: e.target.value })}
                aria-invalid={!!err('street')}
              />
              <FieldError message={err('street')} testId={`address-${index}-street-error`} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`addr-${row.key}-city`}>City</Label>
              <Input
                id={`addr-${row.key}-city`}
                name={name('city')}
                value={row.city}
                onChange={(e) => update(index, { city: e.target.value })}
                aria-invalid={!!err('city')}
              />
              <FieldError message={err('city')} testId={`address-${index}-city-error`} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`addr-${row.key}-postcode`}>Postcode</Label>
              <Input
                id={`addr-${row.key}-postcode`}
                name={name('postcode')}
                value={row.postcode ?? ''}
                onChange={(e) => update(index, { postcode: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid={`remove-address-${index}`}
                onClick={() => {
                  if (row.id !== undefined) update(index, { _destroy: true })
                  else onChange(rows.filter((_, i) => i !== index))
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
