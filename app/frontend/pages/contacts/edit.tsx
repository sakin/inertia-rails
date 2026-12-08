import { useState } from 'react'
import { Form, router, useForm } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { AddressRows, newAddressRow, type AddressRow } from '@/components/address-rows'
import { FieldError } from '@/components/field-error'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import type { Contact } from '@/types'

// Edit form built with useForm. The main form and the "Add address" form are separate forms.
// The second one uses an errorBag, so its errors are kept apart from the main form's errors.
export default function ContactEdit({ contact, kinds }: { contact: Contact; kinds: string[] }) {
  const [rows, setRows] = useState<AddressRow[]>(() =>
    contact.addresses.map((a) => ({ ...a, key: `saved-${a.id}` })),
  )

  const form = useForm({
    name: contact.name,
    email: contact.email,
    phone: contact.phone ?? '',
    kind: contact.kind,
    company: contact.company ?? '',
    vip: contact.vip,
    notes: contact.notes ?? '',
    avatar: null as File | null,
    addresses_attributes: rows,
  })

  // transform() runs right before sending. It strips the React-only "key" field from the address rows.
  const submitData = () =>
    form.transform((data) => ({
      ...data,
      addresses_attributes: data.addresses_attributes.map(({ key: _key, ...rest }) => rest),
    }))

  const setRowsAndData = (next: AddressRow[]) => {
    setRows(next)
    form.setData('addresses_attributes', next)
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    submitData()
    form.put(`/inertia/contacts/${contact.id}`, { preserveScroll: true })
  }

  const destroy = () => {
    if (!window.confirm(`Delete ${contact.name}?`)) return
    router.delete(`/inertia/contacts/${contact.id}`)
  }

  return (
    <AppShell>
      <PageHeader
        title={`Edit ${contact.name} (useForm)`}
        lead="useForm gives you dirty state, reset, transform, progress and errors in one object. Edit a field to see the dirty badge. Reset puts the saved values back."
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Contact details</CardTitle>
            {form.isDirty && <Badge variant="outline" data-testid="edit-dirty">Unsaved changes</Badge>}
            {form.recentlySuccessful && <Badge data-testid="edit-recent">Saved just now</Badge>}
          </div>
          <CardDescription>PUT /inertia/contacts/{contact.id} · preserveScroll on</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-5" data-testid="edit-form">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} aria-invalid={!!form.errors.name} data-testid="edit-name" />
                <FieldError message={form.errors.name} testId="edit-name-error" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} aria-invalid={!!form.errors.email} data-testid="edit-email" />
                <FieldError message={form.errors.email} testId="edit-email-error" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input id="edit-phone" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-kind">Kind</Label>
                <select id="edit-kind" value={form.data.kind} onChange={(e) => form.setData('kind', e.target.value as Contact['kind'])} className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              {form.data.kind === 'company' && (
                <div className="space-y-1.5 sm:col-span-2" data-testid="edit-company-field">
                  <Label htmlFor="edit-company">Company (dependent field)</Label>
                  <Input id="edit-company" value={form.data.company} onChange={(e) => form.setData('company', e.target.value)} aria-invalid={!!form.errors.company} />
                  <FieldError message={form.errors.company} testId="edit-company-error" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="edit-avatar">Replace avatar (uploads with progress)</Label>
                <Input id="edit-avatar" type="file" accept="image/*" onChange={(e) => form.setData('avatar', e.target.files?.[0] ?? null)} data-testid="edit-avatar" />
                <FieldError message={form.errors.avatar} />
                {form.progress && (
                  <div className="space-y-1" data-testid="edit-progress">
                    <Progress value={form.progress.percentage} />
                    <p className="text-xs text-muted-foreground">{form.progress.percentage}%</p>
                  </div>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={form.data.vip} onChange={(e) => form.setData('vip', e.target.checked)} className="size-4" /> VIP contact
              </label>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea id="edit-notes" rows={3} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Addresses (nested array, useForm)</h3>
                <Button type="button" variant="outline" size="sm" onClick={() => setRowsAndData([...rows, newAddressRow()])} data-testid="edit-add-address-row">
                  Add row
                </Button>
              </div>
              <AddressRows rows={rows} onChange={setRowsAndData} errors={form.errors} />
              
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={form.processing} data-testid="edit-save">{form.processing ? 'Saving…' : 'Save changes'}</Button>
              <Button type="button" variant="outline" onClick={() => { form.reset(); setRows(contact.addresses.map((a) => ({ ...a, key: `saved-${a.id}` }))) }} data-testid="edit-reset">
                Reset
              </Button>
              <Button type="button" variant="destructive" onClick={destroy} data-testid="edit-delete">Delete contact</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add an address (separate form, errorBag="address")</CardTitle>
          <CardDescription>Blank street or city shows an error here only. The main form above is not affected.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form action={`/inertia/contacts/${contact.id}/add_address`} method="post" errorBag="address" resetOnSuccess options={{ preserveScroll: true }} className="grid gap-4 sm:grid-cols-2" data-testid="address-bag-form">
            {({ errors, processing }) => (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="bag-label">Label</Label>
                  <select id="bag-label" name="label" defaultValue="home" className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bag-street">Street</Label>
                  <Input id="bag-street" name="street" data-testid="bag-street" aria-invalid={!!errors.street} />
                  <FieldError message={errors.street} testId="bag-street-error" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bag-city">City</Label>
                  <Input id="bag-city" name="city" data-testid="bag-city" aria-invalid={!!errors.city} />
                  <FieldError message={errors.city} testId="bag-city-error" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bag-postcode">Postcode</Label>
                  <Input id="bag-postcode" name="postcode" />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" variant="secondary" disabled={processing} data-testid="bag-submit">Add address</Button>
                </div>
              </>
            )}
          </Form>
        </CardContent>
      </Card>
    </AppShell>
  )
}
