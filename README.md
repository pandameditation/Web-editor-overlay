# html-editor-overlay

An injectable visual editor for pages you already have. Turn on edit mode, change
copy, spacing, styles and structure directly in the rendered page, then hand the
change set to whoever owns the codebase as a precise, ready-to-run prompt.

Built from [Lit](https://lit.dev) web components. One dependency, one shadow
root, no build step required on the consuming side.

- **Token-first styling.** Every value picker proposes the design tokens the
  selected component already uses, then the ones the project uses, before
  offering a literal.
- **Saves to instructions by default.** Out of the box the overlay does not touch
  your source. It describes what changed — with file and line numbers when the
  page is instrumented — so the edit is applied by whoever knows the architecture.
- **Or writes the files, if you hand them over.** Point it at the folder holding
  the page, or run the Vite plugin, and saving edits the real files — including the
  CSS and JS the page links out to. Edits are replayed against each file's own
  text, so a one-line change is a one-line diff. See
  [Writing to files](#writing-to-files).
- **Carries a design system.** Tokens, reusable classes and blocks export to one
  JSON file and import into the next page or project.

---

## Contents

- [Install](#install)
- [Three integration paths](#three-integration-paths)
  - [One script tag](#1-one-script-tag)
  - [Bookmarklet](#2-bookmarklet)
  - [Vite plugin](#3-vite-plugin)
- [The workflow](#the-workflow)
  - [Splitting at double line breaks](#splitting-at-double-line-breaks)
- [Writing to files](#writing-to-files)
- [AI edits](#ai-edits)
  - [Where the API key goes](#where-the-api-key-goes)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Panels](#panels)
- [`mount()` options](#mount-options)
- [The returned API](#the-returned-api)
- [Vite plugin options](#vite-plugin-options)
- [Design system format](#design-system-format)
- [Design system seeds](#design-system-seeds)
- [Inserting HTML elements](#inserting-html-elements)
  - [Turning an element into a block](#turning-an-element-into-a-block)
- [Modal behaviour](#modal-behaviour)
- [Forms and errors](#forms-and-errors)
- [Authoring blocks](#authoring-blocks)
- [Architecture](#architecture)
- [Development](#development)
- [Browser support and limits](#browser-support-and-limits)

---

## Install

```sh
npm install html-editor-overlay
```

Or work from this repository:

```sh
npm install
npm run build      # produces dist/
npm run dev        # demo fixture at http://localhost:5180
```

`npm run build` emits four artefacts into `dist/`:

| File | Format | For |
| --- | --- | --- |
| `html-editor-overlay.js` | ESM | `import { mount } from 'html-editor-overlay'` |
| `html-editor-overlay.iife.js` | IIFE | `<script src="…">`, sets `window.HtmlEditorOverlay` |
| `vite-plugin.js` | ESM (Node) | `import editorOverlay from 'html-editor-overlay/vite'` |
| `index.d.ts` | Types | Editors and type checking |

Lit is bundled into both browser builds on purpose: the overlay has to drop into
pages that know nothing about npm.

Three subpaths are published:

```ts
import { mount } from 'html-editor-overlay';            // ESM
import editorOverlay from 'html-editor-overlay/vite';   // Vite plugin
import 'html-editor-overlay/standalone';               // IIFE, sets the global
```

---

## Three integration paths

| Path | Use it when | Setup |
| --- | --- | --- |
| [One script tag](#1-one-script-tag) | You can edit the page's HTML | One line, no JavaScript |
| [Bookmarklet](#2-bookmarklet) | You cannot edit the page at all | Paste a URL into a bookmark |
| [Vite plugin](#3-vite-plugin) | You want saving to edit your files | One plugin entry |

### 1. One script tag

Add the tag, add `data-heo`, done. No `mount()` call, no JavaScript of your own:

```html
<script src="/path/to/html-editor-overlay.iife.js" data-heo></script>
```

That loads the editor dormant. Press `Mod+E` to start editing. To skip that step
and land in edit mode, say so:

```html
<script src="/path/to/html-editor-overlay.iife.js" data-heo="edit"></script>
```

**The overlay still never mounts itself.** A visual editor that appears unbidden
in production is a liability, so consent is required — `data-heo` *is* the
consent. A bundle loaded without it stays inert, which is what lets a production
page ship the file behind its own gate and keep deciding for itself:

```html
<!-- Inert. Nothing mounts. -->
<script src="/vendor/html-editor-overlay.iife.js"></script>
<script>
  if (localStorage.getItem('editor') === 'on') window.HtmlEditorOverlay.mount();
</script>
```

Reach for `mount()` rather than attributes when you need a callback, inline seed
data, or a gate like the one above. `test-page.html` is a working fixture for that
form, with `onSave`, `onChange` and a custom block.

#### Script tag attributes

Every attribute is optional except `data-heo`. Attributes hold strings, so this
covers the scalar half of [`mount()` options](#mount-options); anything needing a
function or inline data stays in JavaScript.

| Attribute | Values | Default | What it does |
| --- | --- | --- | --- |
| `data-heo` | empty, or `edit` / `editing` / `on` | **required** | Consent to mount. Empty mounts dormant; the three words above also turn edit mode on immediately (`startInEditMode`). |
| `data-theme` | `dark`, `light` | `dark` | Overlay chrome theme. Any value other than `light` is treated as `dark`. |
| `data-accent` | any CSS colour | `#6366f1` | Accent colour of the overlay chrome. Does not touch the page. |
| `data-file-name` | a file name | `edited-page.html` | Name suggested when exporting the page, and carried in the save payload. |
| `data-shortcut` | e.g. `mod+e`, `alt+e`, `mod+shift+k` | `mod+e` | Shortcut that toggles edit mode. `mod` is Cmd on macOS, Ctrl elsewhere. |
| `data-presets` | `false`, `off`, `0`, `no` | enabled | Set one of those values to leave the built-in container and component blocks out of the Library. |
| `data-container` | a CSS selector | `document.body` | Element the overlay host attaches to. A selector matching nothing logs a warning and falls back to the default. |
| `data-seed` | a seed string | none | A whole design system inline — tokens, classes and blocks in one token. See [Design system seeds](#design-system-seeds). Applied while mounting, so the page is never briefly un-themed. |
| `data-design-system` | a URL | none | JSON with tokens, reusable classes and blocks — see [Design system format](#design-system-format). Fetched with `same-origin` credentials. |

A seed too long to read in an attribute can go in a block of its own instead. An
unknown `type` is inert markup, so nothing but the editor looks at it:

```html
<script type="application/heo-seed">
heo1z.ZZDBasMwEER_RUyvSotDLxVpIN_QY5PD2tq6wrJWSHJIMf73ItcphV6HnZk3OyPQyDB4Y7Zs1UeSUVFQVEpy…
</script>
<script src="./html-editor-overlay.iife.js" data-heo></script>
```

`data-seed` wins when both are present — it is on the tag doing the mounting, so
it is the more specific answer. Both compose with `data-design-system`, which is
applied afterwards.

Five behaviours worth knowing, all of them deliberate:

- **Mount timing.** A tag in `<head>` waits for `DOMContentLoaded`, so the overlay
  never mounts before there is a `<body>` to mount into. A tag injected after the
  page has loaded mounts immediately.
- **Your `mount()` wins.** If the page calls `mount()` itself, the attributes stand
  down rather than race it — your call is more specific than any attribute can be.
  So use one or the other, not both.
- **`data-design-system` does not block the mount.** The editor opens straight away
  and the panels re-render when the tokens land. A failed fetch logs a warning and
  shows a toast; the editor keeps working without it.
- **`data-seed` does not need a network at all.** It is decoded in place, so a
  seeded page is themed from its own markup. `api.whenReady()` resolves once a seed
  and any URL have both been applied, which is what a test should await instead of
  a delay.
- **Saving without a callback.** With no `onSave`, saving copies the prompt to the
  clipboard *and* downloads it as `apply-visual-edits.md`. That is usually what you
  want on a page with no backend, so the one-tag path needs no wiring.

`test/script-tag.html` is a working fixture for this path — its entire integration
is one tag — and `test/script-tag-manual.html` is the counterpart proving an
unmarked bundle stays dormant.

### 2. Bookmarklet

For a page you cannot add a script to. Put this in a bookmark's URL field, replace
the host with wherever you serve the bundle, then click it on any page:

```js
javascript:(()=>{const g=window.HtmlEditorOverlay;if(g&&g.getInstance()){g.getInstance().toggleEditing();return}const load=r=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/pandameditation/Web-editor-overlay@'+r;s.dataset.heo='edit';s.dataset.heoInjected='';document.head.append(s)};fetch('https://api.github.com/repos/pandameditation/Web-editor-overlay/commits/cdn',{headers:{Accept:'application/vnd.github.sha'}}).then(r=>r.ok?r.text():Promise.reject()).then(h=>load(h+'/html-editor-overlay.iife.js'),()=>load('cdn/html-editor-overlay.iife.js?v='+Date.now()))})()
```

It asks GitHub for the latest commit on the `cdn` branch and loads that exact build. Loading
`@cdn` directly is not reliable after a publish: jsDelivr keeps resolving the branch to the
old commit for up to 12 hours, and tells browsers to cache the file for a week. A commit URL
never changes, so neither cache can serve a stale one.

If GitHub refuses (it allows 60 requests an hour per IP address without a login, shared by
everyone behind the same office network, or a page's CSP blocks it), it falls back to `@cdn`
with a cache-busting query. That skips the browser's cache but not jsDelivr's, so right
after a publish the fallback can still load the previous build for a while.

It is the same mechanism as path 1 — it writes `data-heo="edit"` onto a script tag
it injects — with one addition: clicking it again toggles edit mode instead of
loading the bundle twice. The bundle registers custom elements, so it is
one-per-page; a second load would fail on the names already taken.

The URL above is the hosted build: `npm run publish:cdn` builds the IIFE and commits
it to the orphan `cdn` branch, which jsDelivr serves. To use a build that never
changes under you, swap `@cdn` for the commit SHA the script prints.

The bundle needs to be reachable over `http(s)`. During development:

```sh
npm run build
npx serve .           # then point the bookmarklet at http://localhost:3000/dist/html-editor-overlay.iife.js
```

Three limits to expect on sites you do not control:

- **Content Security Policy.** A site sending `script-src` without your host blocks
  the injection outright. The console will say so. Nothing to be done from outside.
- **Cross-origin stylesheets are invisible.** The browser refuses to expose their
  rules, so tokens defined in CSS served from another origin are not discovered.
  This degrades quietly — you get the editor with fewer tokens offered, not an
  error — and tokens on `:root` in a same-origin or inline stylesheet still work.
- **Nothing is written back, and here there is nothing to write to.** Saving
  produces the prompt and the markdown file. [Writing to files](#writing-to-files)
  needs the folder that holds the page, which for someone else's site you do not have.

### 3. Vite plugin

Adds two things the script tag cannot.

**Source locations.** The plugin stamps every opening tag — in HTML files and inside
`html` / `svg` tagged templates — with `data-heo-src="file:line:column"`. That is what
turns the save prompt from "find the element matching this selector" into "edit line 42
of this file".

**File writes.** The dev server knows the project root, so it serves a read/write
endpoint and the overlay connects to it on mount. Saving edits your files instead of
describing them, in every browser, with no folder to pick. See
[Writing to files](#writing-to-files), which also covers what guards the endpoint and
how to turn it off.

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig(async ({ command }) => {
  const plugins = [];

  // HEO is a dev-time editor: only load it when Vite is serving.
  if (command === 'serve') {
    const { default: editorOverlay } = await import('html-editor-overlay/vite');
    plugins.push(editorOverlay({ accent: '#4f46e5' }));
  }

  return { plugins };
});
```

That is the whole setup.

**Keep it out of builds.** The plugin itself defaults to `apply: 'serve'`, so it never runs
during `vite build`. But Vite evaluates the config file for every command, so a static
`import editorOverlay from 'html-editor-overlay/vite'` at the top must still resolve at
build time. Where HEO is not installed (CI with `--omit=dev`, a hosting platform, a
teammate without it), the build then fails with *failed to load config … cannot find
package 'html-editor-overlay'*. The dynamic `import()` behind `command === 'serve'` above
avoids that: builds never touch the package. To let dev start without HEO too, wrap the
`import()` in `try`/`catch` and skip the plugin.

Do the same for page code that talks to the overlay (`window.HtmlEditorOverlay`, or
`import { mount } from 'html-editor-overlay'`): guard it with `import.meta.env.DEV`, and
use a dynamic `import()`, so it is tree-shaken out of production bundles. The plugin injects and mounts the overlay in every HTML
entry point. Options needing a function — `onSave` in particular — cannot travel
through plugin config, so add them from the page:

```ts
if (import.meta.env.DEV) {
  window.HtmlEditorOverlay?.configure({
    onSave: (payload) => fetch('/__apply-edits', { method: 'POST', body: payload.prompt }),
  });
}
```

`demo/` in this repository is a working fixture for this path, and
`demo/probe.html` asserts that markers land where they should.

---

## The workflow

1. **`Mod+E`** turns on edit mode. Hovering outlines elements; clicking selects one.
2. **Edit.** Click to select, click again to edit the text where you clicked, drag
   the thumb to reorder, `+` on either edge to insert, and the dock for styles,
   tokens, props and markup.
3. **`Mod+S`** opens the save dialog. It has two tabs: the change list grouped by
   source file, and the generated prompt in full.
4. **Save.** With no `onSave` handler the prompt is copied to the clipboard and
   downloaded as `apply-visual-edits.md`. With a handler, it is yours to route.
5. **Apply.** Give the prompt to a coding agent or a developer. It names the
   files, the lines, the declarations, the tokens to reuse, and the CSS to add.

Steps 4 and 5 collapse into one if you let the overlay reach your files — see
[Writing to files](#writing-to-files). Everything below describes the default, where
it cannot.

The change set is the **net difference** between how the page started and how it
stands now, not a log of what you did on the way there. Nudging a margin from 0 to
1 to 2 is one change, `0 → 2`. Setting a value and putting it back is no change at
all, and so is inserting an element and deleting it again. Undo history keeps every
step; the count and the prompt only report outcomes.

Once you have written to files, "how the page started" becomes **how it stood at that
write**. The count goes back to zero and undo still works — and undoing a saved change
puts it back on the count, described as a rollback, because the file on disk still holds
the value the page no longer shows. Undo one, then edit the same thing again, and the
two collapse into the single change that is true of the file: `2 → 7`, not `2 → 0` and
`0 → 7`.

The save dialog opens whether or not anything is pending. It is also where the change
list, the file plan, the design-system hand-off and the folder connection live, and none
of those stop being worth reaching because the count is zero.

### Splitting at double line breaks

Inside a paragraph, Enter gives a line break rather than a new paragraph, so pressing it
twice leaves one `<p>` holding a blank line. When that happens — or when the selected element
already has one — a dashed divider appears across the blank line with a **Split** button.
Splitting ends the element at the blank line and moves what follows into a new sibling of the
same kind: one `<p>` becomes two, one `<h2>` becomes two, one `<li>` becomes two. The new one
keeps the class and styles but not the `id`, and bold or links that span the blank line carry
on into it. The caret stays where it was, and the split is its own undo step.

The chevron beside the button turns on **Split automatically** straight away. It is also in
**Settings** (the gear in the toolbar), where, like everything in that dialog, it takes effect
when you press **Save settings**:

- Every double line break already in the page is split at once, as one undo step that also
  takes the setting back.
- From then on, pressing Enter twice while editing opens the new paragraph straight away.
- The setting is saved in the page's seed, so it holds on the next load. A page that loads with
  it on and still has double line breaks — the file was edited by hand, say — is split when
  editing starts, announced with an Undo.

A single line break is never split, and neither is the blank line at the very end of an
element. Table cells, `<pre>`, list containers, form controls and content the page's own
scripts render are left alone.

### What the prompt looks like

An edit log, and nothing else:

````markdown
**Apply these 5 edits to the source of `test-page.html`. No other changes.**

**Rules:**

- Edit only existing files.
- Copy values exactly (e.g. `var(--name)` stays as-is).
- Use the project's existing styling patterns.
- Change only what the Edits section lists.
- Selectors describe rendered output; edit the source that produces it.

**Edits:**

1. `header > p:nth-of-type(2)`: Set text to `Press Cmd/Ctrl+E to turn on edit mode.`
2. `#story-card > p:nth-of-type(2)`: Move to position 3 (0-based, ignoring whitespace).
3. `#media-card > p:nth-of-type(2)`:
    - Duplicate `#story-card > p:nth-of-type(2)` (no `id` on the copy). Later steps apply to the copy.
    - Move to position 1 in `#media-card` (0-based, ignoring whitespace).
    - Set text to `Here it is my change`.
4. `.card` in `theme.css`: Set `padding` to `var(--space-xl)`.

**Check:**

- [ ] All edits applied, no extra changes.
- [ ] `var(--token)` values untouched.
- [ ] Moves are in markup, not CSS.
- [ ] Text is in the project's copy or i18n catalogue.
- [ ] Build, types and lint pass.
````

Four decisions shape that, each one a lesson from watching models work from an earlier
version:

- **Only the destination.** No step says what a value used to be. `from X to Y` was two
  facts where one would do, and the old one is already visible in the file being edited.
- **The selector leads.** An entry is useless until you have found the element, so what to
  look for comes first. A `(file:line)` follows it when the page was instrumented.
- **One target, one entry.** However many things happened to an element, they read as
  ordered sub-steps in one place. Split apart, a model applied a duplicate, lost track,
  and moved the original.
- **Payloads go below.** Anything with a line break in it becomes `Code 1` and appears at
  the end. A fenced block indented inside a numbered list item is the most reliably
  mangled construct in a Markdown document, and truncating instead is worse.

New tokens, new classes and new block CSS follow the edits as CSS to add. `npm run prompt` prints a sample if you want to read the current output.

---

## Writing to files

Everything above assumes the overlay cannot reach your source. For a page that keeps
its CSS and JS inline that assumption costs nothing — the document *is* the project,
so exporting the HTML is saving it. The moment a page links out it stops being true:

```html
<link rel="stylesheet" href="theme.css">
<script src="main.js"></script>
```

Edits to `theme.css` live in the CSSOM. Edits to `main.js` live in a change record.
Neither is in the HTML, so neither survives an HTML export — and that is the gap this
closes. Hand the overlay the files and saving writes them.

### Two ways to hand them over

| | Setup | Browsers | Paths |
| --- | --- | --- | --- |
| **A folder** | Click **Write to files…** in the save dialog | Chrome, Edge, Opera | Worked out from the page's own URL |
| **The Vite plugin** | Already done, if you use it | All | Exact, from the project root |

**A folder.** The save dialog offers *Write to files…*, which opens the browser's
directory picker. Pick the folder holding the page — or any parent of it — and the
overlay works out the rest by finding the page's own file inside it. No server, no
build step, no configuration: the folder is the grant, and it lasts until you close
the tab. The handle is remembered so the next session offers to reconnect rather than
making you find the project again, but the permission is not, so reconnecting is
always a deliberate click.

**The Vite plugin.** Nothing to do. The dev server knows the project root, so the
plugin serves a small read/write endpoint and the overlay connects to it on mount.
This is the path that works in every browser, and the paths are exact rather than
inferred. Turn it off with `write: false` — see
[Vite plugin options](#vite-plugin-options).

Neither ever happens on its own. The picker needs a click, the endpoint only exists
because you added the plugin, and with neither connected saving does exactly what it
did before.

### What gets written

The save dialog grows a **Files** step listing every file, why it is in the list, and
how its size changes — before anything is written.

- **The page's own file** is patched, never re-serialized. Every DOM change the editor
  makes is journaled as exact operations; the file is parsed into nodes that know their
  own byte ranges and bound to the page, and only the attributes, text runs and child
  lists the journal names are rewritten. Everything else — moved elements included —
  keeps its original bytes. The result is parsed again and compared with what it should
  contain before it is offered. A change the file cannot hold, such as an edit inside
  content the page's own script builds, is listed as not written with the reason; the
  file is never rewritten wholesale to make room for it.
- **Linked stylesheets** get the declarations that changed, and nothing else.
- **External scripts** are replaced outright. Nothing else is possible: the editor
  knows the new text, never which part of it is the change.
- **New tokens and reusable classes** go into the first writable stylesheet. Each
  declaration is patched into the rule that already exists for its selector — a new
  token joins the file's own `:root`, an edited one changes in place, a removed one
  leaves (or gets its authored value back). Only what has no rule to go into — a class
  the file never defined, at-rules — is appended, inside a marked block so the next save
  replaces it rather than adding another. With the page as the destination, the page's
  own `<style>` rules take them the same way. Change the destination in the Files step.

**Edits are replayed against each file's own text.** This matters more than it
sounds. Reading a stylesheet back out of the CSSOM gives you the browser's
re-serialization — `#fff` rewritten as `rgb(255, 255, 255)`, `margin: 0` as
`margin: 0px`, every comment gone, every line break the author chose replaced. Writing
that back would reformat a file nobody asked to reformat and bury the one changed line
in a whole-file diff. So the change is applied to the original text instead, and every
byte outside the edited declaration is left where it was.

**Writing sets the baseline.** The count resets, the undo stack does not. See
[The workflow](#the-workflow).

### The CSS panel, written and described differently

Editing a stylesheet in the **Code → CSS** tab hands over a whole buffer, because that
is what you typed. That makes it the right thing to write — the file ends up as the text
you wrote, byte for byte — and the wrong thing to put in a prompt. "Replace the entire
contents of `theme.css`" says nothing about what changed and gives a reader no way to
check the result.

So the prompt gets the difference instead. The two versions are compared structurally,
not by line, and only what changed is described:

```markdown
1. Change `border-radius` on the `.card` rule in `theme.css` from `12px` to `999px`.
2. Add `letter-spacing: -0.01em` to the `.hero` rule in `theme.css`.
3. Remove `float` from the `.sidebar` rule in `theme.css` inside `@media print`. It was `left`.
```

Reformatting, reordering declarations within a rule, and rewriting comments produce no
steps at all, because none of them change what the stylesheet does. A rewrite too large
to read as a list of declarations falls back to replacing the file, at which point that
really is the clearest instruction.

External scripts are still described as whole-file replacements. JavaScript has no
structure this can exploit the way CSS does, and guessing at which part of a rewritten
function is "the change" would be worse than saying plainly that the file was replaced.

### A page opened straight from disk

Double-click an HTML file and the browser gives every file its own opaque origin. A
stylesheet sitting next to the page cannot be read through the CSSOM, and a script next
to it cannot be fetched, so the Code panel says so:

> This sheet is served from another origin, so the browser will not let the page read it.

Technically accurate and, on its own, a dead end. Connecting the folder resolves it,
because the file can then be read from disk — so the offer to connect appears **in the
panel showing the error**, next to the file it will unlock. Opening the picker needs a
click, and that is the only place the click can sensibly come from while you are looking
at the file in question.

Once connected, those files are read from disk and written back on save. One thing stays
impossible: a **live preview** of a stylesheet the browser refuses to expose. The preview
needs the CSSOM and that is exactly what is being withheld, so the panel says the edit
will not appear on screen but will reach the file. Editing that same rule through the
Styles panel's cascade inspector is unaffected, since that never needed the sheet's text.

Reading from disk rather than over the network is the default even when the network
would work. A dev server can hand back a transformed copy of a file, and whatever is in
the buffer is what gets written back — so starting from a transformed copy would mean
writing one over your source.

### What still will not be written

Named in the Files step rather than swallowed, and still carried by the generated
prompt:

- **Genuinely cross-origin stylesheets and scripts.** Something on a CDN is not in your
  project, and no folder will make it reachable.
- **Anything outside the folder you handed over.** Pick a higher folder if you meant
  to include it.
- **An edit whose rule is no longer in the file**, because the file changed since the
  session started. *Recheck* re-reads and usually resolves it.
- **Content the page's own code renders.** It is not in the HTML file, or the page
  rewrites it after loading, so an edit there is either not saved or not kept.

### "rendered" and "rendered?"

The label above the selected element says **rendered** when an edit there may not be
saved or may not survive being saved, and **rendered?** when that is possible but
unproven. Hover it for the reason. It comes from binding the page to its HTML file —
the same binding the save uses — plus what the editor saw happening:

| Reads | When |
| --- | --- |
| rendered | Built by the page's code (not in the file, or inside something that is not); text the page rewrote after loading; inside a shadow tree; from a component or template file named by the Vite plugin's marker; written by a script caught in the act; an edit the page already took back |
| rendered? | Attributes the page changed after loading; siblings the page added or removed, so which one in the file this is cannot be told for certain; text mirrored in an attribute |

When the file and line are known they are named in the tooltip. A framework
integration can say more — the expression that renders an element and the static
text inside it — by registering a resolver. For example, with a marker of your own
build's choosing:

```ts
import { registerOriginResolver } from 'html-editor-overlay';

registerOriginResolver((el) =>
  el.matches('[data-astro-expr]')
    ? { file: 'src/components/Card.astro', line: 12, expression: el.dataset.astroExpr, via: 'astro' }
    : null,
);
```

### Saving, once a project is connected

`save()` writes the files. The dialog's primary button says so — it reads
**Write 3 files** rather than *Save changes*, because there should be no ambiguity
about what pressing it does.

A connected project takes precedence over an `onSave` handler. Two things have claimed
to own persistence, and the more specific one is the folder you picked during this
session rather than the option the page was configured with. Disconnect in the Files
step to put `onSave` back in charge.

With the dev-server path, writing the page's HTML makes Vite reload it — the files are
on disk before that happens, and the toast says it is coming.

If the dev server goes away mid-session — stopped, crashed, or restarted — the save
dialog says so and disables writing until it is back. Your edits stay on the page, so
keep it open: Vite will try to reload once the server returns, and the browser will ask
first because there are unsaved changes, so choose to stay. Then press **Reconnect**. A
restarted server has a new token, and Reconnect picks it up without a reload.
Reconnect is also what replaces Disconnect afterwards, on any page the plugin set up, so
handing the server back is never one-way.

### From code

```ts
// Opens the picker, so it needs a user gesture. False means cancelled, not failed.
await api.connectProject();
api.getProject();          // { kind: 'directory' | 'server', label: string, lost?: true } | null
await api.previewWrites();  // { writes: [...], unwritable: [...] } — reads, writes nothing
await api.save();           // writes the files
await api.disconnectProject();
```

`FileHost` is exported, and the two built-in transports are not the only ones that
make sense. A project with its own idea of where files live can implement the
interface and hand it over:

```ts
import type { FileHost } from 'html-editor-overlay';

const host: FileHost = {
  kind: 'server',
  label: 'my project',
  resolve: (url) => new URL(url).pathname.slice(1),
  read: (path) => fetch(`/api/file/${path}`).then((r) => (r.ok ? r.text() : null)),
  write: (path, text) => fetch(`/api/file/${path}`, { method: 'PUT', body: text }),
  ensureWritable: async () => true,
  release: async () => {},
};

await api.engine.attachProject(host);
```

### The dev-server endpoint, and why it is safe to run

A dev server that writes arbitrary files deserves scrutiny, so here is exactly what
guards it:

- **A token.** Generated at every server start and inlined into the overlay's
  bootstrap module — a same-origin ES module, which is somewhere another origin cannot
  read from. After a restart the page gets the new one the same way, by re-importing a
  sibling virtual module that holds only the endpoint and token. Every request carries
  it as `x-heo-token`. Requiring it in a header rather
  than the URL also makes such a request non-simple, so a cross-origin attempt is
  stopped by a preflight that is never answered.
- **Confined to the Vite root.** Paths that climb out, and absolute paths, are refused
  rather than resolved.
- **An extension allowlist.** Markup, styles, scripts and a few siblings. `.env`,
  lockfiles, certificates and anything without an extension are refused.
  `node_modules` and `.git` are refused outright.
- **Off when the server is not local.** `vite --host` puts the dev server on every
  interface, which is a different proposition from localhost, so writing is disabled
  and says so in the log. `allowRemote: true` is how you opt back in.
- **No CORS headers, ever.** Another origin may manage to send a request; it will
  never read the answer.

`test/fs-endpoint.test.mjs` asserts each of these against a real dev server.

---

## AI edits

Put a key in `.env`, select an element, press the **AI** button beside it, and describe
the change. Providers are configured under **Settings** (the gear in the toolbar). There is no configuration step — [the plugin finds the key
itself](#where-the-api-key-goes).

The model does not touch the page. It is sent the element's code — its markup, and a
`<style>` block with the rules that style it, at every width and in every state — and
returns the same code with the change made. The editor compares the reply with what it
sent and turns each difference into an edit: an attribute, a class, an inline style, the
element's contents, a declaration of one exact rule (the `:hover` one, the one inside
`@media (max-width: 767px)`), or a new rule. Anything the reply leaves out is removed.
Each edit is checked against the live page before it is applied — the sanitiser, the
declaration checks, and that a new rule's selector reaches the element you selected and
nothing outside it — and the whole run collapses into **one undo**. **Sent to the model**,
under the run's transcript, shows the request exactly as it went.

What it may see and change is chosen per request, with the switches under the prompt:
**Classes** (rules on the element's own classes) and **CSS rules** (the other rules that
style it) put those rules in the style block and make them editable; **Parent** adds the
container and its styles as context only, never changed. A rule shared with other
elements is marked as such for the model, and an edit to it is flagged in the transcript.
It cannot reach the editor's own chrome — a selector matching an overlay node is refused,
which `test/ai-scope.html` asserts rather than assumes.

### Where the API key goes

**In `.env`. There is nothing to configure.**

```ini
# .env
ANTHROPIC_API_KEY=sk-ant-…
```

```ts
// vite.config.ts — unchanged
plugins: [editorOverlay()]
```

Restart the dev server and the provider is in the editor, named, with a model already
filled in. The plugin reads the environment itself: `.env` through Vite's own loader,
plus anything already exported in your shell. The key stays on the server, so the page
is told which providers exist and never where they are or what the credential is.

The startup log says what it found and where, because reading the ambient environment
means a key exported months ago for something else can turn this on:

```
[html-editor-overlay] AI is on, and the key stays here. Provider: Anthropic (ANTHROPIC_API_KEY)
```

#### Providers that need only a key

The host and the API dialect are facts about the provider, so the variable name is all
it takes — and these are the names every other SDK already uses, so one you have works
as it is. Set as many as you like; they all appear in the list and the first is the
default.

```ini
ANTHROPIC_API_KEY=      OPENAI_API_KEY=         GEMINI_API_KEY=
GROQ_API_KEY=           MISTRAL_API_KEY=        DEEPSEEK_API_KEY=
XAI_API_KEY=            OPENROUTER_API_KEY=     TOGETHER_API_KEY=
CEREBRAS_API_KEY=       FIREWORKS_API_KEY=      PERPLEXITY_API_KEY=
```

#### Any number of OpenAI-compatible endpoints

For gateways, self-hosted servers, or a work key beside a personal one. Pick any
`NAME` — the group is what ties the variables together, so there is no limit on how
many you add:

```ini
HEO_AI_WORK_API_KEY=sk-…
HEO_AI_WORK_BASE_URL=https://gateway.internal/v1
HEO_AI_WORK_LABEL=Work gateway               # optional
HEO_AI_WORK_MODELS=llama-3.3-70b,qwen-2.5    # optional, enforced server-side

HEO_AI_OLLAMA_API_KEY=not-needed-but-required
HEO_AI_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
```

| Suffix | |
| --- | --- |
| `_API_KEY` | Required. |
| `_BASE_URL` | Required. There is no default host for an endpoint nobody named, and guessing one would send a private gateway's key to `api.openai.com`. |
| `_MODEL` | What the model field starts with. |
| `_MODELS` | Comma-separated allow-list, enforced on the server. The first becomes the default model. |
| `_LABEL` | The name shown in the editor. Defaults to the group name. |
| `_PROVIDER` | `openai`, `anthropic`, `google` or `openai-compatible`. Defaults to the last. |

The same suffixes override a provider from the list above, using its own name —
`HEO_AI_ANTHROPIC_MODEL=claude-opus-4-5`. One convention, not two.

Named groups come before ambient keys in the list, so the deliberate one is the
default. A group with a key but no base URL is named in the log and left out of the
editor rather than offered and then failing on first use.

#### When the environment is not where the key lives

For a secret manager or anything Vite's env loader cannot see, configure providers
explicitly. `ai: false` turns environment reading off entirely.

```ts
editorOverlay({
  ai: {
    env: false,
    providers: [
      { label: 'Anthropic', provider: 'anthropic', apiKey: await fromVault('anthropic') },
    ],
  },
})
```

Whichever route it arrives by, press **Test** in the settings panel to confirm it. That
sends a real request and succeeds only on a reply the editor could use, because a
reachable host with a model name that does not exist is the most common
misconfiguration by a distance and a ping would call it healthy.

**Settings** is a draft until you press **Save settings**: adding, editing, promoting and
deleting providers, typing or forgetting a key, and the editing options all wait for it, and
**Cancel** (or Escape) throws them away, asking first if anything changed. **Test** uses the
provider as drafted, including a key typed but not saved yet, which is lent to the request in
memory and dropped afterwards. Saving checks every provider, and opens the first incomplete one
at the field that needs filling.

### Why the key is on the server

An API key in the browser is readable by every script sharing that page's JavaScript
realm, and this overlay mounts *into* pages it does not control. Nothing done in the
browser fixes that. Encrypting the key at rest only hides it from something that could
not run code, which in a browser is nothing — and a lock icon over a key that is still
readable is worse than no icon, because it invites pasting a production key.

So there are three ways to connect a model, and only the first is secure:

| Tier | How | What it costs you |
| --- | --- | --- |
| **Dev server** | The plugin's `ai` option, key in `.env` | Needs the Vite plugin. The page cannot read the key or name the destination. |
| **Local model** | Ollama or similar on `127.0.0.1` | No key exists, so there is nothing to leak. Needs a model running locally. |
| **In-page key** | Typed into the settings panel | **The page can read it.** Use a scoped, revocable, spend-capped key. |

The in-page tier holds the key in `sessionStorage`, which survives a dev-server reload
and dies with the tab, and the field is a password input with
`autocomplete="current-password"` so your browser's password manager is the intended
place for it. Persisting to `localStorage` is offered only on a loopback origin, and
refused elsewhere with a sentence explaining why rather than silently downgraded.

A key is never written into a design-system document or seed. Provider settings travel
— transport, model, system prompt, scope — through an allow-list applied on export
*and* on import, so a field added later cannot start travelling by accident. An
imported provider arrives reading **Needs a key**, and the seed's counts line says how
many came with it:

```
25 tokens · 55 classes · 83 rules · 0 blocks · 2 AI sets
```

`test/ai-keys.html` asserts the key is absent from the seed, the exported JSON, the
live markup and the change records, using a key generated at runtime so any occurrence
of it is a real leak.

---

## Keyboard shortcuts

`Mod` is ⌘ on macOS, Ctrl elsewhere. The canonical list lives in
`src/core/keymap.ts` as the exported `SHORTCUTS` array.

| Keys | Action |
| --- | --- |
| `Mod+E` | Toggle edit mode |
| Click | Select an element |
| Second click / `Enter` | Edit text, caret where you clicked |
| `↑` / `↓` | Previous / next sibling |
| `←` / `→` | Parent / first child |
| `Alt+↑` / `Alt+↓` | Parent / child |
| `Shift+↑` / `Shift+↓` | Move the element up / down |
| `Shift+←` / `Shift+→` | Move out of / into a container |
| `Mod+D` | Duplicate (every selected element) |
| `Mod+C` / `Mod+X` / `Mod+V` | Copy / cut the selected elements / paste them after the selection |
| `Shift+Mod+R` | Paste to replace the selection |
| `Delete` | Delete |
| `Mod+Z` / `Shift+Mod+Z` | Undo / redo |
| `Mod+S` | Review and save changes |
| `S T E B P M H` | Styles, Tokens, Tree, Library, Props, Media, HTML |
| `Escape` | Close the topmost thing, then deselect, then leave edit mode |
| `Escape` while editing text | Finish the edit and keep it; `Mod+Z` takes it back |

Inside a value field, `↑` / `↓` step the number, `Shift` makes it ×10 and `Alt`
×0.1. Dragging a field's label scrubs it, and clicking the unit chip cycles units.
Typing filters the token list by name — `cre` finds `--cream` — and `Enter` takes
the highlighted match unless what you typed is already a valid value, in which case
it is kept as a literal. A bare number offers unit completions. The whole trailing
strip of the field opens the list.

---

## Panels

One dock, eight tabs, resizable by its left edge.

**Styles** — the header lists the element's classes (× takes one off, `+` finds or
creates one), and a preview bar re-evaluates the page's media queries at a phone,
tablet, laptop or desktop width without resizing the window; **Actual** shows the page
as it is on this screen, every size and state included. **Effective styles** lists what
the element renders with after the cascade, one row per property, with a dot that opens
the full cascade (winner first, losers struck through, other sizes and states below).
States, pseudo-elements and the picked size each get their own group. **Sources**
comes next: the inline style, each class (with its states, pseudo-elements and media
variants under a size strip) and every other rule reaching the element, as cards you
edit in place — editing a card changes the class or rule itself, for every element
using it. An edit made on the element whose value depends on the viewport asks, after
you enter it, where it should stay: this element at this size (an automatic class),
this element at every size (inline), or the rule or class at that size. Below that is
the task-oriented form (Layout, Typography, Spacing, …), on the same rows. Spacing uses a box
diagram where every side scrubs, and a double-click on a side opens the same
token-aware field used elsewhere so a side can take `var(--space-lg)` or a
different unit. Edits write the individual longhand, never a shorthand that would
reset sides you never touched.

**Tokens** — tokens the selected component uses come first, then the full palette
by group, then the class registry, then import/export. Token edits are written into
the chosen stylesheet's existing `:root` so everything referencing them updates immediately, and they
are undoable like any other change. "Extract class" opens a review step: rename the class, untick the
declarations that do not belong in every use, and see the resulting rule before
anything is committed. What the class absorbs is removed from the element; what you
left behind stays.

"Share & import" at the bottom of the panel carries the whole system to another
page as a single string — see [Design system seeds](#design-system-seeds) — with the
JSON file still there for when the document belongs in the repository.

The name field is an autocomplete over the project's classes, so a group of
declarations can go into a class that already exists rather than a new one. Naming
an existing class folds the declarations into it — everything it already held
survives, the incoming values win where they clash — and the dialog names every
value the merge would move, on every element wearing the class, before you commit.
Replace is the other answer, chosen deliberately rather than by accident.

Both operations run in reverse. In **Styles → Sources**, a class card offers
"Detach styles from class", which either copies the class under a new name (its states
and sizes included) and swaps it in here alone, or moves its base declarations onto the
element as inline styles and takes the class off — the exact inverse of extracting it,
dropping the rule too when nothing else was using it.

The dock is docked to the right edge by default and can be dragged anywhere by its
header; the button beside the close button sends it back to the edge.

**Tree** — a real expandable tree over the *flattened* DOM, so slots and shadow
roots read the way the page looks. The path to the selection expands and scrolls
itself into view; the filter turns it into a flat search when you know what you
want but not where it is.

**Library** — containers (flex row, stack, flex grid, CSS grid, masonry, centered
page, sidebar, cluster) and components (card, button, callout, image, stat,
heading, divider, ornamental divider, list). Blocks
with props open a form first,
so what lands on the page is already configured. The author form at the bottom
takes HTML and CSS — a block is static markup plus optional styles — and every block,
presets included, can be opened back into that form to be renamed, inspected and changed.
See [Block CSS](#block-css) for how a block's styles are scoped.

The `+` affordances on a selected element open the same catalogue plus the HTML
primitives — see [Inserting HTML elements](#inserting-html-elements).

**Props** — for a custom element, the class's declared reactive properties, read
from Lit's `elementProperties` or `observedAttributes` with their types. For
everything else, the attributes that actually matter for that tag, plus the
accessibility attributes with a specific note rather than generic advice.

**Media** — object-fit shown as five live previews of the actual image, because
`cover` versus `contain` is only obvious on the real asset. Object-position is a
nine-point grid. Plus source, alt text, srcset, ratio presets and rendering.

**Code** — the page's source, as three tabs over one subject instead of three
separate tools. **HTML** is a syntax-highlighted editor: with an element selected
it edits that element's markup, whole-element or contents-only; with nothing
selected it shows the entire document, doctype to `</html>`, and applying reconciles
the live page in one undoable step that saves as a patch — the overlay, the design-system stylesheets and
`data-heo-edit` are all preserved through it rather than left to what the buffer
happens to contain. **CSS** lists every stylesheet the page loads and edits it
through the CSSOM, so the preview is live and undoable; a linked sheet opens as the
file's own text rather than the browser's re-serialization of it, which is what makes
applying one a real diff instead of a reformat. **JS** lists every script and lets you
edit its source; since a script has already run, applying records the change without
re-executing it, and **Run** is the separate, explicit way to do that. All three share one expand button:
the fullscreen view keeps whichever language you were on and lets you switch
between them without losing your place. The buffer is validated as you type and
says exactly what is wrong; applying is explicit, and HTML goes through the same
sanitizer as every other insertion.

**SEO** — the document head as a form instead of markup, because a `<head>` is a
dozen tags in three notations for four things anyone actually cares about. Editing
the description or the Open Graph image updates a live preview of how the page will
look as a search result and as a shared link, resolved through the same fallback
chain the platforms use — so an empty `og:title` shows as "falls back to the page
title" rather than as a blank field with no explanation.

---

## `mount()` options

Every option is optional. The scalar ones can also be set as
[script tag attributes](#script-tag-attributes), with no JavaScript at all; the
callbacks and the inline seed arrays are the reason this form exists.

```ts
import { mount } from 'html-editor-overlay';

const api = mount({
  startInEditMode: false,          // start with edit mode already on
  fileName: 'edited-page.html',    // suggested name when exporting HTML
  theme: 'dark',                   // 'dark' (default) | 'light'
  accent: '#6366f1',               // accent colour of the overlay chrome
  toggleShortcut: 'mod+e',         // shortcut that toggles edit mode
  container: document.body,        // where the overlay host is attached

  presets: true,                   // include the built-in blocks
  blocks: [],                      // extra blocks, array or JSON string
  tokens: [],                      // seed tokens, merged with scanned ones
  classes: [],                     // seed classes
  designSystem: undefined,         // or load all three at once, as a document
  seed: undefined,                 // …or all three as one string: 'heo1z.…'

  onSave(payload) {                // return false to signal failure
    // { prompt, records, designSystem, html, fileName }
  },
  onChange(records) {              // fires on every committed change
  },

  // Set by the Vite plugin, not usually by hand. A dev-server endpoint that can
  // read and write the project's files, plus the token every request carries.
  sourceEndpoint: undefined,       // e.g. '/__heo/fs'
  sourceToken: undefined,
  renewSourceAccess: undefined,    // () => Promise<{ sourceEndpoint, sourceToken } | null>, for Reconnect after a restart
});
```

Tokens already declared in the page's stylesheets are discovered automatically,
so `tokens` is only for values that do not exist in CSS yet.

`sourceEndpoint` is the only option that lets the overlay write your source without
someone clicking a picker, which is why it is normally the plugin's job rather than
yours. See [Writing to files](#writing-to-files) for the endpoint's contract and the
reasoning behind the token.

Calling `mount()` twice returns the existing instance rather than stacking
overlays.

---

## The returned API

Also available as `window.HtmlEditorOverlay` (`mount`, `unmount`, `configure`,
`getInstance`, `version`).

```ts
api.version;                       // '2.0.0'
api.getState();                    // { editing, dirty, selected, canUndo, changes, … }

api.setEditing(true);
api.toggleEditing();
api.select(document.querySelector('.card'));
api.openPanel('styles');           // styles|tokens|tree|library|props|media|code|seo
api.closePanel();

api.undo();
api.redo();
api.reset();                       // revert every change, newest first

await api.save();                  // write the files, or run onSave, or copy the prompt
api.getPrompt();                   // the prompt save() would hand over
api.getChanges();                  // the structured change records
api.exportHTML();                  // page serialized, every trace of the editor removed
                                   // (design system CSS stays; edit-mode CSS does not)

// Writing to files. See that section for what each one means.
await api.connectProject();        // opens the folder picker; needs a user gesture
api.getProject();                  // { kind, label } | null
await api.previewWrites();         // which files a save would write, writing none
await api.disconnectProject();

api.exportDesignSystem();          // a DesignSystemDocument
await api.exportSeed();            // the same thing as one string: 'heo1z.…'
await api.importDesignSystem(x);   // a seed, a document, or either as text
await api.whenReady();             // once a seed given at mount time has landed


api.configure({ accent: '#e11d48' });
api.unmount();
api.engine;                        // escape hatch, not covered by semver
```

`unmount()` removes the overlay host, every listener and observer, and all the
stylesheets it generated. Edits already made to the page **stay** — the overlay is
not a preview layer. Call `api.reset()` first if you want the page back as it was.

---

## Vite plugin options

```ts
editorOverlay({
  apply: 'serve',        // 'serve' (default) | 'build' | 'both'
  markHTML: true,        // stamp data-heo-src on HTML files
  markTemplates: true,   // stamp inside tagged template literals
  templateTags: ['html', 'svg'],
  inject: true,          // add the overlay script to HTML entry points
  filter: (id) => true,  // extra per-module filter

  write: true,           // let the editor write this project's files
  allowRemote: false,    // …even when the dev server is not on localhost

  // AI needs nothing here. Providers come from .env — see AI edits.
  // ai: false,                          // …unless you want none read from the environment
  // ai: { env: false, providers: [ … ] } // …or they come from a secret manager

  // Forwarded to mount()
  startInEditMode: false,
  theme: 'dark',
  accent: '#4f46e5',
  toggleShortcut: 'mod+e',

  // The design system every page starts from. Four forms accepted:
  designSystem: './design-system.json',  // a path, read at config time
  // designSystem: 'heo1z.ZZDBasMwEER…',  // a seed string
  // designSystem: '{"name":"…"}',        // JSON text
  // designSystem: { name: '…', … },      // a document
});
```

`apply` defaults to `'serve'` deliberately: shipping a visual editor to
production is rarely intended, and the markers add weight to every element.

`write` defaults to `true`, because a visual editor in a dev server that cannot save
is half a tool, and because the plugin only runs while serving anyway. It is still a
real capability, so it announces itself in the startup log rather than waiting to be
discovered:

```
[html-editor-overlay] editing writes to /Users/you/project (set write: false to turn this off)
```

`allowRemote` defaults to `false`. `vite --host` puts the dev server on every
interface, and a file-writing endpoint on a shared network is a different proposition
from one on localhost — the token still guards it, but a mistake stops being confined
to your own machine. Bind to a non-loopback address without this and writing turns
itself off with a warning. The full set of guards is in
[Writing to files](#writing-to-files).

`ai` exists to be left out. Providers come from the environment by default, so a key in
`.env` is the entire setup and there is nothing to keep in sync between a config file and
a credential store. It is also the only option here that is a security property rather
than a preference: the page sends a prompt and gets a stream back, and it cannot name the
destination, choose the dialect or read the credential, because none of those crosses the
boundary. What the page may choose is which of the configured providers to spend, by an id
the server issued — a handle into a server-side table, not a description of anything.
Requests are refused with the same token and same-origin checks as file writes, and a
`models` list is enforced per provider. See [AI edits](#ai-edits) for the variable names
and for why in-browser keys are offered but not recommended.

A `designSystem` path is read from disk when the config resolves and inlined into
the bootstrap module, so the browser makes no request and no page is ever mounted
but not yet themed. A missing or unreadable file fails the build rather than
quietly serving pages without their vocabulary. Relative paths resolve against the
Vite root.

The instrumentation is careful about two things. Positions are measured against
the **original** source before any attribute is inserted, and insertions are
applied in **descending offset order**, so earlier offsets are never shifted by a
later edit. Inside template literals, `${…}` regions are blanked to equal-length
whitespace before scanning, which keeps offsets valid while hiding interpolated
`>` characters and nested templates from the tag scanner.

---

## Design system format

Plain JSON with no cross-references, so it stays diffable and hand-editable.
Export from the Tokens panel or via `api.exportDesignSystem()`.

```json
{
  "$schema": "https://html-editor-overlay.dev/schema/design-system-1.json",
  "name": "Northwind",
  "version": 1,
  "createdAt": "2026-08-18T12:00:00.000Z",
  "tokens": [
    { "name": "accent", "value": "#4f46e5", "group": "color", "origin": "stylesheet" },
    { "name": "space-lg", "value": "24px", "group": "space", "origin": "user" }
  ],
  "classes": [
    {
      "name": "card-featured",
      "declarations": { "padding": "var(--space-xl)", "border-color": "var(--accent)" },
      "origin": "user"
    }
  ],
  "blocks": []
}
```

Token `group` is one of `color`, `space`, `size`, `radius`, `shadow`, `font`,
`border`, `motion`, `other`. It is inferred from the value first and the name
second, because names are ambiguous in ways values are not: `--text-lg: 20px` is
typography while `--text-muted: #667085` is a colour.

`origin` records provenance — `stylesheet` for tokens found in the page, `user`
for ones created in a session, `imported` for ones from a file. Only non-
`stylesheet` entries are emitted as CSS, so the generated sheet stays a minimal
diff rather than a copy of your theme.

Import merges without overwriting existing entries unless you ask it to.

A document may also carry `"settings"`, the editor preferences that belong to a page — today
only `{ "splitDoubleBreaks": true }`. Only values that differ from the defaults are written, and
importing a document without them leaves the current settings alone. The seed the editor writes
into a page on save carries them beside the block library.

---

## Design system seeds

A file is the right thing to keep in a repository and the wrong thing to move
between pages: it has to be hosted somewhere the other page can reach, behind a URL
that resolves, behind a fetch that can fail. The common request is smaller than
that — *give this page the same tokens, classes and components as that one* — and a
**seed** is the answer to it. The whole document, compacted and compressed, as one
URL-safe string:

```
heo1z.ZZDBasMwEER_RUyvSotDLxVpIN_QY5PD2tq6wrJWSHJIMf73ItcphV6HnZk3OyPQyDB4Y7Zs1UeSUVFQVEpy…
```

Get one from **Tokens → Share & import**, or from `await api.exportSeed()`. The
panel counts what is in it, shows its size, and hands over the exact line to paste
for each integration — a script tag, a seed block, a Vite config, or a `mount()`
call — because knowing the string is only half of knowing where it goes. Paste one
back into the same panel to load it; a seed and raw JSON go through the same door.

Four places accept one:

```html
<!-- 1. A script tag attribute -->
<script src="./html-editor-overlay.iife.js" data-heo data-seed="heo1z.ZZDBas…"></script>

<!-- 2. A block of its own, for a seed too long to read in an attribute -->
<script type="application/heo-seed">heo1z.ZZDBas…</script>
<script src="./html-editor-overlay.iife.js" data-heo></script>
```

```ts
// 3. The Vite plugin, for every page the dev server builds
editorOverlay({ designSystem: 'heo1z.ZZDBas…' });

// 4. mount(), for an app that mounts the overlay itself
mount({ seed: 'heo1z.ZZDBas…' });
```

### The format

`heo1` + a codec letter + `.` + base64url. The version leads so the prefix can be
matched before anything is decoded, and so a future format is a different prefix
rather than a guess.

| Prefix | Payload |
| --- | --- |
| `heo1z.` | raw DEFLATE of the JSON, then base64url |
| `heo1p.` | base64url of the JSON, for platforms without `CompressionStream` |

base64url — no `+`, `/` or `=` — so a seed survives an HTML attribute, a query
parameter and a JSON literal with no escaping, and stays one double-clickable word
in an editor. Raw DEFLATE rather than gzip because the prefix already says what the
envelope would.

Three things come off the document on the way in, which is both smaller and more
correct. `$schema` and `createdAt` are rebuilt on import. Labels that match what
the receiving page would generate from the name anyway are noise. And `origin` is
about where data came from in *your* session, not the importing page's — dropping
it means a token read from your stylesheet arrives as one the overlay owns, so the
receiving page emits it as real CSS. A seed has to stand on its own; the page taking
it may not have the stylesheet the tokens were read from. Library presets are left
out too, since every instance rebuilds those.

Compression does most of the work — a system of 20 tokens and 7 classes lands under
1 kB, roughly 80% smaller than the file it replaces — but a system carrying several
components will still run to a few thousand characters. That is what the seed block
is for, and the panel switches its recommendation once an attribute stops being
readable.

### Timing

A plain seed and a JSON document are applied while mounting, before the first
paint. A compressed one cannot be — the platform's inflate is stream-shaped — so it
lands on the next microtask. `api.whenReady()` resolves once every seed and remote
document handed to `mount()` has been applied, and is the thing to await instead of
a delay:

```ts
const api = mount({ seed: 'heo1z.ZZDBas…' });
await api.whenReady();
api.exportDesignSystem().tokens.length; // now populated
```

The same surface is reachable from the save dialog: **Design system** in its footer
steps into it, so the moment you finish a session is the moment you can carry the
system to the next page. Downloading the JSON file is a button inside that step.

---

## Inserting HTML elements

The `+` affordances on a selected element open a picker with two halves. The block
library leads, because an assembled pattern is the better answer more often than a
bare tag is. Below it sit the primitives — a paragraph, a heading, a list, a table,
a `<marquee>` — each with its tag and a line saying what it is for.

A switch at the top narrows to one or the other:

| Scope | Shows |
| --- | --- |
| **All** (default) | Blocks first, then the everyday tags, then one row revealing the rest. |
| **Blocks** | Only the Library. |
| **HTML** | Only the primitives, grouped: Text, Structure, Lists, Media, Interactive, Forms, Code & data, Old web. |

In **All** and **Blocks** the list also offers `Create "<query>"` (or `Create a block`
with nothing typed), the same offer the Library search makes, and it leads when nothing
matched, so Enter creates. It opens the New block dialog seeded with the query, and the
saved block is inserted at the `+` position; Cancel inserts nothing. It is not offered
in the HTML scope or when turning an element into a block.

Search spans both halves and ranks by how directly you named the thing: an exact
tag wins outright, then a tag that starts with what you typed, then labels, then
anything mentioning it. That ordering is what makes typing `p` insert a paragraph
rather than the six blocks whose descriptions happen to contain the letter — and
when a query names a tag exactly, the primitives move above the blocks for that
search only.

Everything about the insertion is the block path: the same command, the same undo
label, the same selection afterwards. Elements arrive with starter content and
`var(--token, fallback)` values, so an inserted `<section>` adopts the page's design
language and an inserted `<div>` is visible rather than a zero-height nothing.
`<details>` and `<dialog>` come in open, and `<table>` comes with a full skeleton,
because the alternative in each case is an insert that looks like it did nothing.

Nothing here is filtered by a tag allowlist, which is why `<marquee>`, `<blink>` and
`<center>` are on offer under **Old web** — deprecated, labelled as such, and still
one click away. The primitives deliberately stay out of the block library, so the
Library panel, the quick menu's wrap list and every exported seed keep to the
curated set.

### Turning an element into a block

**Turn into ›**, first in the element's handle menu, opens the same picker to *replace* the
element while keeping what it says. Its content is read as pieces — headings, paragraphs, list
items, links, images, loose text — and each piece goes to the block's place of the same tag, then
of the same kind (a heading to the heading, a link to the link), then by order:

- Where the block declares a prop for a place, the text becomes that prop's value, and a link's
  address goes into the prop for its `href`. The result is a real instance of the block: its
  Props panel shows the carried text.
- Markup inside a sentence — a bold word, a link — comes along.
- Content with no place of its own is added beside a place of the same kind (a fourth list item
  into a three-item list), or joined to the last place that took text.
- A block with nowhere for content, or a plain box like **Div**, takes the old content whole.
- Turning one run of text into another, such as `<p>` into **Heading 2**, keeps its `id`, `class`
  and `style`.
- Places nothing was matched to keep the block's own text.

It is one undo step. A block that cannot sit where the element is — a card inside a paragraph —
is refused with the reason, and if something had nowhere to go at all (into a **Divider**, say)
the confirmation says so.

---

## Modal behaviour

Every modal in the overlay — the save dialog, the extract dialog, the code
workspace and an expanded code editor — traps focus and locks page scrolling for as
long as it is open:

- Focus moves into the dialog when it opens, to the field that matters rather than
  to the close button, and returns to whatever had it when the dialog closes.
- Tab and Shift+Tab cycle within the dialog. They cannot reach the panels behind
  the backdrop, and they cannot reach the page.
- The page stops scrolling, with the scrollbar's width compensated so nothing
  shifts. This is an attribute on `<html>` plus a rule in the overlay's own
  stylesheet, so a page exported while a dialog is open carries neither.
- Escape closes the topmost dialog. Dialogs stack: expanding a code editor inside
  the extract dialog is two deep, and closing the inner one hands control back to
  the outer one rather than to the page.

Real `<dialog>` elements opened with `showModal()` keep the platform's own focus
trap; they join the stack only for the scroll lock, since the platform does not
stop the page scrolling behind them.

---

## Forms and errors

Every form in the overlay — dialogs, panel forms, the add-a-property and add-a-class
fields, the code panels' Apply — reports problems the same way:

- A required field says so in its label: **Name (required)**.
- An error appears directly below the field it is about, and nowhere else: not in a
  footer, not in a toast.
- Submit buttons are never disabled to signal a problem. Pressing one checks the form,
  reveals the next field with a problem and moves focus into it — one field per press,
  so pressing again moves on to the next.
- With several problems at once, one is shown at a time: leaving a field that shows an
  error reveals the next one.
- The message is announced as it appears (`role="alert"`), and the field points at it
  with `aria-invalid`, `aria-describedby` and `aria-errormessage`, so it is read again
  whenever the field has focus. Editing the field updates or clears it.

The mechanism is `src/ui/form-errors.ts`: a controller per form, given a function from
the form's values to `{ field, message }` problems, plus a `field()` directive for each
input and `form.error(name)` below it. Checks the engine also makes — naming a block or a
class, pasting markup — live in `src/core/validation.ts`, so a caller of the public API
is refused exactly what the dialog points at. Problems only discoverable on submit go
through `form.fail(field, message)`.

---

## Authoring blocks

A block is a template plus optional prop declarations. `{{prop}}` placeholders
are filled with sanitized values at insert time.

```ts
mount({
  blocks: [
    {
      id: 'promo-banner',
      name: 'Promo banner',
      kind: 'component',              // 'component' | 'container'
      category: 'Marketing',
      icon: 'callout',
      description: 'Full-width banner with a heading and one action.',
      props: {
        heading: { type: 'text', label: 'Heading', default: 'Announcement' },
        href: { type: 'url', label: 'Action URL', default: '#' },
        background: { type: 'token', tokenGroup: 'color', default: 'var(--accent-soft)' },
      },
      html: `<section style="padding:var(--space-lg, 24px);background:{{background}}">
        <h2 style="margin:0">{{heading}}</h2>
        <a class="button" href="{{href}}">Read more</a>
      </section>`,
    },
  ],
});
```

Prop types: `text`, `number`, `color`, `select`, `url`, `boolean`, `token`. A
`token` prop reuses the style editor's suggestion ordering, so blocks insert with
the project's own values rather than the preset defaults.

The same works from the page: select an element, choose **Save as a reusable block** from its
menu, and replace the parts that should change per copy with `{{name}}` in the HTML. The dialog
lists the props it finds as you type, then gives each one a step of its own: the **name in the
markup** (letters, digits, `-` or `_`, no spaces; renaming rewrites every placeholder), a
**label** the insert form shows, a type, a default and a description. An unusable name is
flagged under its field with a suggested fix — `Card title` → `cardTitle`.

**The `var(--token, fallback)` convention** is what makes the built-in presets
feel native anywhere. When the host page defines a matching token the block
adopts the project's design language on insert; when it does not, the fallback
keeps the block looking right. Follow it in your own blocks.

### Block CSS

A block's CSS applies only inside its instances. A selector such as `p` matches the block's
own top-level element(s) and everything in them, and class selectors are scoped too; use the
Paste CSS **global class** destination for a class meant for the whole page.

Declarations written without a selector (`background-color: blue;`) are defaults for the
block's top-level element(s), every one of them in a block with several; a rule that targets
the same element wins.

Block CSS outranks page and design-system rules up to one ID; to override it on one instance
use the Styles panel (inline), across all instances edit the block's CSS.

A block's rules reach the outer element of a block placed inside it, never what is inside that
block. An instance of the same block nested inside a foreign block inside it is not styled (a
limitation of selector-only scoping).

`@media`, `@supports`, `@container` and `@layer` are scoped; `@keyframes` and `@font-face`
names are global; block CSS inside `@layer` loses to unlayered page CSS. `@import`,
`@namespace` and `@charset` are dropped — put imports in the page's own stylesheet.

When the design system is saved to a linked stylesheet, removing a declaration from a block
shows only after the next save and reload.

The id `heo-block-scope` is reserved: an element carrying it would not receive block styles.

### Security

Everything the editor injects — library blocks, the HTML panel, imported design
systems — goes through one conservative allow-list sanitizer:
`<script>` never survives, `on*` handlers are stripped, and `javascript:` /
unsafe `data:` URLs are removed from every URL-bearing attribute. Markup is
parsed inside an inert `<template>` so nothing loads or runs before it is cleaned.

---

## Architecture

```
src/
├── core/                  headless: no Lit, no chrome
│   ├── editor.ts          EditorEngine — state, selection, structure, drag, save
│   ├── store.ts           Store + StoreController (Lit binding)
│   ├── history.ts         Command stack with coalescing
│   ├── mutations.ts       every edit, as a reversible Command
│   ├── dom.ts             flattened-tree traversal across shadow roots
│   ├── css.ts             property catalogue, cascade resolution, value parsing
│   ├── tokens.ts          TokenRegistry
│   ├── classes.ts         ClassRegistry
│   ├── library.ts         BlockLibrary + presets.ts
│   ├── props.ts           reactive-property and attribute introspection
│   ├── prompt.ts          change set → markdown instructions
│   ├── writeback.ts       change set → a reviewable set of file writes
│   ├── file-host.ts       one writable-file interface, two transports
│   ├── css-patch.ts       surgical edits to CSS text, comments intact
│   ├── keymap.ts          the whole keymap as a dispatch table
│   ├── drop-target.ts     drag hit-testing
│   └── design-system.ts   import, export, HTML serialization
├── ui/                    Lit components, a projection of core state
│   ├── overlay-root.ts    owns the theme, decides what chrome exists
│   ├── theme.ts           design tokens for the overlay itself
│   ├── chrome/            toolbar, selection layer, menus, dock, toasts, dialog
│   ├── controls/          value field, box editor, code editor, segmented
│   └── panels/            styles, tokens, tree, library, props, media, code
├── integrations/          instrument.ts + vite-plugin.ts
└── index.ts               mount / unmount / configure, the global
```

Three ideas hold it together.

**The core is headless.** Everything stateful lives in `EditorEngine`; the Lit
components are a pure projection of `store.value` plus calls back into engine
methods. That keeps the UI replaceable and the behaviour testable without a DOM
harness for every panel.

**Every edit is a `Command`, and every command is journaled.** A command carries a
semantic `ChangeRecord` for the save prompt, and `History` records the exact DOM
mutations its first application made. Undo and redo replay that journal rather than
the command's own callbacks, so they restore the exact nodes — including browser state
like form values — however later edits merged, split or moved them. Gestures that
mutate the page as they go (typing, dragging) are journaled for their whole duration.
The same journal is what the save writes into the HTML file.

**Traversal follows the flattened tree.** A slotted element's visual parent is the
`<slot>` that renders it, not its light-DOM parent. Ascent and descent are
symmetric, so walking up then down returns you where you started — which is what
makes selection, the tree panel and keyboard navigation agree with each other on a
page built from web components.

### Adding a panel

1. Add the id to `PanelId` in `src/core/types.ts`.
2. Create `src/ui/panels/<name>-panel.ts` extending `HeoElement`, with a
   `StoreController` selecting only the state it needs.
3. Register it in the `TABS` array and `#renderPanel` switch in
   `src/ui/chrome/dock.ts`, and in `TABS` in `src/ui/chrome/toolbar.ts`.
4. Optionally add a single-key shortcut to `PANEL_KEYS` in `src/core/keymap.ts`.

---

## Development

```sh
npm run dev            # demo fixture with the Vite plugin, port 5180
npm run typecheck      # tsc --noEmit
npm run build          # library + plugin + type declarations
npm run check          # build, then the whole browser suite (108 pages) — under 3 minutes
npm run check:fast     # typecheck, the node tests and 31 cheap pages — about 30 seconds
npm run check:changed  # only the pages the diff can reach; inner loop, never the gate
npm run check:map      # record which src/ files each page runs, for check:changed
node scripts/browser-check.mjs test/background-editor.html 150000 --only typing
                       # one section of a large page; reports partialRun, never a pass
npm run check:timing   # time every fixture one at a time, and say what is slow
npm run check:plugin   # verify source markers (needs `npm run dev` running)

npm run test:css         # CSS text patching
npm run test:instrument  # build-time source marking
npm run test:prompt      # the save prompt's format
npm run test:endpoint    # the dev-server file endpoint, against a real Vite server
npm run check:opaque     # a page opened from disk, with real opaque origins
npm run prompt           # print a sample prompt instead of asserting on it
```

`npm run dev` serves `demo/` through the real plugin, so it is the fastest way to try
anything by hand. For AI edits, `cp .env.example .env`, put a key in and restart — the
demo config says nothing about AI, because the plugin reads `.env` itself. See
[Where the API key goes](#where-the-api-key-goes). Without a key the editor runs
normally and the settings panel names the variables to set, which is the branch worth
leaving working: most of the editor has nothing to do with a model.

The `test:*` suites run outside the browser because none of their subjects needs one,
which is also what keeps "this module has no DOM dependencies" honest rather than
aspirational. The ones with no imports run under Node's `--experimental-strip-types`
directly; `scripts/run-node-test.mjs` covers the rest, because source files import each
other as `./thing.js` — the convention TypeScript's resolver expects and Node's does not —
so they are bundled through esbuild first.

`npm run check:plugin` covers the plugin path against a live dev server: source
markers on HTML and on Lit templates, the design system inlined at config time, and
the write endpoint being connected on mount. It builds a write plan and asserts it
names real project paths — without writing any of them, which is what makes it safe to
run against the demo.

Every fixture but one runs with `--allow-file-access-from-files`, which makes local files
share an origin so they can import the ES bundle and fetch their own assets. Setting
`HEO_FILE_ACCESS=strict` drops that flag, which is how the opaque-origin case gets tested
rather than assumed — a fixture doing so has to load the IIFE bundle through a classic
`<script src>`, since a module import would be blocked along with everything else.

`scripts/browser-check.mjs` drives headless Chrome over the DevTools protocol for **one**
page. It polls for a completion marker, reports the last step reached on timeout,
and interrupts a stuck renderer to print its call stack — which is how a
MutationObserver microtask loop got found during development. It also takes
screenshots:

```sh
node scripts/browser-check.mjs test/visual.html 25000 --shot /tmp/overlay.png
node scripts/browser-check.mjs "file://$PWD/test/visual.html?state=tokens" 25000 --shot /tmp/tokens.png
```

`scripts/check-all.mjs` runs the **suite**, and the difference is where the time went. One
browser-per-page cost about two seconds each in startup, which was a third of the total wall
time; the thirty-odd quick fixtures were spending roughly seventy percent of their time on it
rather than on testing. So the suite launches one browser per flag group — two, since the
`HEO_FILE_ACCESS=strict` pages need Chrome *without* `--allow-file-access-from-files` and a flag
is per-process — and gives each page its own browser context. The context is what makes running
six at a time safe: local files share an origin, the editor keeps a directory handle in
IndexedDB, and pages sharing that store would not be independent.

```sh
node scripts/check-all.mjs              # the whole suite
node scripts/check-all.mjs --fast       # the quick tier
node scripts/check-all.mjs --jobs 4     # cap the pages in flight
node scripts/check-all.mjs --serial     # one at a time
```

`scripts/fixtures.mjs` is the list, and the only place a fixture is registered. It carries each
page's timeout, whether it needs opaque origins, its measured weight (longest starts first, so no
long page is picked up last and becomes the run's tail) and whether it is in the quick tier. It
also names the pages under `test/` that report results but are deliberately *not* in the suite —
screenshot pages, mostly — because a fixture nobody registered looks exactly like one that is
missing on purpose, and the runner refuses to start until every page is in one list or the other.

`npm run check` covers, among others:

| Page | Covers |
| --- | --- |
| `test/self-check.html` | The regression suite: mounting, selection, styles, classes, structure, drag, tokens, undo/redo depth, prompt generation, export, unmount, and every panel rendering. |
| `test/writeback.html` | The multi-file case, with a linked stylesheet and an external script. Asserts that a stylesheet write is surgical byte for byte, that comments and `#fff` and `margin: 0` survive it, that a rule edited in an inline `<style>` reaches the exported HTML, that unticking a change keeps it out of the file, that saving twice writes nothing the second time, that a whole-buffer CSS edit is described as the one declaration that changed while still being written in full, and that writing sets the baseline the change count is measured from — including that undoing a saved change reappears on the count as a rollback. |
| `test/structural-journal.html` | The reported nested case: unwrap a link, type inside its `<b>`, unwrap the `<b>`. Asserts the save is a patch touching only that paragraph, and that undoing all three and redoing all three restore the exact markup. |
| `test/journal-review.html` | The ways a journal-driven save could write the wrong thing or lose an edit: a sibling the page removed must not shift an edit onto its neighbour, a list the page re-rendered is refused rather than guessed at, one edit shown as several rows cannot be half written, an unticked change that was saved stays out of later saves, an unticked rollback keeps the saved value — on that save and every later one — a value saved unticked is never written by unticking its rollback, commands falling off the undo stack neither leak nor appear as rollbacks, unticking one row of a CSS paste does not block markup edits, a page script's banner does not make an untouched element uncertain, a refused patch stays pending, edits inside a shadow root undo exactly, and redoing a component's attribute does not duplicate its rendering. |
| `test/render-risk.html` | The "rendered" badge, from the same binding of page to file the save uses. Content a script built before the editor arrived, text it rewrote, a list it re-rendered and a shadow tree all read "rendered"; a class it toggled reads "rendered?"; a component's build marker names its file and line; a registered resolver can name the expression that renders an element; and the user's own edits and insertions are never flagged. |
| `test/content-model.html` | Trees the DOM accepts and an HTML file cannot hold. Moving a block into a paragraph or putting anything inside a `<br>` is undone at once with the reason; a drag never offers a paragraph as a place for a block; Enter inside a paragraph is a line break rather than a nested `<div>`; and a text edit that nests a block anyway is reported on the spot and named precisely by the save rather than as a child count. |
| `test/journal-fuzz-article.html` | `journal-fuzz` on a long article — figure, list, blockquote, table, pre, nested sections — adding real drags into other elements. Every refusal must name the actual HTML problem. `?runs=40&steps=40` reproduces long monkey sessions. |
| `test/journal-fuzz.html` | Thirty random sequences of every kind of edit — unwrap, wrap, move, duplicate, delete, insert, retag, replace, attributes, styles, classes, typing and the browser's own editing commands — on markup with implied tags, entities and comments. Every single step is undone and redone; every save must be a verified patch that reads back as the page shows it and leaves untouched bytes alone; then saving, editing, undoing and saving again must round-trip. Pass `?runs=400&offset=1000` for a longer run. |
| `test/script-tag.html` | The one-tag integration. Its whole setup is a single `<script>`, so the file is both the fixture and the example. Asserts every `data-*` attribute lands. |
| `test/script-tag-manual.html` | That a bundle *without* `data-heo` mounts nothing, and that `mount()` and `unmount()` still behave. |
| `test/opaque-origin.html` | A page opened from disk, run **without** `--allow-file-access-from-files` so the origins are genuinely opaque. Confirms the stylesheet's rules really are refused and a sibling `fetch` really does fail, then that connecting a folder makes both files readable, offers the stylesheet as a design-system target, and says the preview cannot update. |
| `test/line-break-split.html` | Splitting at double line breaks: which blank lines count, the divider and Split button while typing and on a selected element, the caret surviving the split, "Split automatically" sweeping the page as one undo step with the setting, Enter twice opening a new paragraph, the setting in both seeds, the save patching every split in place, and the Settings dialog's switch. |
| `test/settings-draft.html` | Settings as a draft: Cancel and Save settings (primary) in the footer and the add button inside the providers section — beside Test, below the tabs, or in the empty state — edits, the editing option, adding, promoting and deleting all waiting for Save, Cancel and Escape asking before discarding, an incomplete provider on another tab opened at its field on Save, and a key tested from the draft without being stored, then stored on Save, and forgotten only on Save. |
| `test/form-errors.html` | The one form-error mechanism on six different surfaces — the New token form, the rule composer, Insert HTML, changing a tag, the AI request box and the HTML code panel: "(required)" labels, buttons that stay enabled, each error below its own field and announced, focus taken to it, the next problem revealed on leaving a field and reached by pressing again, and nothing applied while a problem stands. |
| `test/turn-into.html` | "Turn into" from the handle menu: placed before "Edit text", opens the picker in turn mode, and carries content across — a section into a card (text and link into props, the extra paragraph kept), a paragraph into a heading (markup and attributes kept), a list keeping every item, a stat and a figure keeping their parts, a plain box taking several pieces whole, a divider reporting what it could not hold, a refused placement, undo, and the save. |
| `test/block-props.html` | "Save as a reusable block" with props: the HTML step explains `{{name}}` and lists the props it finds, an empty name, missing markup or a prop name with a space is flagged under its own field when Continue or Save is pressed — one at a time, with focus taken there and a one-click fix for the prop name — renames reach the markup (and swapping two names swaps them), and class-extraction errors are shown too. |
| `test/line-break-split-seed.html` | A page whose seed has "Split automatically" on: nothing changes until editing starts, then its blank lines split as one announced, undoable step — leaving table cells and script-rendered content alone — and only once. |

`test/writeback.html` hands the engine an in-memory `FileHost` rather than a real
folder, because a directory picker cannot be driven from a headless browser. That is
the same seam a custom integration uses, so the code under test is the code that
ships; only the disk is a stand-in.

`test/visual.html` renders the chrome in a given state for review: any panel id
(`styles`, `tokens`, `tree`, `library`, `props`, `media`, `code`) plus `menu`,
`insert`, `save`, `text` and `drag`.

### Legacy files

`html-editor-overlay.js` and `old-implem/` are the previous implementations,
superseded by this rewrite and kept only for reference. Nothing in `src/`
imports them, and they can be deleted.

---

## Browser support and limits

Needs Chromium 111+, Safari 16.4+ or Firefox 113+. The floor is set by `oklch()`
and `color-mix()` in the overlay's own theme, and by `adoptedStyleSheets`, which
Lit uses. Pages themselves can be anything.

Known limits, stated plainly:

- **The overlay does not write your source until you let it.** By default it
  produces instructions and applying them is a separate, deliberate step. Hand over a
  folder or run the Vite plugin and it writes the files — but only the ones it can
  reason about: markup, stylesheets and scripts. It still cannot restructure a
  component or move a declaration into the layer your architecture would put it in,
  which is what the prompt is for.
- **A framework's templates are not written.** Source locations reach into `.jsx`,
  `.ts` and Lit templates, and the prompt uses them; file writes do not. The overlay
  can replay a CSS declaration into a stylesheet safely because CSS text has a
  structure it can find its way around. Splicing markup back into a component, past
  interpolations and conditionals, is source transformation — the previous
  implementation tried it by string offsets and it was too fragile to keep.
- **Elements are not resizable by dragging.** Corner handles produce hard-coded
  pixel dimensions, which is the opposite of what a token-driven system wants.
  Size is edited in the Styles panel, where it can be a token, a percentage or a
  ratio.
- **Reset needs a baseline.** A property's pre-session value is only knowable at the
  moment it is first modified, so the reset button appears once a property has been
  changed, not on values that came with the page. Use the field's clear button to
  remove one of those outright.
- **Cross-origin stylesheets are unreadable**, so their rules do not appear in the
  cascade inspector and their tokens are not discovered. This is a browser security
  boundary, not something to work around. It also catches local files opened over
  `file://`, where each file is its own origin — there,
  [connecting the folder](#a-page-opened-straight-from-disk) gets the text back, though
  not the live preview.
- **The chrome sits in the top layer**, entered with a `manual` popover, so no page
  `z-index`, stacking context, `overflow: hidden` or ancestor `filter` can cover it.
  Where the top layer is unavailable the host falls back to `z-index: 2147482000`,
  which a page can in principle match. One consequence either way: a page opening a
  modal `<dialog>` enters the top layer *after* the overlay and will cover it, since
  the top layer is ordered by when each element entered it.
- **Inline text formatting uses `document.execCommand`.** Deprecated, but still
  the only cross-browser way to format a live selection without breaking the
  caret and native undo inside a contenteditable region.
- **Framework re-renders can replace edited nodes.** The overlay detects a
  detached selection and clears it, but a component that re-renders from state
  will discard DOM edits — as it should. Edit the source for anything permanent.

## License

MIT
