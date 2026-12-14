# inertia-forms-lab

A playground for Inertia Rails forms (React + UI SDK), and for how Inertia pages and Hotwire (Turbo + Stimulus) pages behave side by side. Open the landing page to find every experiment, with what to click and what to expect.

- Findings: [FINDINGS.md](FINDINGS.md)
- App URL: http://localhost:3100 (bound to 127.0.0.1)

## Stack

- Ruby 4.0.10 and Node 24.22.2, pinned in `.mise.toml` (use `mise install`)
- Rails 8.1.4.1, SQLite, inertia_rails 3.24.0, vite_rails 3.11.1
- React 19, TypeScript, Inertia `@inertiajs/react` 3.11.0
- Tailwind CSS 4, and UI SDK (`@ui-sdk/react` and `@ui-sdk/core` 0.1.0-beta.25, pinned) for form behavior. UI SDK parts have no styles, so all looks are Tailwind classes (see "UI SDK and plain HTML" below)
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

`BROWSER_PATH` is only needed when Chrome or Chromium is not on PATH. The system tests cover the Inertia and Hotwire forms, the spreadsheet (selection, editing, Escape, Tab/Enter movement, persistence), the crossing demos, the live updates (one change, two lists), and the throttled avatar upload progress. Broken demos are asserted as they behave today, and each has a test for its fix.

Demo switch: the BROKEN links on the /mixed pages add `?turbo_demo=broken`. That leaves out the `turbo-visit-control` meta tag in `app/views/layouts/inertia.html.erb` for that one page, so Turbo renders the Inertia page as it did before the fix.

## Layout of the code

- `app/controllers/inertia_*` — Inertia (React) pages. `InertiaController` sets the Inertia layout and shared props.
- `app/controllers/hotwire_contacts_controller.rb`, `sessions_controller.rb`, `lab_controller.rb`, `mixed_controller.rb` — Hotwire (ERB) pages and the boundary demos.
- `app/controllers/concerns/contact_serialization.rb` — props for React and Inertia-style error keys.
- `app/frontend/components/controls.tsx` — Tailwind-styled wrappers over UI SDK parts, plus the plain-HTML pieces.
- `app/frontend/components/sheet/` — the spreadsheet primitive (`definePrimitive`) and its React parts.
- `app/models/sheet.rb`, `app/controllers/inertia_spreadsheet_controller.rb` — the spreadsheet's data and PATCH endpoint.
- `app/frontend/pages/` — React pages (Inertia resolves `contacts/index` to `pages/contacts/index.tsx`).
- `app/frontend/javascript/controllers/` — Stimulus controllers.
- `app/frontend/entrypoints/legacy*.css` — the CSS collision demo.
- `app/models/contact.rb` (`broadcast_live_updates`) and `app/controllers/inertia_live_controller.rb` — the live updates demo.

## UI SDK and plain HTML

shadcn/ui and Radix were removed. Nothing in `app/frontend` imports them.

| Need | What is used |
| --- | --- |
| Button, link-as-button | UI SDK `Button` (`render={<Link />}` for links) |
| Text input, textarea, label, field, invalid state | UI SDK `Field`, `FieldLabel`, `Input`, `Textarea` |
| Select (kind, address label) | UI SDK `Select` (a popup list, not a native `<select>`) |
| Checkbox (VIP) | UI SDK `Checkbox` |
| Upload progress bar | UI SDK `Progress` |
| Delete confirmation on the edit page | UI SDK `AlertDialog` |
| Spreadsheet grid, range, inline edit | UI SDK core `createGridFocus`, `createCellRange`, `createInlineEdit` |
| Spreadsheet select cell (dropdown list) | UI SDK `Select`, opened by a controller and anchored to the cell |
| Card, Badge, Alert (flash), Table, page header, error text | Plain HTML + Tailwind (no UI SDK equivalent) |
| File input | UI SDK `Input type="file"` (a native control underneath) |
| Delete confirmation on the contacts index | the browser's `window.confirm`, kept so the existing test still works |
| Hotwire ERB pages | Plain HTML with `.btn-*` and `.field` classes in `application.css` (React parts cannot render there) |

The neutral color tokens in `application.css` (`--primary`, `--border` and so on) are kept as Tailwind theme colors, because the Hotwire pages use them. `@ui-sdk/core/layer.css` is imported first. `web.css` (UI SDK's default look) is not used.

## Spreadsheet

`/inertia/spreadsheet` (linked from the landing page and the top navigation).

- Click a cell, then use the arrow keys, Home and End. Shift+arrows or a mouse drag select a range. A column letter or row number selects the whole column or row. Ctrl+C is meant to copy the range as tab-separated text. This was tested only by dispatching a `copy` event in the browser; a real Ctrl+C and a paste into another app were not tried.
- Enter or F2 edits a cell. Typing a character starts over with it. Escape puts the old value back. Enter saves and moves down, Tab saves and moves right.
- Q1 to Q4 take only numbers. Bad text shows an error in the cell, and the editor stays open.
- Status and Priority are **select columns**, like an Excel data validation list. The active select cell shows a small ▼ arrow. Alt+Down, Enter, F2 or a click on the arrow opens the list under the cell. Arrow keys move the highlight, Enter or a click picks, Escape closes without a change, and focus goes back to the cell. Typing starts the text editor: an option in any case sets that option, and anything else shows an error in the cell and keeps the old value. Each column has its own list. Clearing a cell: Delete and Backspace are not built for any cell, but editing a select cell down to empty text and pressing Enter saves it blank.
- Column types and select options are defined once, in `Sheet::COLUMNS` (`app/models/sheet.rb`). The page gets them as props, and the server checks every saved value against the same list.
- The bar under the grid shows the selection, how many numbers it holds, and their sum and average.
- Each saved edit is one `PATCH /inertia/spreadsheet` through Inertia. The data is one JSON column (`sheets.cells`). The sheet is created on first visit (and by `db:seed`), and a reload keeps the edits. To start over: `bin/rails runner 'Sheet.destroy_all'`.
- Tests: `test/system/spreadsheet_test.rb` (browser), `test/models/sheet_test.rb`, `test/integration/inertia_spreadsheet_test.rb`.

What it is like to use UI SDK is in [FINDINGS.md](FINDINGS.md).
