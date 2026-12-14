import { useState } from 'react'
import { Form } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { AddressRows, newAddressRow, type AddressRow } from '@/components/address-rows'
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  CheckboxField, ProgressBar, SelectField, TextAreaField, TextField,
} from '@/components/controls'

// Create form built with the <Form> component.
// - Validation errors come back as props after a redirect (no 422). They show next to each field.
// - Dependent field: the company input appears only when kind is "company".
// - Nested array: address rows (add and remove) post addresses_attributes[i][...].
// - File upload: the avatar sends a progress percentage through the slot props.
export default function ContactNew({ kinds }: { kinds: string[] }) {
  const [kind, setKind] = useState('person')
  const [addresses, setAddresses] = useState<AddressRow[]>([])

  return (
    <AppShell>
      <PageHeader
        title="New contact (<Form> component)"
        lead="Submit empty to see server errors. The company field appears only for kind = company. Add addresses, pick an avatar, and watch the progress bar."
      />
      <Card>
        <CardHeader>
          <CardTitle>Create a contact</CardTitle>
          <CardDescription>Posts to /inertia/contacts. Validation runs on the server.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form
            action="/inertia/contacts"
            method="post"
            resetOnSuccess
            options={{ preserveScroll: true }}
            data-testid="new-contact-form"
            className="space-y-6"
          >
            {({ errors, processing, progress, isDirty, wasSuccessful, hasErrors }) => (
              <>
                <div className="flex flex-wrap gap-2">
                  {isDirty && <Badge variant="outline" data-testid="dirty-badge">Unsaved changes</Badge>}
                  {hasErrors && <Badge variant="destructive" data-testid="has-errors-badge">Has errors</Badge>}
                  {wasSuccessful && <Badge data-testid="success-badge">Saved</Badge>}
                </div>

                {hasErrors && (
                  <div role="alert" data-testid="form-errors-summary" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
                    Please fix the highlighted fields.
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Name" id="name" name="name" placeholder="Full name" error={errors.name} errorTestId="error-name" data-testid="field-name" />
                  <TextField label="Email" id="email" name="email" type="email" error={errors.email} errorTestId="error-email" data-testid="field-email" />
                  <TextField label="Phone" id="phone" name="phone" type="tel" />
                  <SelectField label="Kind" name="kind" items={kinds} value={kind} onValueChange={setKind} error={errors.kind} testId="field-kind" />

                  {kind === 'company' && (
                    <div className="sm:col-span-2" data-testid="company-field">
                      <TextField label="Company (dependent field)" id="company" name="company" error={errors.company} errorTestId="error-company" data-testid="field-company" />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <TextField label="Avatar (up to 2 MB)" id="avatar" name="avatar" type="file" accept="image/*" error={errors.avatar} className="h-auto py-1.5" data-testid="field-avatar" />
                    {progress && (
                      <div className="space-y-1" data-testid="upload-progress">
                        <ProgressBar value={progress.percentage ?? 0} label="Avatar upload progress" />
                        <p className="text-xs text-muted-foreground">Uploading {progress.percentage}%</p>
                      </div>
                    )}
                  </div>

                  <CheckboxField label="VIP contact" name="vip" value="true" className="sm:col-span-2" />

                  <div className="sm:col-span-2">
                    <TextAreaField label="Notes" id="notes" name="notes" rows={3} error={errors.notes} />
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">Addresses (nested array)</h3>
                    <Button variant="outline" size="sm" onClick={() => setAddresses((rows) => [...rows, newAddressRow()])} data-testid="add-address">
                      Add address
                    </Button>
                  </div>
                  <AddressRows rows={addresses} onChange={setAddresses} errors={errors} />
                </div>

                <div className="flex items-center gap-3">
                  <Button type="submit" disabled={processing} data-testid="submit-new-contact">
                    {processing ? 'Saving…' : 'Create contact'}
                  </Button>
                  <Button variant="ghost" render={<a href="/inertia/contacts" />}>Cancel</Button>
                </div>
              </>
            )}
          </Form>
        </CardContent>
      </Card>
    </AppShell>
  )
}
