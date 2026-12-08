import type { ReactNode } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { FlashData, SharedProps } from '@/types'

// Shared chrome for every Inertia page. Hotwire destinations use plain <a> tags, because
// Inertia must not swallow them: a plain link does a full browser navigation to the ERB page.
export function AppShell({ children }: { children: ReactNode }) {
  const page = usePage<SharedProps>()
  const flash = (page.flash ?? {}) as FlashData
  const user = page.props.current_user

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card">
        <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
          <a href="/" className="font-semibold">Inertia Forms Lab</a>
          <Badge variant="secondary" data-world="inertia">Inertia page (React)</Badge>
          <Link href="/inertia/contacts" className="underline-offset-4 hover:underline">Contacts (Inertia)</Link>
          <a href="/hotwire/contacts" className="underline-offset-4 hover:underline">Contacts (Hotwire)</a>
          <a href="/mixed" className="underline-offset-4 hover:underline">Mixed pages</a>
          <a href="/sign-in" className="underline-offset-4 hover:underline">Sign-in</a>
          <span className="ml-auto text-muted-foreground" data-testid="current-user">
            {user ? `Signed in: ${user.name}` : 'Signed out'}
          </span>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <div id="flash" className="space-y-2">
          {flash.notice && (
            <Alert data-testid="flash-notice" className="border-green-300 bg-green-50 text-green-900">
              <AlertDescription className="text-green-900">{flash.notice}</AlertDescription>
            </Alert>
          )}
          {flash.alert && (
            <Alert variant="destructive" data-testid="flash-alert">
              <AlertDescription>{flash.alert}</AlertDescription>
            </Alert>
          )}
        </div>
        {children}
      </main>
    </div>
  )
}

export function PageHeader({ title, lead, demo }: { title: string; lead?: string; demo?: boolean }) {
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Inertia page</Badge>
        {demo && <Badge variant="destructive" data-testid="demo-label">BROKEN DEMO</Badge>}
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {lead && <p className="max-w-3xl text-muted-foreground">{lead}</p>}
    </section>
  )
}
