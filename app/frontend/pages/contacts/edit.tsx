import { useState } from 'react'
import { Form, router, useForm } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { ADDRESS_LABELS, AddressRows, newAddressRow, type AddressRow } from '@/components/address-rows'
import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
} from '@ui-sdk/react/alert-dialog'
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  CheckboxField, ProgressBar, SelectField, TextAreaField, TextField,
} from '@/components/controls'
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

  // The delete confirmation is a UI SDK AlertDialog (see the JSX), so the click handler only sends the request.
  const destroy = () => router.delete(`/inertia/contacts/${contact.id}`)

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
              <TextField label="Name" id="edit-name" value={form.data.name} onValueChange={(v) => form.setData('name', v)} error={form.errors.name} errorTestId="edit-name-error" data-testid="edit-name" />
              <TextField label="Email" id="edit-email" value={form.data.email} onValueChange={(v) => form.setData('email', v)} error={form.errors.email} errorTestId="edit-email-error" data-testid="edit-email" />
              <TextField label="Phone" id="edit-phone" value={form.data.phone} onValueChange={(v) => form.setData('phone', v)} />
              <SelectField label="Kind" id="edit-kind" items={kinds} value={form.data.kind} onValueChange={(v) => form.setData('kind', v as Contact['kind'])} testId="edit-kind" />
              {form.data.kind === 'company' && (
                <div className="sm:col-span-2" data-testid="edit-company-field">
                  <TextField label="Company (dependent field)" id="edit-company" value={form.data.company} onValueChange={(v) => form.setData('company', v)} error={form.errors.company} errorTestId="edit-company-error" />
                </div>
              )}
              <div className="space-y-1.5">
                <TextField label="Replace avatar (uploads with progress)" id="edit-avatar" type="file" accept="image/*" onChange={(e) => form.setData('avatar', e.target.files?.[0] ?? null)} error={form.errors.avatar} className="h-auto py-1.5" data-testid="edit-avatar" />
                {form.progress && (
                  <div className="space-y-1" data-testid="edit-progress">
                    <ProgressBar value={form.progress.percentage ?? 0} label="Avatar upload progress" />
                    <p className="text-xs text-muted-foreground">{form.progress.percentage}%</p>
                  </div>
                )}
              </div>
              <CheckboxField label="VIP contact" checked={form.data.vip} onCheckedChange={(checked) => form.setData('vip', checked === true)} />
              <div className="sm:col-span-2">
                <TextAreaField label="Notes" id="edit-notes" rows={3} value={form.data.notes} onValueChange={(v) => form.setData('notes', v)} />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Addresses (nested array, useForm)</h3>
                <Button variant="outline" size="sm" onClick={() => setRowsAndData([...rows, newAddressRow()])} data-testid="edit-add-address-row">
                  Add row
                </Button>
              </div>
              <AddressRows rows={rows} onChange={setRowsAndData} errors={form.errors} />
              
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={form.processing} data-testid="edit-save">{form.processing ? 'Saving…' : 'Save changes'}</Button>
              <Button variant="outline" onClick={() => { form.reset(); setRows(contact.addresses.map((a) => ({ ...a, key: `saved-${a.id}` }))) }} data-testid="edit-reset">
                Reset
              </Button>
              <AlertDialog>
                <AlertDialogTrigger render={<Button variant="destructive" data-testid="edit-delete" />}>Delete contact</AlertDialogTrigger>
                <AlertDialogBackdrop className="fixed inset-0 z-40 bg-black/40" />
                <AlertDialogContent className="fixed top-1/2 left-1/2 z-50 w-[min(26rem,90vw)] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg" data-testid="delete-dialog">
                  <AlertDialogTitle className="text-lg font-semibold">Delete {contact.name}?</AlertDialogTitle>
                  <AlertDialogDescription className="text-sm text-muted-foreground">
                    The contact and its addresses are removed. This cannot be undone.
                  </AlertDialogDescription>
                  <div className="flex justify-end gap-2">
                    <AlertDialogClose render={<Button variant="outline" data-testid="delete-cancel" />}>Cancel</AlertDialogClose>
                    <AlertDialogClose value="confirm" action={destroy} render={<Button variant="destructive" data-testid="delete-confirm" />}>Delete</AlertDialogClose>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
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
                <SelectField label="Label" name="label" items={ADDRESS_LABELS} defaultValue="home" />
                <TextField label="Street" id="bag-street" name="street" error={errors.street} errorTestId="bag-street-error" data-testid="bag-street" />
                <TextField label="City" id="bag-city" name="city" error={errors.city} errorTestId="bag-city-error" data-testid="bag-city" />
                <TextField label="Postcode" id="bag-postcode" name="postcode" />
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
