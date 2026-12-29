# b5-decomp-webui

Shared UI framework and design system for web projects around the Burnout Paradise decompilation.

The Paradise preset brings shared typography, colors, components and interaction
patterns to public dashboards and development tools. Its look is the online
dashboard's (b5-decomp-server): that page renders from this library unchanged. It is plain
CSS and browser-native JavaScript, with no runtime dependencies. Projects keep
their own backend, data fetching and application state.

## Run the component gallery

Requires Node.js 22.12 or newer for development:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:4175/gallery/** for the searchable catalog of **40 component
families**, live specimens and copyable markup. The supplied reference patterns
appear first: slanted counters, brush tabs, themed dropdowns, Paradise artwork,
painted filters, roster panels, illustrated empty states and quiet search/refresh.

The **Application examples** page composes them into a working online directory
and developer explorer with clearly marked sample data. Changes to `src/`,
`tokens/` and `assets/` rebuild the library; reload the browser to see them. Use
`PORT` to select another local port.

The gallery is also live at **https://decomp.adriwin.fr/webui**. Once the tests pass,
the Check workflow redeploys it on every push to `main` (a push
older than the live gallery leaves it alone). The `WEBUI_DEPLOY_KEY` secret holds a
deploy key that can only hand the server a bundle: `tools/server/b5-webui-deploy.sh`,
installed there as the key's forced command, unpacks it as a new release and switches
to it, keeping the last five.

The [reconstruction dashboard](gallery/dashboard.html) demonstrates the optional
dashboard preset with sample measurements, seven license ranks and a keyboard
navigable route. The preset has its own stylesheet and module. Applications
using only the core, including Paradise Online, keep their current styles.

## Use the library

```sh
npm run build
```

Copy the **whole `dist/` directory** into your project's static files, or check out
the `dist` branch as a git submodule: it holds only the built files, with a
`webui.json` naming the commit they were built from, and `npm run release` adds each
build to it. Keep `assets/` alongside the stylesheet, including its font license and
attribution. Node.js is not needed by the consuming application. Paradise Online
(`b5-decomp-server`) and the decomp progress dashboard (`BP-work-server`) both use the
submodule; see the [integration guide](docs/integration.md).

```html
<link rel="stylesheet" href="/ui/b5-ui.css">

<main class="b5-ui">
  <button class="b5-button b5-button--primary" type="button">
    Take me to Paradise
  </button>
</main>

<script type="module" src="/app.js"></script>
```

```js
// app.js — optional for interactive components
import { enhance, notify } from '/ui/b5-ui.js';

const ui = enhance(document.querySelector('.b5-ui'));
notify('Ready for the road.', { tone: 'success' });
// ui.refresh() after adding new tab groups; ui.destroy() when unmounting.
```

The stylesheet scopes its base styles and tokens to `.b5-ui`; components use
the `b5-` prefix. Set `data-b5-density="compact"` on the wrapper or a subtree for
compact controls. Touch devices retain 44px controls in either density.

### Download designs

The download control comes in fifteen designs (bars, road signs, licence plates,
billboards; see the gallery's Download controls card), each opening its packages in
place. They are optional: load `download-designs.css` after `b5-ui.css` and import
`download-designs.js`. Every design reads the same data, so swapping one for another
is a change of name:

```js
import { renderDownloadDesign } from '/ui/download-designs.js';

const download = renderDownloadDesign(slot, 'sign-game', {
  data: { number: 179, commit: '3add8ad', age: '3h ago', count: 128,
          full: { size: '4.69 GB', href: '/download/latest' },
          update: { size: '8.2 MB', href: '/download/latest/update' } },
  onChoose(item, event) { /* event.preventDefault() keeps the chooser open */ },
  onPreview() { /* the eye */ }
});
download.update(nextData);   // a new build redraws; a new count or age updates in place
download.setNote({ tone: 'warning', label: 'Daily limit reached', text: 'Back tomorrow.' });
```

Bundlers can import `b5-decomp-webui/style.css` and named exports from
`b5-decomp-webui`. Type declarations accompany the module. Generate a
distributable package with `npm pack`; applications should pin a release version
or a specific Git commit rather than following a moving branch.

## Included in 0.2.0

- DTCG-format theme tokens, generated CSS variables, and self-hosted typography.
- Painted menu tabs, filters and dropdowns, slanted ribbons, boards, gold-header
  panels, illustrated empty states and the shared Paradise artwork kit.
- Site headers, hero/destination compositions, server connection blocks, lobbies,
  player rows, rosters, configuration panels and numbered setup steps.
- Six download treatments, full-game / update-only choosers, release counters,
  contents previews, progress rings, activity charts, timelines, metadata
  sections and menu cursor rows.
- Buttons, native form controls, panels, metrics, badges, alerts and loading states.
- Keyboard-operable tabs, native modal dialogs and drawers, copy actions and
  dismissible notifications.
- Table, toolbar, numbered pagination with jump controls and expandable-content patterns.
- A searchable component catalog, per-component source and two working application examples.

The JS module has no automatic initialization or DOM side effects on import.
CSS-only components do not require JavaScript. Framework-specific adapters can
be added as real consumer needs emerge.

## Develop and verify

```sh
npm test
```

Tests cover token generation, asset provenance, pagination, keyboard navigation,
select type-ahead and form behavior, dialog focus, notifications, scope isolation,
the catalog, application examples and responsive layouts. Browser tests use installed Edge on Windows and Playwright Chromium on
other platforms. To use another installed channel, set `PLAYWRIGHT_CHANNEL`
(for example `chrome`). On Linux/CI, install the browser once:

```sh
npx playwright install --with-deps chromium
```

Source layout:

```text
src/       Shared CSS, optional ESM behavior and TypeScript declarations
tokens/    Portable Paradise design tokens
assets/    Shared artwork, font, license and provenance hashes
gallery/   Component gallery and example applications
docs/      Component API, integration and contribution guidance
tools/     Dependency-free token build and local preview server
tests/     Unit tests and real-browser interaction checks
dist/      Generated distribution; ignored by Git
```

See the [component reference](docs/components.md),
[coverage inventory](docs/coverage.md),
[integration guide](docs/integration.md), and
[contribution guide](docs/contributing.md).

## Licensing

Framework code and documentation are [MIT licensed](LICENSE). The bundled font
and original game artwork have separate licensing and ownership, documented in
[THIRD_PARTY.md](THIRD_PARTY.md). The MIT license does not relicense game artwork.
