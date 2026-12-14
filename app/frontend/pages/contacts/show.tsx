import { Link } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/controls'
import type { Contact } from '@/types'

export default function ContactShow({ contact }: { contact: Contact }) {
  return (
    <AppShell>
      <PageHeader title={contact.name} />
      {contact.avatar_url && (
        <img src={contact.avatar_url} alt={`Avatar of ${contact.name}`} data-testid="avatar-image" className="size-20 rounded-full object-cover" />
      )}
      <Card>
        <CardHeader>
          <CardTitle>{contact.kind === 'company' ? contact.company : 'Person'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{contact.email} · {contact.phone || 'no phone'}</p>
          {contact.notes && <p>{contact.notes}</p>}
          <ul className="list-disc pl-5">
            {contact.addresses.map((a, i) => (
              <li key={i}>{a.label} · {a.street}, {a.city} {a.postcode}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-3">
        <Button render={<Link href={`/inertia/contacts/${contact.id}/edit`} />}>Edit (useForm)</Button>
        <Button variant="outline" render={<Link href="/inertia/contacts" />}>Back to list</Button>
        <a href={`/hotwire/contacts/${contact.id}`} className="text-sm underline">Same contact, Hotwire version</a>
      </div>
    </AppShell>
  )
}
