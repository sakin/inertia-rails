import { useForm, useRemember } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { FieldError } from '@/components/field-error'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// useForm + Precognition: each field is validated on blur through a validate-only request.
// The server runs the same validations and returns 204 (ok) or 422 (errors). Nothing is saved.
export default function ContactLive() {
  const form = useForm({
    name: '',
    email: '',
    phone: '',
    kind: 'person',
    notes: '',
  }).withPrecognition('post', '/inertia/contacts')

  // useRemember keeps this draft note in history state, so it survives Back and Forward.
  const [draftNote, setDraftNote] = useRemember('', 'live-draft-note')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    form.post('/inertia/contacts', {
      preserveScroll: true,
      onSuccess: () => form.reset(),
    })
  }

  return (
    <AppShell>
      <PageHeader
        title="Live validation (useForm + Precognition)"
        lead="Tab out of a field to validate just that field. Try margaret@example.test (taken) or a one-letter name. Only the validated field's error is shown."
      />
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>New contact</CardTitle>
            {form.isDirty && <Badge variant="outline" data-testid="live-dirty">Unsaved changes</Badge>}
            {form.processing && <Badge variant="secondary">Saving…</Badge>}
            {form.wasSuccessful && <Badge data-testid="live-success">Saved</Badge>}
          </div>
          <CardDescription>Validation requests go to POST /inertia/contacts with a Precognition header.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5" data-testid="live-form">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="live-name">Name {form.validating && form.touched('name') ? '(checking…)' : ''}</Label>
                <Input
                  id="live-name"
                  value={form.data.name}
                  onChange={(e) => form.setData('name', e.target.value)}
                  onBlur={() => form.validate('name')}
                  aria-invalid={form.invalid('name')}
                  data-testid="live-name"
                />
                <FieldError message={form.errors.name} testId="live-name-error" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="live-email">Email</Label>
                <Input
                  id="live-email"
                  type="email"
                  value={form.data.email}
                  onChange={(e) => form.setData('email', e.target.value)}
                  onBlur={() => form.validate('email')}
                  aria-invalid={form.invalid('email')}
                  data-testid="live-email"
                />
                <FieldError message={form.errors.email} testId="live-email-error" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="live-phone">Phone</Label>
                <Input id="live-phone" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="live-kind">Kind</Label>
                <select
                  id="live-kind"
                  value={form.data.kind}
                  onChange={(e) => form.setData('kind', e.target.value)}
                  onBlur={() => form.validate('kind')}
                  className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                >
                  <option value="person">person</option>
                  <option value="company">company</option>
                </select>
                <FieldError message={form.errors.kind} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="live-notes">Notes</Label>
              <Textarea id="live-notes" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} rows={3} />
            </div>

            <div className="space-y-1.5 rounded-lg border p-4">
              <Label htmlFor="draft">Draft note (useRemember: restored on Back and Forward)</Label>
              <Textarea id="draft" value={draftNote} onChange={(e) => setDraftNote(e.target.value)} rows={2} data-testid="draft-note" />
            </div>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={form.processing} data-testid="live-submit">Create contact</Button>
              <Button type="button" variant="ghost" onClick={() => form.reset()} data-testid="live-reset">Reset</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  )
}
