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

Start it as a user service, so it keeps running after the terminal closes:

```sh
systemd-run --user --unit=inertia-forms-lab --working-directory="$PWD" \
  --setenv=PATH="$PATH" --setenv=HOME="$HOME" \
  bash -lc 'exec bin/rails server -b 127.0.0.1 -p 3100'
```

Run that command from the project root. `$PATH` is taken from the shell you run it in, so mise shims must be on PATH first (`eval "$(mise activate bash)"`).

- Check: `systemctl --user status inertia-forms-lab` and `curl -sI http://127.0.0.1:3100/ | head -1`
- Logs: `journalctl --user -u inertia-forms-lab -f`, or `log/development.log`
- Stop: `systemctl --user stop inertia-forms-lab`
- Restart: `systemctl --user restart inertia-forms-lab`

Development mode builds the Vite bundles on demand (`autoBuild`), so the first page load after a change can be slow.

To run it in the foreground instead: `bin/rails server -b 127.0.0.1 -p 3100` (Ctrl-C to stop). The server keeps a PID file at `tmp/pids/server.pid`, so if it was started with `-d`, stop it with `kill "$(cat tmp/pids/server.pid)"`.

To reset the demo data: `bin/rails db:reset` (stop the server first).

## Tests

```sh
bin/rails test                         # models and integration tests
BROWSER_PATH=/usr/bin/chromium bin/rails test test/system   # headless browser tests (Cuprite)
```

`BROWSER_PATH` is only needed when Chrome or Chromium is not on PATH. The system tests cover the Inertia and Hotwire forms, plus the crossing demos. Broken demos are asserted as they behave today, and each has a test for its fix.

## Layout of the code

- `app/controllers/inertia_*` — Inertia (React) pages. `InertiaController` sets the Inertia layout and shared props.
- `app/controllers/hotwire_contacts_controller.rb`, `sessions_controller.rb`, `lab_controller.rb`, `mixed_controller.rb` — Hotwire (ERB) pages and the boundary demos.
- `app/controllers/concerns/contact_serialization.rb` — props for React and Inertia-style error keys.
- `app/frontend/pages/` — React pages (Inertia resolves `contacts/index` to `pages/contacts/index.tsx`).
- `app/frontend/javascript/controllers/` — Stimulus controllers.
- `app/frontend/entrypoints/legacy*.css` — the CSS collision demo.
