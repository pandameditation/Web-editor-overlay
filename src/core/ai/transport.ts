/**
 * Turning a request into the model's reply, as a stream of text.
 *
 * The only part of the AI subsystem that touches the network, kept behind one interface for two
 * reasons. It is the seam a fixture replaces to script an exact sequence of operations with no
 * network and no timing, which is what made the boundary and the run testable at all. And it is
 * the seam an embedder replaces to route through their own gateway, which is the honest answer
 * for anyone who wants the feature without any of the three key tiers.
 *
 * Everything downstream of here consumes `AsyncIterable<string>`: pieces of the reply as they
 * arrive. A transport has no business deciding what the reply means; `code.ts` reads it back into
 * edits once it is complete, and the broker decides which of them land.
 */

import { AI_SYSTEM_PROMPT } from './code.js';
import { keyVault } from './keys.js';
import type { AiProviderSet } from './types.js';

/** What a transport is asked for. */
export interface AiRequest {
  set: AiProviderSet;
  /** The user's words. */
  prompt: string;
  /** The element's code and what to return, already rendered. See `renderAiCodeContext`. */
  context: string;
  /** Aborted when the user presses Stop. */
  signal: AbortSignal;
}

/**
 * A transport: a request in, the reply's text out, piece by piece.
 *
 * Returns an async iterable rather than taking a callback so that `for await` in the run loop
 * reads as what it is, and so that abort propagates by the loop simply stopping.
 */
export type AiTransport = (request: AiRequest) => AsyncIterable<string>;

/**
 * What one request put in front of the model, for the AI menu's "Sent to the model" view.
 *
 * The two messages exactly as `bodyFor` writes them, built by the same function, so the view
 * cannot drift from the request. Never a header: the credential is not part of what the model
 * reads, and this is shown on screen.
 */
export interface AiSentRequest {
  /** The element the request was about, as its label. */
  target: string;
  /** The provider's name and the model asked. */
  provider: string;
  model: string;
  system: string;
  user: string;
  /**
   * True when the embedder supplied its own transport. It was handed the same prompt and context,
   * and the messages here are what the built-in one would send; it may send them differently.
   */
  custom: boolean;
}

/** The system and user messages for a request, as every dialect and the proxy receive them. */
export function requestMessages(
  set: AiProviderSet,
  prompt: string,
  context: string,
): { system: string; user: string } {
  return {
    system: [AI_SYSTEM_PROMPT, set.systemPrompt?.trim()].filter(Boolean).join('\n\n'),
    user: `Edit the code below to follow those instructions:\n${prompt.trim()}\n\n${context}`,
  };
}

/** Where the proxy route lives, when the dev-server plugin is running. */
export interface ProxyEndpoint {
  url: string;
  /** The same session token the file endpoint uses. The page is not trusted without it. */
  token: string;
}

/**
 * The transport the editor uses when nothing else is supplied.
 *
 * One function covering all three tiers, because the tier changes only where the request goes and
 * what authorises it — the reply is read the same way in every case, and duplicating the stream
 * reader per provider is how the three of them would come to disagree about a truncated response.
 */
export function createTransport(proxy: ProxyEndpoint | null): AiTransport {
  return (request) => streamText(request, proxy);
}

async function* streamText(
  request: AiRequest,
  proxy: ProxyEndpoint | null,
): AsyncIterable<string> {
  const { set } = request;

  if (set.transport === 'proxy' && !proxy) {
    throw new Error(
      'This provider sends requests through the dev server, and the dev server is not connected. ' +
      'Start the project with the editor plugin, or choose a provider that runs locally.',
    );
  }
  if (set.transport === 'in-page' && !keyVault.ready(set)) {
    throw new Error('This provider needs an API key. Add one in Settings.');
  }
  /*
   * No base URL, no request.
   *
   * `endpointFor` builds a path onto whatever base it is given, so an empty one produces
   * `/chat/completions` — a *relative* URL, which the browser resolves against the page. The
   * request then goes to the user's own site, returns its HTML, and fails as "the provider
   * answered, but not with anything this editor could read". That is a sentence about the model
   * for a mistake in a settings field, so it is refused here instead, by name.
   *
   * Reachable in ordinary use: a proxied set carries no base URL by design, and switching one to
   * a tier that sends its own requests leaves the field empty whenever the dialect has no default
   * host of its own — which `openai-compatible` deliberately does not, since it means "some server
   * speaking OpenAI's dialect" and guessing would point a gateway's key at OpenAI.
   */
  if (set.transport !== 'proxy' && !(set.baseURL ?? '').trim()) {
    throw new Error(
      `${set.label} has no base URL, so there is nowhere to send the request. Add one in the AI ` +
      'settings — for a local model it is usually http://127.0.0.1:11434/v1.',
    );
  }

  const response = await fetch(endpointFor(set, proxy), {
    method: 'POST',
    headers: headersFor(set, proxy),
    body: JSON.stringify(bodyFor(set, request, proxy)),
    signal: request.signal,
    /*
     * No credentials, ever.
     *
     * A page's cookies have nothing to do with the user's model provider, and sending them to
     * whatever `baseURL` says would turn a mistyped host into a session leak.
     */
    credentials: 'omit',
  });

  if (!response.ok || !response.body) {
    throw new Error(await describeFailure(response));
  }

  /*
   * Server-sent events, buffered by line.
   *
   * A network read can split an event anywhere, including inside its JSON, so only whole lines
   * are read and the remainder waits for the next chunk. Reading each chunk on its own dropped
   * every event that straddled two reads, which on a long reply is a word here and there.
   */
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let pending = '';
  try {
    for (; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const cut = pending.lastIndexOf('\n');
      if (cut === -1) continue;
      const lines = pending.slice(0, cut);
      pending = pending.slice(cut + 1);
      for (const text of textOf(set, lines)) yield text;
    }
    pending += decoder.decode();
    if (pending.trim()) for (const text of textOf(set, pending)) yield text;
  } finally {
    // Releasing matters on abort: an unreleased reader holds the connection open, and a user who
    // pressed Stop expects the request to stop costing them money.
    reader.cancel().catch(() => { });
    reader.releaseLock();
  }
}

/* -------------------------------------------------------------------------- */
/* Per-provider shapes                                                         */
/* -------------------------------------------------------------------------- */

function endpointFor(set: AiProviderSet, proxy: ProxyEndpoint | null): string {
  if (set.transport === 'proxy') return proxy?.url ?? '';
  const base = (set.baseURL ?? '').replace(/\/+$/, '');
  switch (set.provider) {
    case 'anthropic':
      return `${base}/v1/messages`;
    case 'google':
      return `${base}/v1beta/models/${encodeURIComponent(set.model)}:streamGenerateContent?alt=sse`;
    default:
      // `/v1` is left to the base URL rather than appended, because every OpenAI-compatible
      // server disagrees about whether it is part of theirs and guessing breaks half of them.
      return `${base}/chat/completions`;
  }
}

function headersFor(set: AiProviderSet, proxy: ProxyEndpoint | null): Headers {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (set.transport === 'proxy') {
    if (proxy) headers.set('x-heo-token', proxy.token);
    return headers;
  }
  // `local` needs nothing and gets nothing. `in-page` gets its header written by the vault,
  // which never hands the value back. See `keys.ts`.
  keyVault.authorize(set, headers);
  return headers;
}

function bodyFor(
  set: AiProviderSet,
  request: AiRequest,
  proxy: ProxyEndpoint | null,
): unknown {
  const { system, user } = requestMessages(set, request.prompt, request.context);

  /*
   * The proxy is told what to do, not how.
   *
   * It gets the model, the prompts and the id of the set to spend — no base URL and no provider
   * dialect — because the server is the party that knows which credential it holds and therefore
   * which provider it can talk to. A page that could name the destination could name a
   * destination of its choosing and have the server authenticate to it.
   *
   * `set` is a handle, not a description. It names one of the providers the server configured and
   * told this page about at mount, so the server still decides the host, the dialect and the
   * credential; all the page picks is which of the user's own models to use.
   */
  if (set.transport === 'proxy') {
    return { set: set.id, model: set.model, system, prompt: user, token: proxy?.token };
  }

  switch (set.provider) {
    case 'anthropic':
      return {
        model: set.model,
        max_tokens: 4096,
        stream: true,
        system,
        messages: [{ role: 'user', content: user }],
      };
    case 'google':
      return {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
      };
    default:
      return {
        model: set.model,
        stream: true,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      };
  }
}

/**
 * The text carried by a chunk of the response, in whatever shape this provider streams.
 *
 * Returns an array because one network chunk can hold several server-sent events, and each of
 * those can hold a fragment of text. Unrecognised events are dropped rather than guessed at:
 * every provider sends bookkeeping frames — pings, usage totals, role announcements — and a
 * reader that fed those to the JSON scanner would be feeding it noise.
 */
function textOf(set: AiProviderSet, chunk: string): string[] {
  const out: string[] = [];
  for (const line of chunk.split('\n')) {
    const text = line.trim();
    if (!text.startsWith('data:')) continue;
    const payload = text.slice(5).trim();
    if (!payload || payload === '[DONE]') continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload);
    } catch {
      continue;
    }
    const piece = pieceOf(set, parsed);
    if (piece) out.push(piece);
  }
  return out;
}

function pieceOf(set: AiProviderSet, event: unknown): string {
  if (!event || typeof event !== 'object') return '';
  const data = event as Record<string, unknown>;
  switch (set.provider) {
    case 'anthropic': {
      // `content_block_delta` carries the text; `message_start` and friends carry nothing.
      const delta = data.delta as { text?: unknown } | undefined;
      return typeof delta?.text === 'string' ? delta.text : '';
    }
    case 'google': {
      const candidates = data.candidates as Array<{ content?: { parts?: Array<{ text?: unknown }> } }> | undefined;
      const parts = candidates?.[0]?.content?.parts ?? [];
      return parts.map((part) => (typeof part.text === 'string' ? part.text : '')).join('');
    }
    default: {
      const choices = data.choices as Array<{ delta?: { content?: unknown } }> | undefined;
      const content = choices?.[0]?.delta?.content;
      return typeof content === 'string' ? content : '';
    }
  }
}

/**
 * Why the request failed, in the provider's own words where it gave any.
 *
 * Worth the effort: "401" tells the user nothing, while "Incorrect API key provided" tells them
 * exactly what to fix. Every one of these providers puts a usable sentence in the body, and
 * throwing away the body to report the status code is the difference between a five-second fix
 * and a support thread.
 */
async function describeFailure(response: Response): Promise<string> {
  const fallback = `The provider refused the request (${response.status} ${response.statusText}).`;
  try {
    const text = await response.text();
    if (!text) return fallback;
    const parsed = JSON.parse(text) as {
      error?: { message?: unknown } | string;
      message?: unknown;
    };
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : typeof parsed.error?.message === 'string'
          ? parsed.error.message
          : typeof parsed.message === 'string'
            ? parsed.message
            : '';
    return message ? `${message} (${response.status})` : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Check a set can be reached, for the Test button in the settings.
 *
 * Deliberately asks for the smallest thing that exercises the whole path — the credential, the
 * base URL, the model name — rather than probing the host. A reachable host with a wrong model
 * name is the most common misconfiguration, and a ping would call it healthy.
 */
export async function testTransport(
  transport: AiTransport,
  set: AiProviderSet,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const stream = transport({
      set,
      prompt: 'Reply with the single word ready, and nothing else.',
      context: '```html\n<p>ready</p>\n```',
      signal: controller.signal,
    });
    for await (const text of stream) {
      // Any text is the whole test: it proves the credential, the endpoint and the model work
      // together, and that the reply arrives in a shape this editor reads.
      if (typeof text === 'string' && text.trim()) return { ok: true };
    }
    return {
      ok: false,
      reason: 'The provider answered, but not with anything this editor could read.',
    };
  } catch (error) {
    if (controller.signal.aborted) {
      return { ok: false, reason: 'The provider did not answer within 20 seconds.' };
    }
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}
