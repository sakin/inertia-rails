# inertia-forms-lab

A playground for Inertia Rails forms (React + shadcn/ui), and for how Inertia pages and Hotwire (Turbo + Stimulus) pages behave side by side. Open the landing page to find every experiment, with what to click and what to expect.

- Findings: [FINDINGS.md](FINDINGS.md)
- App URL: http://localhost:3100 (bound to 127.0.0.1)

## Stack

- Ruby 4.0.10 and Node 24.22.2, pinned in `.mise.toml` (use `mise install`)
- Rails 8.1.4.1, SQLite, inertia_rails 3.24.0, vite_rails 3.11.1
- React 19, TypeScript, Inertia `@inertiajs/react` 3.11.0
- Tailwind CSS 4, shadcn/ui components in `app/frontend/components/ui`
- Hotwire: turbo-rails (gem for the stream format; JS from npm), Stimulus

Two entrypoints keep the worlds apart:

- `app/frontend/entrypoints/hotwire.ts` loads Turbo and Stimulus. Used by `app/views/layouts/application.html.erb`.
- `app/frontend/entrypoints/inertia.tsx` loads Inertia. Used by `app/views/layouts/inertia.html.erb` through `InertiaController`.

## Setup

```sh
mise install                 # Ruby and Node versions from .mise.toml
bundle install
npm install
bin/rails db:setup           # creates the SQLite databases, migrates, and seeds demo data
```

## Start and stop

Start it as a transient user service, so it keeps running after the terminal closes:

```sh
systemd-run --user --unit=inertia-forms-lab --working-directory="$PWD" \
  --setenv=PATH="$PATH" --setenv=HOME="$HOME" \
  bash -lc 'exec bin/rails server -b 127.0.0.1 -p 3100'
```

Run that command from the project root. `$PATH` is taken from the shell you run it in, so mise shims must be on PATH first (`eval "$(mise activate bash)"`).

The unit is transient: systemd keeps it in memory only, and it has no unit file. That has two consequences:

- `systemctl --user restart inertia-forms-lab` works while the unit is running. It answers 200 again after a few seconds.
- After `systemctl --user stop`, or after a reboot, the unit is gone. `systemctl --user restart` then fails with `Unit inertia-forms-lab.service not found.` (exit 5). Start it again with the `systemd-run` command above. To start only when it is not already running, use:

```sh
systemctl --user is-active --quiet inertia-forms-lab || systemd-run --user --unit=inertia-forms-lab \
  --working-directory="$PWD" --setenv=PATH="$PATH" --setenv=HOME="$HOME" \
  bash -lc 'exec bin/rails server -b 127.0.0.1 -p 3100'
```

- Check: `systemctl --user status inertia-forms-lab` and `curl -sI http://127.0.0.1:3100/ | head -1`
- Logs: `journalctl --user -u inertia-forms-lab -f`, or `log/development.log`
- Stop: `systemctl --user stop inertia-forms-lab`
- Restart while running: `systemctl --user restart inertia-forms-lab`
- Start again after a stop or reboot: the `systemd-run` command above. If systemd still lists the unit as `failed (Result: timeout)`, a stop was killed before it finished. Clear it first with `systemctl --user reset-failed inertia-forms-lab`, or `systemd-run` refuses with "already loaded".

Development mode builds the Vite bundles on demand (`autoBuild`), so the first page load after a change can be slow.

To run it in the foreground instead: `bin/rails server -b 127.0.0.1 -p 3100` (Ctrl-C to stop). The server keeps a PID file at `tmp/pids/server.pid`, so if it was started with `-d`, stop it with `kill "$(cat tmp/pids/server.pid)"`.

To reset the demo data: `bin/rails db:reset` (stop the server first).

## Tests

```sh
bin/rails test                         # models and integration tests
BROWSER_PATH=/usr/bin/chromium bin/rails test test/system   # headless browser tests (Cuprite)
```

`BROWSER_PATH` is only needed when Chrome or Chromium is not on PATH. The system tests cover the Inertia and Hotwire forms, the crossing demos, the live updates (one change, two lists), and the throttled avatar upload progress. Broken demos are asserted as they behave today, and each has a test for its fix.

Demo switch: the BROKEN links on the /mixed pages add `?turbo_demo=broken`. That leaves out the `turbo-visit-control` meta tag in `app/views/layouts/inertia.html.erb` for that one page, so Turbo renders the Inertia page as it did before the fix.

## Layout of the code

- `app/controllers/inertia_*` — Inertia (React) pages. `InertiaController` sets the Inertia layout and shared props.
- `app/controllers/hotwire_contacts_controller.rb`, `sessions_controller.rb`, `lab_controller.rb`, `mixed_controller.rb` — Hotwire (ERB) pages and the boundary demos.
- `app/controllers/concerns/contact_serialization.rb` — props for React and Inertia-style error keys.
- `app/frontend/pages/` — React pages (Inertia resolves `contacts/index` to `pages/contacts/index.tsx`).
- `app/frontend/javascript/controllers/` — Stimulus controllers.
- `app/frontend/entrypoints/legacy*.css` — the CSS collision demo.
- `app/models/contact.rb` (`broadcast_live_updates`) and `app/controllers/inertia_live_controller.rb` — the live updates demo.
