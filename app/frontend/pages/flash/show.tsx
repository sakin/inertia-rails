import { Form, Link } from '@inertiajs/react'
import { AppShell, PageHeader } from '@/components/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function FlashShow() {
  return (
    <AppShell>
      <PageHeader
        title="Crossing from Inertia to Hotwire"
        lead="Flash messages are shared props here, so they show on the page they belong to. Moving INTO a Hotwire page is different: Inertia expects JSON or an Inertia location, not a plain HTML page."
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Form POST that redirects to a Hotwire page</CardTitle>
            <Badge variant="destructive" data-testid="broken-form-label">BROKEN DEMO</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>The server redirects to /mixed (Hotwire). Inertia gets an HTML 200 back and shows it in a dialog. Nothing navigates.</p>
          <Form action="/inertia/flash" method="post">
            {({ processing }) => (
              <Button type="submit" variant="destructive" disabled={processing} data-testid="inertia-flash-broken">
                Send flash, redirect to Hotwire (broken)
              </Button>
            )}
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Same form, fixed with inertia_location</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>The server answers 409 with X-Inertia-Location, so Inertia does a full browser visit to /mixed. The flash shows there.</p>
          <Form action="/inertia/flash/fixed" method="post">
            {({ processing }) => (
              <Button type="submit" disabled={processing} data-testid="inertia-flash-fixed">
                Send flash, go to Hotwire (fixed)
              </Button>
            )}
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Inertia Link to a Hotwire page</CardTitle>
            <Badge variant="destructive" data-testid="broken-link-label">BROKEN DEMO</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/hotwire/contacts" data-testid="inertia-link-to-hotwire-broken">Link to Hotwire list (broken)</Link>
          </Button>
          <Button asChild variant="outline">
            <a href="/hotwire/contacts" data-testid="inertia-link-to-hotwire-fixed">Plain &lt;a&gt; to Hotwire list (fix)</a>
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  )
}
