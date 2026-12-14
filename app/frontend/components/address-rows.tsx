import { Button, SelectField, TextField } from '@/components/controls'
import type { ErrorValue } from '@/components/field-error'
import type { ContactAddress } from '@/types'

// Nested array fields for the Inertia forms.
// Each row posts names like addresses_attributes[0][street], which Rails' accepts_nested_attributes_for reads.
// Error keys look like addresses_attributes.0.street, matching the names.
export type AddressRow = ContactAddress & { key: string }

export const ADDRESS_LABELS = ['home', 'work', 'other']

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
            <SelectField
              label="Label"
              name={name('label')}
              items={ADDRESS_LABELS}
              value={row.label ?? 'home'}
              onValueChange={(label) => update(index, { label })}
            />
            <TextField
              label="Street"
              name={name('street')}
              value={row.street}
              onValueChange={(street) => update(index, { street })}
              error={err('street')}
              errorTestId={`address-${index}-street-error`}
            />
            <TextField
              label="City"
              name={name('city')}
              value={row.city}
              onValueChange={(city) => update(index, { city })}
              error={err('city')}
              errorTestId={`address-${index}-city-error`}
            />
            <TextField
              label="Postcode"
              name={name('postcode')}
              value={row.postcode ?? ''}
              onValueChange={(postcode) => update(index, { postcode })}
            />
            <div className="flex items-center gap-2 sm:col-span-2">
              <Button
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
