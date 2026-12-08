import { router } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import type { Contact } from '@/types'

// The live experiment, Inertia side. `contacts` is a live prop: when the server broadcasts on the
// "contacts" stream, Inertia reloads this prop only. Nothing else on the page is refreshed.
export default function LiveList({ contacts }: { contacts: Contact[] }) {
  const addFromInertia = () => {
    router.post('/inertia/live-contacts', {}, { preserveScroll: true })
  }

  return (
    <div className="min-h-screen space-y-3 bg-background p-4 text-foreground">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-base font-semibold">Inertia list ({contacts.length})</h1>
        <Button size="sm" onClick={addFromInertia} data-testid="inertia-live-add">
          Add from the Inertia side
        </Button>
      </div>
      <ul className="divide-y rounded-lg border bg-card text-sm" data-testid="inertia-live-list">
        {contacts.map((contact) => (
          <li key={contact.id} className="flex items-center justify-between gap-3 px-3 py-2" data-testid="inertia-live-row">
            <span className="font-medium">{contact.name}</span>
            <span className="text-muted-foreground">{contact.email}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
