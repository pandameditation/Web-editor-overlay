/**
 * A writable view of the files behind the page.
 *
 * The overlay's whole design assumes it cannot reach your source, and for a page
 * that keeps its CSS and JS inline that assumption costs nothing: the document *is*
 * the project, so serializing it is saving it. The moment a page links out —
 * `<link rel="stylesheet" href="theme.css">`, `<script src="main.js">` — that stops
 * being true. Those edits live in the CSSOM and in change records, and the exported
 * HTML carries no trace of them, because they were never in the HTML.
 *
 * So the page needs a way to reach the files. Two exist, and they suit different
 * situations rather than ranking:
 *
 * - **A folder the user hands over.** `showDirectoryPicker()` returns a handle the
 *   page can read and write. No server, no build step, no configuration — which is
 *   exactly the situation heo was built for, a folder of HTML and CSS opened in a
 *   browser. Chromium-only, and gated behind a user gesture and an explicit grant.
 * - **A dev server that accepts writes.** The Vite plugin already knows the project
 *   root and already stamps project-relative paths onto elements, so it can serve a
 *   small read/write endpoint. Works in every browser, needs no picker, and the
 *   paths are exact rather than inferred.
 *
 * Both are reduced to the same three verbs — resolve a URL to a project path, read
 * that path, write it — so nothing above this file has to care which one is in play.
 *
 * Neither is ever the default. A visual editor that silently writes to disk is a
 * worse idea than one that cannot write at all, so a host has to be connected
 * deliberately, and the prompt hand-off stays exactly where it was for everyone who
 * does not.
 */

/* -------------------------------------------------------------------------- */
/* The interface                                                               */
/* -------------------------------------------------------------------------- */

export type FileHostKind = 'directory' | 'server';

export interface FileHost {
  readonly kind: FileHostKind;
  /** What to call this in the UI: a folder name, or the project root. */
  readonly label: string;
  /**
   * The project-relative path a URL corresponds to, or null when the URL is not
   * something this host can reach — a CDN stylesheet, or a file outside the folder
   * that was handed over.
   */
  resolve(url: string): string | null;
  /** The file's current text, or null when it is not there. Rejects when the host cannot be reached. */
  read(path: string): Promise<string | null>;
  /**
   * The file's bytes, for what is not text: a font, a picture.
   *
   * Optional, like `writeBytes`. Over `file://` a sibling cannot be fetched, so without this a
   * connected folder still could not hand an image or a font to the export.
   */
  readBytes?(path: string): Promise<Uint8Array<ArrayBuffer> | null>;
  write(path: string, text: string): Promise<void>;
  /**
   * The folder holding this file, as a handle a save picker can open in. Only a folder
   * handed over through the picker has one; a dev server does not.
   */
  folderOf?(path: string): Promise<FileSystemDirectoryHandle | null>;
  /**
   * Write bytes rather than text: a font, a picture, a sound.
   *
   * Separate from `write`, and optional, because every other caller writes source and a host
   * written before the design system could store its files has no reason to know about bytes.
   * Without it, files can still be embedded but not stored.
   */
  writeBytes?(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  /**
   * Delete a stored file: a font, a picture, a sound. Never source.
   *
   * Optional and narrow on purpose. The only thing that asks is the Files list, after a file it
   * stored has been embedded again and nothing references it any more, and only when the user
   * says so. A host without it leaves the file where it is, and the list says that.
   */
  remove?(path: string): Promise<void>;
  /**
   * True when writing will work right now.
   *
   * Separate from connecting because a directory grant does not survive a reload:
   * the handle does, but the permission drops back to "prompt", and asking for it
   * again needs a user gesture. So this is called from a click, not on mount.
   */
  ensureWritable(): Promise<boolean>;
  /** Forget this host, including anything persisted about it. */
  release(): Promise<void>;
  /**
   * Where AI requests can be proxied, for a host that offers such a route.
   *
   * Only the dev-server host does, and that is the whole point of it being here: a proxy is a
   * *server* capability, and the server is the only party that can hold a credential the page
   * cannot read. A folder handed over through the browser's picker has no server behind it, so
   * it returns nothing and the editor falls back to a local model or an in-page key.
   *
   * Optional so a host — including a fixture's stub — does not have to know about AI at all.
   */
  aiEndpoint?(): { url: string; token: string } | null;
}

/** What the current browser and page can offer, for the UI to explain. */
export interface HostAvailability {
  /** A dev server advertised a write endpoint. */
  server: boolean;
  /** This browser has the directory picker. */
  picker: boolean;
  /** Why there is nothing on offer, when there is nothing. */
  reason?: string;
}

/* -------------------------------------------------------------------------- */
/* Platform bits missing from lib.dom                                          */
/* -------------------------------------------------------------------------- */

/**
 * TypeScript ships the handle types but not the picker or the permission methods,
 * which are still specified outside the main DOM standard. Declared narrowly here
 * rather than pulled in as a dependency: three members is less to keep in step than
 * a whole ambient package.
 */
interface DirectoryPicker {
  showDirectoryPicker?(options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: string | FileSystemHandle;
  }): Promise<FileSystemDirectoryHandle>;
}

interface PermissionAwareHandle {
  queryPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}

interface SavePicker {
  showSaveFilePicker?(options?: {
    id?: string;
    suggestedName?: string;
    startIn?: string | FileSystemHandle;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }): Promise<FileSystemFileHandle>;
}

/* -------------------------------------------------------------------------- */
/* Paths                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * A URL as a path, in the shape a project uses.
 *
 * Cross-origin URLs are rejected outright: whatever they point at, it is not in the
 * folder the user handed over, and writing a same-named local file instead would be
 * a quiet substitution.
 */
export function projectPathOf(url: string): string | null {
  try {
    const parsed = new URL(url, location.href);
    const local = parsed.origin === location.origin || parsed.protocol === 'file:';
    if (!local) return null;
    let path = decodeURIComponent(parsed.pathname);
    // A directory URL is served by its index; the file is what gets written.
    if (path.endsWith('/')) path += 'index.html';
    return normalizePath(path);
  } catch {
    return null;
  }
}

/**
 * True for a font, picture, sound or video: the only kind of file the editor ever deletes.
 *
 * The same list the dev server holds byte writes to. Checked on this side as well as on the
 * server's, so a folder handed over through the picker is held to the same rule.
 */
export function isMediaPath(path: string): boolean {
  return /\.(?:woff2?|ttf|otf|eot|png|jpe?g|gif|webp|avif|ico|bmp|svg|mp3|m4a|ogg|oga|opus|wav|flac|aac|mp4|webm|ogv|mov)$/i.test(path);
}

/** Collapse a path to POSIX segments with no leading slash, or null if it escapes. */
export function normalizePath(path: string): string | null {
  const parts: string[] = [];
  for (const part of path.split(/[\\/]+/)) {
    if (!part || part === '.') continue;
    // `..` is refused rather than resolved. A path that climbs is either a mistake
    // or an attempt to write outside the project, and neither deserves a best guess.
    if (part === '..') return null;
    parts.push(part);
  }
  return parts.join('/');
}

/** The path of the document itself, which is the one file guaranteed to exist. */
export function documentPath(): string | null {
  return projectPathOf(location.href);
}

/* -------------------------------------------------------------------------- */
/* A folder the user handed over                                               */
/* -------------------------------------------------------------------------- */

/** True when this browser can offer a folder at all. */
export function directoryPickerAvailable(): boolean {
  return typeof (window as unknown as DirectoryPicker).showDirectoryPicker === 'function';
}

class DirectoryHost implements FileHost {
  readonly kind = 'directory' as const;
  #handle: FileSystemDirectoryHandle;
  /**
   * The URL path prefix the chosen folder stands in for.
   *
   * The user picks a folder without being asked how it relates to the URL, because
   * that is not a question anyone should have to answer. It is worked out instead,
   * by looking for the document's own file inside the folder: if `/shop/css/a.html`
   * is found at `css/a.html`, the folder covers everything under `/shop/`, and every
   * other URL is resolved by trimming the same prefix. Inferring it once from a file
   * known to exist is what lets a file that does *not* exist yet still be placed.
   */
  #base = '';

  constructor(handle: FileSystemDirectoryHandle) {
    this.#handle = handle;
  }

  get label(): string {
    return this.#handle.name || 'project folder';
  }

  get handle(): FileSystemDirectoryHandle {
    return this.#handle;
  }

  resolve(url: string): string | null {
    const path = projectPathOf(url);
    if (path === null) return null;
    if (!this.#base) return path;
    if (path === this.#base) return '';
    return path.startsWith(`${this.#base}/`) ? path.slice(this.#base.length + 1) : null;
  }

  async read(path: string): Promise<string | null> {
    const at = await this.#locate(path, false);
    if (!at) return null;
    try {
      const handle = await at.dir.getFileHandle(at.name);
      return await (await handle.getFile()).text();
    } catch {
      return null;
    }
  }

  async readBytes(path: string): Promise<Uint8Array<ArrayBuffer> | null> {
    const at = await this.#locate(path, false);
    if (!at) return null;
    try {
      const handle = await at.dir.getFileHandle(at.name);
      return new Uint8Array(await (await handle.getFile()).arrayBuffer());
    } catch {
      return null;
    }
  }

  async write(path: string, text: string): Promise<void> {
    await this.#put(path, text);
  }

  async writeBytes(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    await this.#put(path, bytes);
  }

  async remove(path: string): Promise<void> {
    if (!isMediaPath(path)) throw new Error(`${path} is not a stored file.`);
    const at = await this.#locate(path, false);
    if (!at) throw new Error(`${path} is not inside ${this.label}.`);
    await at.dir.removeEntry(at.name);
  }

  async folderOf(path: string): Promise<FileSystemDirectoryHandle | null> {
    return (await this.#locate(path, false))?.dir ?? null;
  }

  async #put(path: string, body: string | Uint8Array<ArrayBuffer>): Promise<void> {
    const at = await this.#locate(path, true);
    if (!at) throw new Error(`Could not open ${path} inside ${this.label}.`);
    const handle = await at.dir.getFileHandle(at.name, { create: true });
    const stream = await handle.createWritable();
    try {
      await stream.write(body);
    } finally {
      // Closing is what commits the write, so it happens even when writing threw —
      // otherwise the file is left truncated with the temporary swap file behind it.
      await stream.close();
    }
  }

  async ensureWritable(): Promise<boolean> {
    const handle = this.#handle as FileSystemDirectoryHandle & PermissionAwareHandle;
    const descriptor = { mode: 'readwrite' } as const;
    try {
      if (typeof handle.queryPermission === 'function') {
        if ((await handle.queryPermission(descriptor)) === 'granted') return true;
      }
      if (typeof handle.requestPermission === 'function') {
        return (await handle.requestPermission(descriptor)) === 'granted';
      }
      // No permission API to consult. Trying is the only way to find out, and a
      // failed write reports itself.
      return true;
    } catch {
      return false;
    }
  }

  async release(): Promise<void> {
    await forgetHandle();
  }

  /** Work out which URL prefix this folder covers. False when it covers none. */
  async calibrate(): Promise<boolean> {
    const target = documentPath();
    if (target === null) return false;
    const segments = target.split('/');

    // Longest suffix first: a folder that contains `css/site.html` should be read as
    // covering `css/`, not as coincidentally containing a `site.html`.
    for (let drop = 0; drop < segments.length; drop += 1) {
      const candidate = segments.slice(drop).join('/');
      if (await this.#exists(candidate)) {
        this.#base = segments.slice(0, drop).join('/');
        return true;
      }
    }
    return false;
  }

  async #exists(path: string): Promise<boolean> {
    const at = await this.#locate(path, false);
    if (!at) return false;
    try {
      await at.dir.getFileHandle(at.name);
      return true;
    } catch {
      return false;
    }
  }

  async #locate(
    path: string,
    create: boolean,
  ): Promise<{ dir: FileSystemDirectoryHandle; name: string } | null> {
    const clean = normalizePath(path);
    if (!clean) return null;
    const parts = clean.split('/');
    const name = parts.pop();
    if (!name) return null;

    let dir = this.#handle;
    for (const part of parts) {
      try {
        dir = await dir.getDirectoryHandle(part, { create });
      } catch {
        return null;
      }
    }
    return { dir, name };
  }
}

/**
 * Ask for a folder. Must be called from a user gesture.
 *
 * Returns null when the user cancels, which is not an error and should not be
 * reported as one — the picker is also how someone changes their mind.
 */
export async function connectDirectory(): Promise<FileHost | null> {
  const picker = window as unknown as DirectoryPicker;
  if (typeof picker.showDirectoryPicker !== 'function') return null;

  let handle: FileSystemDirectoryHandle;
  try {
    handle = await picker.showDirectoryPicker({
      id: 'heo-project',
      mode: 'readwrite',
      // Reopening lands where they were last time, which for a folder that has to
      // match the page is most of the work of finding it again.
      startIn: 'documents',
    });
  } catch {
    return null;
  }

  const host = new DirectoryHost(handle);
  if (!(await host.ensureWritable())) return null;
  if (!(await host.calibrate())) {
    throw new Error(
      `That folder does not contain this page. Pick the folder holding ${documentPath()?.split('/').pop() ?? 'this page'
      }, or one of its parents.`,
    );
  }
  await rememberHandle(handle);
  return host;
}

/**
 * Pick up a folder granted in an earlier session, if the permission survived.
 *
 * Deliberately silent when it did not. The handle persists but the grant does not,
 * and re-requesting needs a gesture — so a page that reloads mid-session comes back
 * showing "reconnect" rather than a permission prompt nobody asked for.
 */
export async function restoreDirectory(): Promise<FileHost | null> {
  if (!directoryPickerAvailable()) return null;
  const handle = await recallHandle();
  if (!handle) return null;

  const permission = handle as FileSystemDirectoryHandle & PermissionAwareHandle;
  try {
    if (typeof permission.queryPermission === 'function') {
      if ((await permission.queryPermission({ mode: 'readwrite' })) !== 'granted') return null;
    }
  } catch {
    return null;
  }

  const host = new DirectoryHost(handle);
  return (await host.calibrate()) ? host : null;
}

/* -------------------------------------------------------------------------- */
/* A dev server that accepts writes                                            */
/* -------------------------------------------------------------------------- */

/**
 * The read/write endpoint's contract, which the Vite plugin implements:
 *
 * - `GET  {endpoint}` → `{ ok, root, base }`, the probe.
 * - `GET  {endpoint}?path=rel` → the file as text, or 404.
 * - `PUT  {endpoint}?path=rel` → body is the new text; `{ ok, bytes }` or an error.
 *
 * Paths are project-relative and resolved against the server's root, which refuses
 * anything that climbs out of it. That check belongs on the server: a page is not
 * in a position to enforce where it may write.
 */
class ServerHost implements FileHost {
  readonly kind = 'server' as const;
  #endpoint: string;
  #root: string;
  /** The server's URL base, so a project served under a sub-path still resolves. */
  #base: string;
  #token: string;
  /** Present only when the endpoint said it stores bytes; see `writeBytes` on the interface. */
  writeBytes?: (path: string, bytes: Uint8Array<ArrayBuffer>) => Promise<void>;
  /** True when the server answered but predates byte writes: it needs a restart, not a reconnect. */
  readonly needsRestartForBytes: boolean;
  /** Present only when the endpoint said it deletes stored files. */
  remove?: (path: string) => Promise<void>;

  constructor(endpoint: string, root: string, base: string, token: string, bytes = false, removes = false) {
    this.#endpoint = endpoint;
    this.#root = root;
    this.#base = normalizePath(base) ?? '';
    this.#token = token;
    this.needsRestartForBytes = !bytes;
    if (bytes) this.writeBytes = (path, data) => this.#writeBytes(path, data);
    if (removes) this.remove = (path) => this.#remove(path);
  }

  /**
   * Every request carries the token, in a header rather than the URL.
   *
   * Two things follow from that. The token is unguessable, so a page on another
   * origin cannot write to this project even though a `PUT` with a text body is a
   * request the browser will happily send cross-origin without asking. And a custom
   * header makes such a request non-simple, so it needs a preflight the endpoint
   * never approves — the attempt does not reach the handler at all.
   */
  #headers(extra: Record<string, string> = {}): Record<string, string> {
    return { 'x-heo-token': this.#token, ...extra };
  }

  get label(): string {
    return this.#root.split(/[\\/]/).filter(Boolean).pop() ?? 'project';
  }

  get root(): string {
    return this.#root;
  }

  resolve(url: string): string | null {
    const path = projectPathOf(url);
    if (path === null) return null;
    if (!this.#base) return path;
    if (path === this.#base) return '';
    return path.startsWith(`${this.#base}/`) ? path.slice(this.#base.length + 1) : null;
  }

  /**
   * Null only when the file is not there. A server that stopped answering throws.
   *
   * The two used to be the same null, and the difference matters: a save planned while
   * the dev server was restarting read every file as missing and proposed writing the
   * page out whole, as a new file, over the one it was supposed to patch. A refusal is
   * told apart by asking the probe — the endpoint also refuses paths it will not touch,
   * and those are still "not there" from where the page stands.
   */
  async read(path: string): Promise<string | null> {
    const clean = normalizePath(path);
    if (!clean) return null;
    let response: Response;
    try {
      response = await fetch(this.#url(clean), {
        credentials: 'same-origin',
        headers: this.#headers(),
      });
    } catch {
      throw new Error(`The dev server for ${this.label} is not answering.`);
    }
    if (response.ok) return response.text();
    if (response.status !== 404 && !(await this.ensureWritable())) {
      throw new Error(`The dev server for ${this.label} no longer accepts this page's token.`);
    }
    return null;
  }

  async write(path: string, text: string): Promise<void> {
    const clean = normalizePath(path);
    if (!clean) throw new Error(`${path} is not a path inside the project.`);
    const response = await fetch(this.#url(clean), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: this.#headers({ 'content-type': 'text/plain;charset=utf-8' }),
      body: text,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`${response.status} writing ${clean}${detail ? `: ${detail}` : ''}`);
    }
  }

  /**
   * Bytes go up as `application/octet-stream`, which is how the endpoint tells them from text.
   *
   * The endpoint writes a text body as UTF-8, which would mangle a font; and it only accepts a
   * byte body for media extensions, so this cannot be used to drop arbitrary binaries into a
   * project.
   */
  async #remove(path: string): Promise<void> {
    const clean = normalizePath(path);
    if (!clean || !isMediaPath(clean)) throw new Error(`${path} is not a stored file.`);
    const response = await fetch(this.#url(clean), {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: this.#headers(),
    });
    // Already gone is the outcome that was asked for.
    if (!response.ok && response.status !== 404) {
      const detail = await response.text().catch(() => '');
      throw new Error(`${response.status} deleting ${clean}${detail ? `: ${detail}` : ''}`);
    }
  }

  async #writeBytes(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    const clean = normalizePath(path);
    if (!clean) throw new Error(`${path} is not a path inside the project.`);
    const response = await fetch(this.#url(clean), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: this.#headers({ 'content-type': 'application/octet-stream' }),
      body: bytes,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`${response.status} writing ${clean}${detail ? `: ${detail}` : ''}`);
    }
  }

  async ensureWritable(): Promise<boolean> {
    return (await probeServer(this.#endpoint, this.#token)) !== null;
  }

  async release(): Promise<void> {
    // Nothing is held: the endpoint is the grant, and it belongs to the dev server.
  }

  /**
   * The AI proxy route beside the file route, sharing the same session token.
   *
   * Derived from the file endpoint rather than configured separately: they are two paths on one
   * server, and a second URL to keep in step is a second thing to get wrong. The token is the
   * same grant — the server issued it to this page, and it is what stops any other page on the
   * origin from spending the developer's credit.
   *
   * Advertised unconditionally. Whether a credential is actually configured is the server's
   * business to answer, and it answers by refusing the request with a sentence the settings UI
   * shows — which is a better failure than the page deciding in advance that the route is absent.
   */
  aiEndpoint(): { url: string; token: string } | null {
    const separator = this.#endpoint.includes('?') ? '&' : '?';
    return { url: `${this.#endpoint}${separator}ai=1`, token: this.#token };
  }

  #url(path: string): string {
    const separator = this.#endpoint.includes('?') ? '&' : '?';
    return `${this.#endpoint}${separator}path=${encodeURIComponent(path)}`;
  }
}

interface ServerProbe {
  root: string;
  base: string;
  /** The endpoint stores bytes. Absent from a server started before it could. */
  bytes: boolean;
  /** The endpoint deletes stored files. */
  remove: boolean;
}

async function probeServer(endpoint: string, token: string): Promise<ServerProbe | null> {
  try {
    const response = await fetch(endpoint, {
      credentials: 'same-origin',
      headers: { 'x-heo-token': token },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      ok?: boolean;
      root?: string;
      base?: string;
      bytes?: boolean;
      remove?: boolean;
    };
    if (!body?.ok || typeof body.root !== 'string') return null;
    return {
      root: body.root,
      base: typeof body.base === 'string' ? body.base : '',
      bytes: body.bytes === true,
      remove: body.remove === true,
    };
  } catch {
    return null;
  }
}

/**
 * Connect to a dev-server endpoint, when one is actually there.
 *
 * Probed rather than assumed. The endpoint is configured by the plugin, but the same
 * page can be opened from a static server later, and a write that 404s after the user
 * pressed Save is the worst moment to discover that.
 */
export async function connectServer(
  endpoint: string | undefined,
  token: string | undefined,
): Promise<FileHost | null> {
  if (!endpoint || !token) return null;
  const probe = await probeServer(endpoint, token);
  if (!probe) return null;
  return new ServerHost(endpoint, probe.root, probe.base, token, probe.bytes, probe.remove);
}

/* -------------------------------------------------------------------------- */
/* One file, saved where the user says                                         */
/* -------------------------------------------------------------------------- */

/**
 * Where a download is going, once the user has been asked.
 *
 * Three outcomes rather than a handle-or-null, because the caller has to treat them
 * differently and collapsing two of them is how a cancelled save turns into a file
 * appearing somewhere anyway. `unavailable` means this browser has no save picker and
 * the fallback download is the right thing; `cancelled` means the user said no, and
 * nothing should happen at all.
 */
export type SaveChoice =
  | { kind: 'chosen'; handle: FileSystemFileHandle; name: string }
  | { kind: 'cancelled' }
  | { kind: 'unavailable' };

/** True when this browser can ask where to put a file. */
export function savePickerAvailable(): boolean {
  return typeof (window as unknown as SavePicker).showSaveFilePicker === 'function';
}

/**
 * Ask where to save one file. Must be called from a user gesture.
 *
 * The gesture is the constraint that shapes the whole flow. A save picker needs
 * transient activation, which expires in a few seconds, and building an export means
 * reading every asset the page refers to — easily longer than that. So this is asked
 * *before* anything is built, and the extension in `suggestedName` is what the caller
 * has already decided the output will be.
 */
export async function pickSaveTarget(
  suggestedName: string,
  /**
   * The folder to open in, when the editor holds one: the page's own folder inside a
   * connected project. A handle is the only way to name a folder here; a `file://` path
   * from the address bar cannot be passed, so without one the picker reopens wherever the
   * last export went (remembered by `id`), or the downloads folder the first time.
   */
  startIn?: FileSystemDirectoryHandle | null,
): Promise<SaveChoice> {
  const picker = window as unknown as SavePicker;
  if (typeof picker.showSaveFilePicker !== 'function') return { kind: 'unavailable' };

  try {
    const handle = await picker.showSaveFilePicker({
      // Shared with nothing else: this remembers where pages get written, which is not
      // where a project folder lives.
      id: 'heo-export',
      suggestedName,
      startIn: startIn ?? 'downloads',
      types: [saveType(suggestedName)],
    });
    return { kind: 'chosen', handle, name: handle.name || suggestedName };
  } catch {
    /*
     * Cancelling is not an error, and neither is a browser refusing the call.
     *
     * Both arrive as a rejection and both mean the same thing here — no file was
     * chosen — so neither is reported. Falling back to a plain download on a refusal
     * would put the file somewhere the user did not pick, which is the one outcome
     * this function exists to prevent.
     */
    return { kind: 'cancelled' };
  }
}

/**
 * Ask for the page's own HTML file, and read it.
 *
 * Shares the save picker's `id`, so Chrome and Edge remember one folder for both: picking
 * the original here makes the "Save as" dialog open in that same folder, next to it. The
 * picker opens in the page's folder inside a connected project when there is one. No
 * browser lets a page open a picker at a `file://` path from the address bar, so otherwise
 * it opens where that id last was. Browsers without the API get a plain file input, whose
 * starting folder is the operating system's choice.
 */
export async function pickHtmlFile(startIn?: FileSystemDirectoryHandle | null): Promise<string | null> {
  const picker = window as unknown as {
    showOpenFilePicker?(options?: {
      id?: string;
      startIn?: string | FileSystemHandle;
      types?: Array<{ description?: string; accept: Record<string, string[]> }>;
    }): Promise<FileSystemFileHandle[]>;
  };
  if (typeof picker.showOpenFilePicker !== 'function') return null;
  try {
    const [handle] = await picker.showOpenFilePicker({
      id: 'heo-export',
      ...(startIn ? { startIn } : {}),
      types: [{ description: 'HTML page', accept: { 'text/html': ['.html', '.htm'] } }],
    });
    return handle ? await (await handle.getFile()).text() : null;
  } catch {
    return null;
  }
}

/** True when this browser has the File System Access open picker. */
export function openPickerAvailable(): boolean {
  return typeof (window as unknown as { showOpenFilePicker?: unknown }).showOpenFilePicker === 'function';
}

/** Write bytes to a handle the user chose, replacing whatever was there. */
export async function writeSaveTarget(handle: FileSystemFileHandle, blob: Blob): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(blob);
  } catch (error) {
    // Aborted rather than closed: closing commits, and committing a partial file over
    // something the user already had is worse than failing.
    await writable.abort().catch(() => undefined);
    throw error;
  }
  await writable.close();
}

/** The file type to offer, so the picker filters and appends sensibly. */
function saveType(name: string): { description: string; accept: Record<string, string[]> } {
  return name.toLowerCase().endsWith('.zip')
    ? { description: 'Zip archive', accept: { 'application/zip': ['.zip'] } }
    : { description: 'Web page', accept: { 'text/html': ['.html'] } };
}

/* -------------------------------------------------------------------------- */
/* What is on offer                                                            */
/* -------------------------------------------------------------------------- */

export async function hostAvailability(
  endpoint: string | undefined,
  token: string | undefined,
): Promise<HostAvailability> {
  const picker = directoryPickerAvailable();
  const server = endpoint && token ? (await probeServer(endpoint, token)) !== null : false;
  if (picker || server) return { picker, server };

  return {
    picker,
    server,
    reason: isSecureContext
      ? 'This browser cannot hand a folder to a page, and no dev server offered to write files. Chrome, Edge or the Vite plugin can.'
      : 'Writing files needs a secure context. Serve this page over https or localhost.',
  };
}

/* -------------------------------------------------------------------------- */
/* Remembering a folder across reloads                                         */
/* -------------------------------------------------------------------------- */

/**
 * Directory handles are structured-cloneable, so IndexedDB can hold one across a
 * reload. The permission cannot travel with it, which is the point of storing it
 * anyway: coming back to "reconnect this folder" is one click, while coming back to
 * an empty picker means finding the project again by hand.
 *
 * Keyed by the document's own directory rather than by origin, because `localhost`
 * is every project's origin and handing one project's folder to another would be
 * both wrong and hard to notice.
 */
const DB_NAME = 'html-editor-overlay';
const STORE = 'project-handles';

function handleKey(): string {
  const path = documentPath() ?? '';
  const directory = path.split('/').slice(0, -1).join('/');
  return `${location.origin}/${directory}`;
}

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, 1);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    // Private browsing and blocked storage both land here. Persistence is a
    // convenience, so failing to get it is not worth reporting.
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

function transact<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  return openDatabase().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) {
          resolve(null);
          return;
        }
        try {
          const request = run(db.transaction(STORE, mode).objectStore(STORE));
          request.onsuccess = () => {
            resolve(request.result);
            db.close();
          };
          request.onerror = () => {
            resolve(null);
            db.close();
          };
        } catch {
          resolve(null);
          db.close();
        }
      }),
  );
}

async function rememberHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  await transact('readwrite', (store) => store.put(handle, handleKey()));
}

async function recallHandle(): Promise<FileSystemDirectoryHandle | null> {
  const value = await transact<unknown>('readonly', (store) => store.get(handleKey()));
  // `instanceof` rather than a duck-type check: anything else in this slot is stale
  // data from an older version of the format, and using it would fail later and
  // further away.
  return value instanceof FileSystemDirectoryHandle ? value : null;
}

async function forgetHandle(): Promise<void> {
  await transact('readwrite', (store) => store.delete(handleKey()));
}
