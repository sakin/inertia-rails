import { router, usePage } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { SharedProps } from '@/types'

export default function SessionShow({ users }: { users: { id: number; name: string; email: string }[] }) {
  const { props } = usePage<SharedProps>()
  const user = props.current_user

  return (
    <AppShell>
      <PageHeader
        title="Session (Inertia)"
        lead="current_user is a shared prop, set by the same session the Hotwire pages read. Sign in or out on the Hotwire Sign-in page, then come back here. Signing out here uses router.delete with the Inertia XSRF cookie."
      />
      <Card>
        <CardHeader>
          <CardTitle data-testid="inertia-session-state">{user ? `Signed in as ${user.name}` : 'Signed out'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Seeded users: {users.map((u) => u.name).join(', ')}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <a href="/sign-in">Go to Hotwire sign-in</a>
            </Button>
            <Button
              variant="destructive"
              data-testid="inertia-sign-out"
              onClick={() => router.delete('/sign-out', { preserveState: false })}
            >
              Sign out from React
            </Button>
          </div>
        </CardContent>
      </Card>
    </AppShell>
  )
}
