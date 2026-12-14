# Findings: Inertia Rails forms, and Hotwire + Inertia together

Versions tested: inertia_rails 3.24.0, @inertiajs/react 3.11.0 (core 3.11.0, @inertiajs/vite 3.11.0), @rails/actioncable 8.1.401, Rails 8.1.4.1, Ruby 4.0.10, React 19.3, Vite 8.4, Tailwind 4.3.5, @ui-sdk/core and @ui-sdk/react 0.1.0-beta.25, @hotwired/turbo-rails 8.0.23, Stimulus 3.2.2, Chromium 158 (headless).

How to read this: **Observed** means we ran it in headless Chromium, in a system/integration test, or in the server log. **Read** means it comes from the docs or source only, and we did not run it.

## Forms (Inertia)

- **Observed:** `<Form>` and `useForm` both work for create, edit and delete. Validation errors come back through a redirect with `inertia: { errors: ... }`, so there is no 422 for normal form posts. The browser showed the errors after the redirect, and the form state (values) survived it.
- **Observed:** Precognition works through `precognition!`. A validate-only request sends `Precognition: true` and `Precognition-Validate-Only: <field>`. Valid fields get 204, invalid fields get 422 with errors for that field only, and nothing is saved. Chromium logs every 422 as a console error. That is the protocol, not an app bug.
- **Observed:** Error bags need the server's cooperation. `errorBag="address"` on the client only reads `props.errors.address`. So the Rails side has to read the `X-Inertia-Error-Bag` header and nest its errors under that name. Once it does, the main form's errors and the bag's errors stay separate. (Read: the Inertia docs call error bags "Laravel-specific" and suggest a separate `useForm` per form. Both work.)
- **Observed:** Rails' nested-attribute errors come back as `addresses.street`, with no row index. React needs `addresses_attributes.0.street`, the same name as the input, so the controller rebuilds the keys from each child record.
- **Observed:** Flash `notice` and `alert` are shared automatically as `flash`. They survive one redirect and then disappear on reload.
- **Observed:** Dependent fields, nested add/remove rows, `transform` (to strip React-only keys), `reset`, `isDirty`, `recentlySuccessful`, `preserveScroll` and `useRemember` all behaved as expected.
- **Observed:** The avatar progress bar moves during an upload. On a connection throttled to 300 KB/s (Chrome DevTools `Network.emulateNetworkConditions`), a 1.5 MB file went from 2% to 100% in about 5.4 s, through 51 distinct values, and the form then redirected to the new contact's page. The `UploadProgressTest` system test asserts the same thing, with at least 10 distinct values and a final 100%. Only the throttled case was measured. We did not measure a real network.
- **Observed:** The Hotwire form (`form_with`) is simpler to write for nested rows and for dependent fields (Stimulus) and uses the same server validations. Its failures come back as 422 HTML, which Turbo renders. It has no upload progress event.

## Hotwire and Inertia together

- **Observed, works (after the fix):** A default Turbo link into an Inertia page does a full page load. The window marker set on the Hotwire page is gone, and React mounts from a fresh document. The same is true for a default Turbo form that redirects to an Inertia page.
- **Fix: one `turbo-visit-control` meta tag in the Inertia layout.** `app/views/layouts/inertia.html.erb` sends `<meta name="turbo-visit-control" content="reload">`. Turbo reads that tag from the page it fetched, not the page it leaves. So any Turbo visit to an Inertia page reloads instead of rendering it: links, form redirects, and `Turbo.visit`. (Read: `isVisitable` in Turbo's source. Observed: the effects above, and the back/forward results below.)
- **Observed, side effect: the one-shot flash is lost on the default Turbo form redirect.** With the meta tag, Turbo fetches the redirect target once to check it. That GET uses up the flash. Then Turbo reloads the page, and the reload has no flash. The server log for one submit shows `POST /mixed/flash`, then `GET /inertia/flash` (the fetch), then `GET /inertia/flash` (the document load). The `data-turbo=false` form does one request and keeps the flash. **This is not fixed.** The options are a plain form, or the target keeping the flash for one more request. We did not build the second option.
- **Observed, broken (labelled demo, `?turbo_demo=broken`):** The BROKEN links and form leave out the meta tag for that one page. Turbo then renders the Inertia page, and React mounts. The Back button then goes wrong. The cause, observed: when Inertia mounts, it replaces the entry's `history.state` with its own object (`page`, `scrollRegions`, `documentScrollPosition`). That object has no `turbo` key. When Back returns to that entry, Turbo does not treat the entry as its own. It restores the Hotwire snapshot for the new URL, so the Hotwire body appears under the Inertia URL, and `#app` is missing. This was seen with a Hotwire link to `/hotwire/contacts` after a Turbo-rendered Inertia page, and with a Turbo form to `/inertia/flash` followed by a Hotwire link. Earlier FINDINGS said the form case works. Only the first Back after the form works: it returns to the Hotwire page before the form. A Back that returns to the Inertia entry breaks.
- **Observed, works:** The `data-turbo=false` link into an Inertia page also keeps Back working, because the Inertia page is never restored from a Turbo snapshot.
- **Observed, broken (demo on /inertia/flash):** An Inertia form or Inertia `<Link>` to a Hotwire page does not navigate. Inertia gets a 200 HTML page back, which it is not expecting, so it opens that page in a modal `<dialog>` iframe. That iframe's Vite module scripts then fail with CORS errors. The fix is `inertia_location` (409 plus `X-Inertia-Location`, so Inertia makes a full visit), or a plain `<a>` for links. This also affected Inertia sign-out, which is fixed the same way.
- **Observed, expected behaviour (not a bug): CSRF with a stale hidden field.**
  - A Turbo form with a stale hidden token is accepted (302). Turbo sends the `csrf-token` meta value as an `X-CSRF-Token` header, and the header matched the meta value on the request. Rails accepts a request when any token source is valid, so the stale field is ignored.
  - A plain form (Turbo off) with the same stale token gets 422 `InvalidAuthenticityToken`. It sends no `X-CSRF-Token` header, so the hidden field is the only token.
  - A plain form with the fresh token works.
  - Realistic case, observed: on `/mixed/csrf`, the page's token was `LnNF…` before sign-in. After sign-in (`reset_session` rotates it) and one Back, the page's meta token was `pTf5…`, which is not the old one. Submitting the Turbo form then sent that token and got 302. The likely cause is Turbo's restoration visit, which fetches the page again after it renders the cached snapshot. We did not inspect those requests to confirm it. (Read: in Turbo's frame form path, the snapshot cache is cleared after a non-GET submission. We did not check the Drive path.)
  - `config/environments/test.rb` turns CSRF off, so the system tests turn it back on for these cases.
- **Observed: XSRF-TOKEN cookie.** inertia_rails sets `XSRF-TOKEN` on HTML responses, not only on Inertia responses. In Chromium, the cookie was present after loading `/mixed/csrf` and `/sign-in` (Hotwire) and `/inertia/contacts` (Inertia). With curl and `Accept: text/html`, the response has `Set-Cookie: XSRF-TOKEN=…`. With curl's default `Accept: */*` it does not. (Read: the `after_action` in `inertia_rails/controller.rb` checks `request.format.html?`.)
- **Observed, broken (demo on /mixed/frames):** A Turbo Frame that loads an Inertia page shows "Content missing", because the Inertia page has no matching frame. The broken link uses `?turbo_demo=broken`. With the meta tag in place, the frame would do a full page visit instead. The fix is a Hotwire fragment that renders the frame with the same id.
- **Observed, broken (demo on /mixed/css-broken):** Unlayered global CSS (`button { background: … }`) beats every Tailwind utility, including the classes on a UI SDK `Button`, because utilities sit in a cascade layer. The fix is to wrap those rules in `@layer legacy` and load that stylesheet before `application.css`. Then the lowest layer loses to Tailwind. (Read, not tested: `!important` reverses layer priority, so it must not be used in that file.)
- **Observed, works:** An Inertia page rendered inside the Hotwire layout (both entrypoints loaded) worked for navigation and mounted. Each module ran once. This is not a failure in our runs, but it means both apps are alive on one page.
- **Observed:** Scripts running twice. The Hotwire layout's inline script runs again on each Turbo visit. That is expected for Turbo. Neither Inertia's module nor the Hotwire module ran twice in our runs.
- **Observed:** Session. Signing in through the Hotwire form calls `reset_session`, which rotates the CSRF token. The Inertia page reads the same session through shared props. Signing out from React needs the `inertia_location` fix above.

## Live updates: one change, two lists

- **Observed, works:** A create, an update or a delete from either side updates both lists. The sides are the Hotwire list on the left of `/mixed/live-updates`, and the Inertia list in an iframe on the right. Clicking "Add from the Inertia side" in the iframe updated the Hotwire list too. A click-to-row time of about 114 ms was seen in one run. This is not a benchmark.
- **Observed:** The Inertia list reloads only its `contacts` prop, with `GET /inertia/live-contacts` and `X-Inertia-Partial-Data: contacts`. The iframe's window survived the update, so the iframe was not reloaded.
- **Observed, in the server log:** `InertiaChannel is streaming from inertia:contacts`, and `Turbo::StreamsChannel` streams `live_contacts`. One broadcast goes out per commit to each stream.
- **How it is wired.** `Contact` has `after_commit :broadcast_live_updates`. It calls `InertiaRails.broadcast("contacts")` (synchronous, no job), and `broadcast_replace_to "live_contacts"` for the Hotwire list. The Inertia page uses `InertiaRails.live("contacts") { … }`. The client sets `live: actionCable({ consumer: () => createConsumer() })` in `inertia.tsx`. `InertiaChannel` comes from the install generator, and `ApplicationCable::Connection` was added because the install did not create it.
- **Why not Turbo Streams into React.** The live channel carries a signal, not HTML, and Inertia owns its own state. The Hotwire list uses a Turbo Stream because it is plain ERB. We did not pipe a Turbo Stream into React DOM.
- **Test environment.** `config/cable.yml` uses the `async` adapter in test. The `test` adapter records broadcasts but never delivers them to a browser.
- **A live prop is a signal, not a replay, and the first subscription is a gap (found in review, fixed).** `@inertiajs/core` 3.11 reloads live props when a channel *reconnects*, but not when it first connects (`reconnected = connected && !wasConnected && hasConnected`, around line 5346 of `dist/index.js`, **read**). A change made between page render and the first subscription therefore never reached the page until the next change. After the UI SDK switch, the edit and delete tests hit this window, which is why they were flaky. **Observed:** a new test holds the cable socket back (the socket URL is pointed at a closed port until released), creates a contact, releases it, and the Inertia list never showed the row (fails without the fix, 6 of 6 passes with it).
- **The fix:** `inertia.tsx` wraps the Action Cable transport. On the first connect it reports "connected, dropped, connected" to the engine, which takes the engine's own reconnect path and reloads the requested live props once (throttled, and skipped while the tab is hidden). It also sets `window.__liveConnected = true`, and the tests wait for that marker instead of sleeping. This leans on the engine's reconnect logic, so a core change could break it; the gap test would show that. Reporting the gap upstream (reload on first connect too) would be the cleaner fix. We did not do that. The earlier guess that a larger iframe bundle made the window visible is still unmeasured.
- **Limits.** The Inertia list is an iframe, so "side by side" is two documents. The production cable adapter (Redis) is configured but was not tested here.

## UI SDK with Inertia forms (replaces shadcn/ui)

shadcn/ui and Radix are gone. The React pages use UI SDK (`@ui-sdk/react` and `@ui-sdk/core`, 0.1.0-beta.25, pinned exactly because it is a beta) for behavior, and Tailwind for every look. Which parts are UI SDK and which are plain HTML is listed in the README.

**Observed (ran in headless Chromium, system tests, or a scripted browser):**

- **A UI SDK form works under Inertia's `<Form>` with no glue.** `Input`, `Textarea`, `Checkbox` and `Select` render real form controls (the `Select` also submits a value under its `name`), so `<Form>` reads them from `FormData`. Create with a company kind, nested address rows and the VIP checkbox all arrived at Rails with the right names. Upload progress still reached the bar (`Progress` takes the percentage), and the throttled-upload test passes unchanged.
- **`useForm` needs the controlled props.** Inputs take `value` and `onValueChange(value, details)`, not `onChange(event)`. The first argument is the string, so `onValueChange={(v) => form.setData('name', v)}` is all it takes. A file input still uses the native `onChange`, because there is no value string to report.
- **Errors are ours to draw.** `Field invalid` sets `data-invalid` and `aria-invalid` on the label and the control, and we show the Inertia error text in our own `<p role="alert">`. The SDK's `FieldError` is built for native validation, so we did not use it for server errors. Label text association works: `fill_in "Street"` finds the input by its `FieldLabel`.
- **Composition with Inertia's `Link` works.** `<Button render={<Link href="…" />}>` navigated without a page load (a marker on `window` survived), and `render={<a />}` does a plain browser visit. `AlertDialogClose render={<Button />}` and `AlertDialogTrigger render={<Button />}` also worked.
- **Styling is by attribute.** `data-open:`, `data-highlighted:`, `data-selected:`, `data-checked:`, `data-invalid:` and `data-pending:` work as Tailwind variants. We wrote no CSS for the pages beyond Tailwind classes. `@ui-sdk/core/layer.css` is imported before Tailwind, as the docs say. We did not import `web.css`.
- **The `Select` is a popup list, not a `<select>`.** A test has to click the trigger and then an option (`[role=option]`), which the old shadcn helper already did. With the keyboard, Enter on the trigger opens it and Down + Enter chooses. It uses the browser top layer, so it needs no portal.
- **`AlertDialog` replaced `window.confirm` on the edit page's Delete.** The `action` prop on `AlertDialogClose` runs our `router.delete`. Cancel keeps the contact. The contacts index still uses `window.confirm` on purpose, so the existing `accept_confirm` test stays valid. (Only one of the two was moved.)
- **A console check found no warnings or errors** while clicking through the contact pages, the flash and session pages, and the spreadsheet.
- **A screenshot artifact, not a bug:** with the alert dialog open, the page is scroll-locked. A Ferrum screenshot taken after scrolling shows a white band at the top. A tall window avoids it.

**Missing, or what we had to build ourselves:**

- No equivalents for Card, Badge, Alert (flash message), Table or the page header. Those are plain HTML with Tailwind classes, in `components/controls.tsx`.
- No form-level helper. There is no `useForm`-style layer, which is fine here, because Inertia owns the form state.
- The Hotwire ERB pages cannot use UI SDK (it renders React), so their buttons are `.btn-primary` classes with the same Tailwind rules.

**Surprises:**

- **Dev-time warning wanted.** The missing-`id` trap below fails silently. A development warning from UI SDK when a keyed slot renders without an `id` (or when two parts of one slot share a key) would have saved the most time here. Until then, our `SheetCell` and `SheetHeader` wrappers derive the id from row and column, and the raw parts are not exported, so a new cell cannot forget it. (That the wrapper makes the bug impossible is by construction: the wrapper is the only way to render a cell. We did not write a test for it.)
- **The core behaviors are not hooks.** `createGridFocus`, `createCellRange` and `createInlineEdit` are functions called inside the `api` of a `definePrimitive(...)`, and `createParts` turns the slots into React parts. There is no `useGridFocus`. The result is a clean shape (see below), but it is more to learn than the component pages suggest.
- **A part needs an `id` prop, or every cell is the same cell.** Our first run had cells without an `id`. Clicking B1 selected F12, because every cell's handlers received the props of the last cell rendered. The docs show `props: { id: "string", row, col }` for the cell and say to give each cell a stable id, but nothing warns when it is missing. Adding `id={"0:1"}` fixed it. That bug cost the most time.
- **Typed slot roles are strict (read in the type declarations, not provoked).** A `gridcell` must declare `focus` and `keys`, or TypeScript is meant to refuse the slot. We copied the key list from the docs, so we never saw the error.
- The three behaviors we used are marked `@experimental` in their type declarations. The package is a beta.

**Read, not run:** server rendering, screen-reader announcements (`createCellRange` announces "2 rows by 3 columns selected"), touch, right-to-left and IME handling. We ran none of them. We also did not measure bundle size.

## Spreadsheet (UI SDK grid behaviors, saved through Inertia)

`/inertia/spreadsheet` is a 12 x 8 budget sheet (Category, Q1 to Q4, Notes, Status, Priority). Q1 to Q4 are number columns, and Status and Priority are select columns (see the next section).

**Observed (15 system tests, plus a scripted keyboard run):**

- **Movement and selection** come from `createGridFocus` and `createCellRange`. The grid is one tab stop (7 Tab presses from the page top reached it, the next Tab left it, and Shift+Tab came back to the active cell). Arrow keys, Home, Shift+arrows, a drag with the mouse, and a click on a column letter or row number all select ranges. Focus stays on the active cell while a range grows.
- **Copy (event only):** a `copy` event on the grid puts `range.text(...)` on the clipboard as tab-separated text (`Rent<TAB>1200<LF>Salaries<TAB>8400` for A1:B2). The test dispatches a `copy` event with a `DataTransfer` and reads it back. This is the same as the keyboard shortcut only if the browser fires `copy` on the focused cell, which we did not check with real keys. We never pressed a real Ctrl+C.
- **Editing** is `createInlineEdit`. Enter or F2 edits with the old text, a typed character starts over with that character, Escape restores the old value and keeps focus on the cell, and a double-click edits. We added Enter-moves-down and Tab-moves-right in the editor's keydown (about ten lines), which is the pattern the `createInlineEdit` docs describe. Focus returns to the cell after every edit.
- **Validation:** a number column refuses text twice. The client checks first, so the editor stays open and the error shows in the cell ("Q1 must be a number."). The server checks again (`Sheet#write_cell`), and a refused PATCH comes back as `errors["cell.<row>.<col>"]`, which puts the old value back. Leaving the field with bad text (a click on another cell) discards it instead of saving it.
- **Saving through Inertia:** each committed edit is `router.patch('/inertia/spreadsheet', { row, col, value }, { async: true, only: ['saved_at'], preserveState: true })`. The sheet lives in a `sheets.cells` JSON column. Edits survive a reload (tested). `only: ['saved_at']` kept the redirect's response small (an integration test checks the partial reload returns no `cells`).
- **Sum and average** of the selected numbers update with the range and after an edit. Text cells are skipped.

**Lost-edit race (found in review, fixed):** `Sheet#write_cell` used to read the whole `cells` array, change one cell and save the array back with no lock, while the page sends saves with `async: true`. Two saves for different cells could both read the old grid, and the second wiped the first. The write now runs inside `with_lock`, which reloads the row first. **Observed:** two model tests fail without the lock (an instance holding a stale grid, and eight threads writing eight different cells) and pass with it. The same-cell case is still last-save-wins, which is expected.

**Decisions:** the page keeps its own copy of the grid and does not re-read the `cells` prop after a save, so a slow response cannot overwrite a newer edit. One cell is one request (no batching). There is one shared sheet, with no login or per-user sheets.

**Not built (would add next, in this order):** paste (`textToCells` is there already, and each pasted cell would need its own PATCH or a batch endpoint), Delete or Backspace to clear a range, undo and redo (`createChange` has undo), formulas, add and remove rows, column resize, live updates of the sheet between two tabs through `InertiaRails.live` (the infrastructure is already in this app), and virtual rows with `createVirtualizer` for big sheets.

**Not verified:** two browser tabs editing the same cell (the last save wins and there is no conflict check or version number), a real Ctrl+C (only a dispatched `copy` event was tested, and nothing was pasted into another app), touch and screen readers, and the sheet on a narrow screen (it scrolls sideways inside its card).

## Select cells (Excel-style data validation lists)

The Status and Priority columns (G and H, with different lists) are `select` columns. The definitions live in one place, `Sheet::COLUMNS` (`type: "select"` plus `options`). The page receives them as props, and `Sheet.column_error` checks every write on the server, so the lists cannot drift apart.

**What it does (decisions marked):**

- The active select cell shows a ▼ arrow at its right edge. Only the active cell mounts a dropdown, so the sheet does not carry a Select per cell.
- **Decision:** Alt+Down, **Enter and F2** and a click on the arrow open the list. Excel opens it only on Alt+Down or the arrow, and Enter there moves down. Here Enter normally starts an edit, so on a select cell a text editor is the less useful thing to start, and Enter opens the list. Double-click does not open it (it starts the text editor). A typed character starts the text editor, like on any cell.
- In the list, arrow keys move the highlight (it starts on the current value), Enter or a click picks, Escape closes with no change. Focus goes back to the cell, and the normal grid keys work again.
- **Typed values:** an exact match in any case sets the option with its own spelling (`iN pRoGrEsS` becomes `In progress`). Anything else shows "Status must be one of Planned, In progress, Done, Blocked." in the cell, keeps the editor open and keeps the old value, as Excel's "Stop" alert does. Escape restores.
- **Clearing:** Delete and Backspace are not built for any cell, so they do not clear a select cell either. Editing the text down to empty and pressing Enter saves a blank, which both sides allow.
- Picking saves through Inertia like any cell. The server refuses a value outside the column's list with an error keyed `cell.<row>.<col>`, shown in the cell, and the old value comes back (tested by making the server disagree with the page).
- A range over select cells selects normally, and copy gives the option text (`Done<TAB>Low<LF>Done<TAB>High`, event-based, as above).
- The sheet got two columns, so a migration pads stored rows. Existing sheets keep their edits, and the seeded rows get a Status and Priority.

**UI SDK notes for this feature**

- **Observed, worked:** a `Select` can be driven entirely from outside. `createSelectController().open()` opened it from a cell key handler, `SelectContent anchor="[data-cell=G3]"` put the list right under the cell (the test checks the list's top against the cell's bottom, within 4 px), `min-w-(--anchor-width)` made it the cell's width, and `finalFocus="[data-cell=G3]"` returned focus to the cell after Escape, a pick and a click. The highlight starts on the selected item. The `SelectTrigger` doubles as the little arrow.
- **Observed, worked:** arrow keys inside the open list did not move the grid. The list's keydowns bubble up to the cell in the DOM, but the cell handler only acts when `event.target` is the cell itself, so the two do not fight.
- **Added, not shown to be needed:** the cell's `pointerdown` and `dblclick` handlers ignore events from `input` and `[data-slot^="select"]`, because the popup is rendered in place (inside the cell), so presses on it bubble to the cell. A test double-clicks an option and nothing odd happens, but we did not run it without the guard, so we do not know it is required.
- **Slightly surprising:** the closed list stays in the DOM, hidden, so a cell's `textContent` reads like `Blocked▼Blocked`. The visible text (what the tests and the user see) is right, and copy reads the value from page state, not the DOM.
- **Not tried:** the Combobox (a typed-filter list), which would be a closer match to typing into the cell. We did not need it, because the cell's own text editor does the typing. Not tried either: the Popover or Listbox components, because Select did the whole job. Nothing broke, so there was nothing to work around, and we did not fall back to a native `<select>`.
- **Unverified:** screen-reader behaviour of the list inside a grid cell (`Select` gives the trigger the combobox role, inside a `gridcell`), touch, and a very short window where the list would flip above the cell.

## Summary

- Inertia forms are pleasant when the server redirects back with errors. The main costs are the error-bag and nested-key plumbing on the Rails side.
- The boundary that breaks is **navigation into the other world**. The Inertia layout's `turbo-visit-control` meta tag makes Turbo reload any Turbo visit to an Inertia page, so links and form redirects work. The one-shot flash is still lost on a default Turbo form redirect, and the `data-turbo=false` form keeps it.
- Inertia must not be asked to load a Hotwire page with a redirect or a `<Link>`; use `inertia_location` or a plain `<a>`.
- Turbo's back-button cache is the sharpest edge. Inertia writes its own `history.state` on the entry, which hides Turbo's restoration key. Back then restores the wrong snapshot under the Inertia URL. The meta tag keeps Turbo from rendering the Inertia page, and that prevents the bad entry.
- UI SDK works with Inertia forms because its parts are real form controls. Its grid behaviors made a usable spreadsheet in one primitive file (about 150 lines) plus one page, once every cell had an `id`.
- Live updates work across the two worlds without Turbo Streams in React: each side listens on its own channel, and one model callback feeds both.

## Not done or not verified

- The flash is lost on the default Turbo form redirect into an Inertia page (see above). The fix is not built.
- Turbo Streams into Inertia pages: not built. The live updates use Inertia's live props.
- Production mode: not tested. The app runs in development mode with Vite autoBuild, and the test environment builds Vite in production mode.
- Upload progress: measured only with a throttled connection, not a real network.
- The Precognition 422 and inertia_location 409 responses show as console errors in Chromium. That is protocol behaviour; we excluded them from the "unexpected errors" checks.
- The realistic CSRF case (sign in, Back, submit) was run once per browser run. We did not inspect the snapshot's own token before the refetch.
- Restarting the systemd unit: restart while running worked (200 after 2 s). After a stop, restart fails, and the unit has to be started again with `systemd-run` (see README). Reboot was not tested.
- **One unexplained event:** once, during the `db:reset` run, `systemctl --user stop` took about 5 s. The journal shows Puma logging "Gracefully stopping, waiting for requests to finish", then "Exiting", then systemd sent SIGKILL (`Result: timeout`). The unit stayed `failed` until `systemctl --user reset-failed`. Other stops in this session finished within about a second, including one with a live Action Cable socket open (22 ms). We did not find the cause.
