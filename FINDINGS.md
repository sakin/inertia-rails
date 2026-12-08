# Findings: Inertia Rails forms, and Hotwire + Inertia together

Versions tested: inertia_rails 3.24.0, @inertiajs/react 3.11.0 (core 3.11.0, @inertiajs/vite 3.11.0), Rails 8.1.4.1, Ruby 4.0.10, React 19.3, Vite 8.4, Tailwind 4.3.5, @hotwired/turbo-rails 8.0.23, Stimulus 3.2.2, Chromium 158 (headless).

How to read this: **Observed** means we ran it in headless Chromium or in a system/integration test. **Read** means it comes from the docs or source only, and we did not run it.

## Forms (Inertia)

- **Observed:** `<Form>` and `useForm` both work for create, edit and delete. Validation errors come back through a redirect with `inertia: { errors: ... }`, so there is no 422 for normal form posts. The browser showed the errors after the redirect, and the form state (values) survived it.
- **Observed:** Precognition works through `precognition!`. A validate-only request sends `Precognition: true` and `Precognition-Validate-Only: <field>`. Valid fields get 204, invalid fields get 422 with errors for that field only, and nothing is saved. Chromium logs every 422 as a console error. That is the protocol, not an app bug.
- **Observed:** Error bags need the server's cooperation. `errorBag="address"` on the client only reads `props.errors.address`. So the Rails side has to read the `X-Inertia-Error-Bag` header and nest its errors under that name. Once it does, the main form's errors and the bag's errors stay separate. (Read: the Inertia docs call error bags "Laravel-specific" and suggest a separate `useForm` per form. Both work.)
- **Observed:** Rails' nested-attribute errors come back as `addresses.street`, with no row index. React needs `addresses_attributes.0.street`, the same name as the input, so the controller rebuilds the keys from each child record.
- **Observed:** Flash `notice` and `alert` are shared automatically as `flash`. They survive one redirect and then disappear on reload.
- **Observed:** Dependent fields, nested add/remove rows, `transform` (to strip React-only keys), `reset`, `isDirty`, `recentlySuccessful`, `preserveScroll` and `useRemember` all behaved as expected.
- **Observed:** The avatar upload sends and the avatar shows afterwards. We did **not** see the progress bar move: the seeded test files are tiny and finish at once. The progress slot is wired, but the live progress display is unverified.
- **Observed:** The Hotwire form (`form_with`) is simpler to write for nested rows and for dependent fields (Stimulus) and uses the same server validations. Its failures come back as 422 HTML, which Turbo renders. It has no upload progress event.

## Hotwire and Inertia together

- **Observed, works:** A Turbo Drive link into an Inertia page does not reload the document. React mounts, and the Inertia links keep working. Turbo keeps running on that page, and the Inertia module ran once.
- **Observed, works:** A Turbo form that redirects to an Inertia page shows the flash. The plain (`data-turbo=false`) version does too.
- **Observed, broken (demo on /mixed/back-forward):** Hotwire page → Turbo link to Inertia page → Turbo link to Hotwire page → browser Back. The Hotwire body shows under the Inertia URL, and React does not respond. A reload fixes it. Setting `<meta name="turbo-cache-control" content="no-cache">` on the Inertia layout did **not** fix it in our run. The fix that worked: the link into the Inertia page uses `data-turbo="false"`.
- **Observed, broken (demo on /inertia/flash):** An Inertia form or Inertia `<Link>` to a Hotwire page does not navigate. Inertia gets a 200 HTML page back, which it is not expecting, so it opens that page in a modal `<dialog>` iframe. That iframe's Vite module scripts then fail with CORS errors. The fix is `inertia_location` (409 plus `X-Inertia-Location`, so Inertia makes a full visit), or a plain `<a>` for links. This also affected Inertia sign-out, which is fixed the same way.
- **Observed, broken (demo on /mixed/csrf-broken):** A Turbo form with a stale token in its hidden field is still accepted. We believe Turbo sends the `csrf-token` meta value as a header, which Rails accepts, but we did not inspect the request headers to confirm it. A plain form (Turbo off) with a stale token gets `InvalidAuthenticityToken` (422). A plain form with the fresh token works. Note that `config/environments/test.rb` turns CSRF off, so the system tests turn it back on.
- **Observed, broken (demo on /mixed/frames):** A Turbo Frame that loads an Inertia page shows "Content missing", because the Inertia page has no matching frame. The fix is a Hotwire fragment that renders the frame with the same id.
- **Observed, broken (demo on /mixed/css-broken):** Unlayered global CSS (`button { background: … }`) beats every Tailwind utility and the shadcn button classes, because utilities sit in a cascade layer. The fix is to wrap those rules in `@layer legacy` and load that stylesheet before `application.css`. Then the lowest layer loses to Tailwind. (Read, not tested: `!important` reverses layer priority, so it must not be used in that file.)
- **Observed, works:** An Inertia page rendered inside the Hotwire layout (both entrypoints loaded) worked for navigation and mounted. Each module ran once. This is not a failure in our runs, but it means both apps are alive on one page.
- **Observed:** Scripts running twice. The Hotwire layout's inline script runs again on each Turbo visit. That is expected for Turbo. Neither Inertia's module nor the Hotwire module ran twice in our runs.
- **Observed:** Session. Signing in through the Hotwire form calls `reset_session`, which rotates the CSRF token. The Inertia page reads the same session through shared props. Signing out from React needs the `inertia_location` fix above.
- **Read, not built:** Turbo Streams into the React DOM. Turbo is not loaded on Inertia pages, and React owns the DOM, so a stream would need a bridge (for example `router.reload` on a custom event). We did not build or test this.

## Summary

- Inertia forms are pleasant when the server redirects back with errors. The main costs are the error-bag and nested-key plumbing on the Rails side.
- The boundary that breaks is **navigation into the other world**. Turbo Drive is safe for Inertia pages if the link opts out (`data-turbo=false`). Inertia must not be asked to load a Hotwire page with a redirect or a `<Link>`; use `inertia_location` or a plain `<a>`.
- Turbo's back-button cache is the sharpest edge. React's state and handlers are not part of a Turbo snapshot.

## Not done or not verified

- Upload progress bar not observed live (see above).
- Turbo Streams into Inertia pages: not built.
- Production mode: not tested. The app runs in development mode with Vite autoBuild.
- The Precognition 422 and inertia_location 409 responses show as console errors in Chromium. That is protocol behaviour; we excluded them from the "unexpected errors" checks.
