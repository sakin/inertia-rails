import { Link, router } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Table, Td, Th } from '@/components/controls'
import type { Contact } from '@/types'

export default function ContactsIndex({ contacts }: { contacts: Contact[] }) {
  const destroy = (contact: Contact) => {
    if (!window.confirm(`Delete ${contact.name}?`)) return
    // router.delete is a plain Inertia request. The redirect back to this page carries the flash.
    router.delete(`/inertia/contacts/${contact.id}`, { preserveScroll: true })
  }

  return (
    <AppShell>
      <PageHeader
        title="Contacts (Inertia)"
        lead="The same resource as the Hotwire list. Deleting uses router.delete. The flash message comes from the redirect, as a shared prop."
      />
      <div className="flex justify-end">
        <Button render={<Link href="/inertia/contacts/new" data-testid="new-contact-link" />}>New contact (&lt;Form&gt;)</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{contacts.length} contacts</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <thead className="border-b">
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Kind</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className="border-b last:border-0 hover:bg-muted/50" data-testid="contact-row">
                  <Td>
                    <Link href={`/inertia/contacts/${contact.id}`} className="font-medium underline-offset-4 hover:underline">
                      {contact.name}
                    </Link>
                    {contact.vip && <Badge className="ml-2">VIP</Badge>}
                  </Td>
                  <Td className="text-muted-foreground">{contact.email}</Td>
                  <Td>{contact.kind}</Td>
                  <Td className="space-x-2 text-right">
                    <Button variant="outline" size="sm" render={<Link href={`/inertia/contacts/${contact.id}/edit`} />}>Edit</Button>
                    <Button variant="destructive" size="sm" onClick={() => destroy(contact)} data-testid={`delete-${contact.id}`}>
                      Delete
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  )
}
