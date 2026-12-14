import { useForm, useRemember } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SelectField, TextAreaField, TextField } from '@/components/controls'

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
              <TextField
                label={`Name ${form.validating && form.touched('name') ? '(checking…)' : ''}`}
                id="live-name"
                value={form.data.name}
                onValueChange={(v) => form.setData('name', v)}
                onBlur={() => form.validate('name')}
                error={form.errors.name}
                errorTestId="live-name-error"
                data-testid="live-name"
              />
              <TextField
                label="Email"
                id="live-email"
                type="email"
                value={form.data.email}
                onValueChange={(v) => form.setData('email', v)}
                onBlur={() => form.validate('email')}
                error={form.errors.email}
                errorTestId="live-email-error"
                data-testid="live-email"
              />
              <TextField label="Phone" id="live-phone" value={form.data.phone} onValueChange={(v) => form.setData('phone', v)} />
              <SelectField
                label="Kind"
                id="live-kind"
                items={['person', 'company']}
                value={form.data.kind}
                onValueChange={(v) => {
                  form.setData('kind', v)
                  form.validate('kind')
                }}
                error={form.errors.kind}
              />
            </div>

            <TextAreaField label="Notes" id="live-notes" value={form.data.notes} onValueChange={(v) => form.setData('notes', v)} rows={3} />

            <div className="rounded-lg border p-4">
              <TextAreaField
                label="Draft note (useRemember: restored on Back and Forward)"
                id="draft"
                value={draftNote}
                onValueChange={(v) => setDraftNote(v)}
                rows={2}
                data-testid="draft-note"
              />
            </div>

            <div className="flex items-center gap-3">
              <Button type="submit" disabled={form.processing} data-testid="live-submit">Create contact</Button>
              <Button variant="ghost" onClick={() => form.reset()} data-testid="live-reset">Reset</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  )
}
