import { Link, router } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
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
        <Button asChild>
          <Link href="/inertia/contacts/new" data-testid="new-contact-link">New contact (&lt;Form&gt;)</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{contacts.length} contacts</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => (
                <TableRow key={contact.id} data-testid="contact-row">
                  <TableCell>
                    <Link href={`/inertia/contacts/${contact.id}`} className="font-medium underline-offset-4 hover:underline">
                      {contact.name}
                    </Link>
                    {contact.vip && <Badge className="ml-2">VIP</Badge>}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{contact.email}</TableCell>
                  <TableCell>{contact.kind}</TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/inertia/contacts/${contact.id}/edit`}>Edit</Link>
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => destroy(contact)} data-testid={`delete-${contact.id}`}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  )
}
