import { useState } from 'react'
import { Form } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { AddressRows, newAddressRow, type AddressRow } from '@/components/address-rows'
import { FieldError } from '@/components/field-error'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'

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
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" name="name" placeholder="Full name" aria-invalid={!!errors.name} data-testid="field-name" />
                    <FieldError message={errors.name} testId="error-name" />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" aria-invalid={!!errors.email} data-testid="field-email" />
                    <FieldError message={errors.email} testId="error-email" />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" name="phone" type="tel" />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Kind</Label>
                    <Select name="kind" value={kind} onValueChange={setKind}>
                      <SelectTrigger className="w-full" data-testid="field-kind">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {kinds.map((k) => (
                          <SelectItem key={k} value={k}>{k}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={errors.kind} />
                  </div>

                  {kind === 'company' && (
                    <div className="space-y-1.5 sm:col-span-2" data-testid="company-field">
                      <Label htmlFor="company">Company (dependent field)</Label>
                      <Input id="company" name="company" aria-invalid={!!errors.company} data-testid="field-company" />
                      <FieldError message={errors.company} testId="error-company" />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="avatar">Avatar (up to 2 MB)</Label>
                    <Input id="avatar" name="avatar" type="file" accept="image/*" data-testid="field-avatar" />
                    <FieldError message={errors.avatar} />
                    {progress && (
                      <div className="space-y-1" data-testid="upload-progress">
                        <Progress value={progress.percentage} />
                        <p className="text-xs text-muted-foreground">Uploading {progress.percentage}%</p>
                      </div>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
                    <Checkbox name="vip" value="true" /> VIP contact
                  </label>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea id="notes" name="notes" rows={3} />
                    <FieldError message={errors.notes} />
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">Addresses (nested array)</h3>
                    <Button type="button" variant="outline" size="sm" onClick={() => setAddresses((rows) => [...rows, newAddressRow()])} data-testid="add-address">
                      Add address
                    </Button>
                  </div>
                  <AddressRows rows={addresses} onChange={setAddresses} errors={errors} />
                </div>

                <div className="flex items-center gap-3">
                  <Button type="submit" disabled={processing} data-testid="submit-new-contact">
                    {processing ? 'Saving…' : 'Create contact'}
                  </Button>
                  <Button type="button" variant="ghost" asChild>
                    <a href="/inertia/contacts">Cancel</a>
                  </Button>
                </div>
              </>
            )}
          </Form>
        </CardContent>
      </Card>
    </AppShell>
  )
}
