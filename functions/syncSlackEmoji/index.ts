import { createClient, type SanityClient } from '@sanity/client'
import { scheduledEventHandler } from '@sanity/functions'

import { getBotToken } from '../lib/slackToken'

interface SlackEmojiResponse {
  ok: boolean
  emoji?: Record<string, string>
  error?: string
}

interface CatalogEntry {
  _key: string
  name: string
  imageUrl: string
  isAlias: boolean
  aliasFor?: string
}

/**
 * Core sync routine: fetches the Slack emoji.list and replaces the
 * `slackEmojiCatalog` singleton on the given client. Split out from the
 * scheduled handler below so the I/O wiring (Slack fetch → Sanity write)
 * stays separately testable.
 */
async function syncSlackEmojiCatalog(
  client: SanityClient,
  slackBotToken: string,
): Promise<{ entriesCount: number } | null> {
  let response: SlackEmojiResponse
  try {
    const res = await fetch('https://slack.com/api/emoji.list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: slackBotToken }),
    })
    response = (await res.json()) as SlackEmojiResponse
  } catch (err) {
    console.error('[syncSlackEmoji] network error fetching emoji.list', err)
    return null
  }

  if (!response.ok || !response.emoji) {
    console.error(`[syncSlackEmoji] Slack emoji.list error: ${response.error ?? 'unknown'}`)
    return null
  }

  const entries = buildCatalog(response.emoji)

  await client
    .createOrReplace({
      _id: 'slackEmojiCatalog',
      _type: 'slackEmojiCatalog',
      entries,
      lastSyncedAt: new Date().toISOString(),
    })
    .catch((err) => {
      console.error('[syncSlackEmoji] failed to write slackEmojiCatalog', err)
      throw err
    })

  return { entriesCount: entries.length }
}

/**
 * Scheduled function that refreshes the workspace's Slack custom-emoji
 * catalog into the `slackEmojiCatalog` singleton document.
 *
 * Calls `emoji.list` (requires the `emoji:read` bot scope), normalises Slack's
 * response, and replaces the catalog wholesale via `createOrReplace`. No
 * reconcile/delete logic is needed: emoji removed in Slack disappear from the
 * `entries[]` array on the next sync.
 *
 * Slack returns aliases as `{ name: 'alias:targetName' }`; we resolve the
 * alias chain so consumers don't need to. If the chain cannot resolve (target
 * missing), the alias entry is dropped — the picker would render a broken
 * image otherwise.
 *
 * The schedule (e.g. every 6 hours) is declared in `sanity.blueprint.ts`.
 *
 * Dataset is selected by the `SANITY_DATASET` env var injected by the
 * blueprint per stack. Scheduled functions can't be dataset-scoped at the
 * platform level the way document functions are, so we build the client from
 * env explicitly here.
 */
export const handler = scheduledEventHandler(async ({ context }) => {
  const token = await getBotToken()
  if (!token) {
    console.error('[syncSlackEmoji] bot token unavailable (SLACK_BOT_TOKEN not set)')
    return
  }

  // Scheduled functions read projectId + dataset from env explicitly.
  // `SANITY_DATASET` is the sole source of truth — there is deliberately no
  // fallback to `context.clientOptions?.dataset`, which on a misconfigured
  // deploy could silently resolve to the project's default dataset (often
  // production).
  const projectId = process.env.SANITY_PROJECT_ID ?? context.clientOptions?.projectId
  const dataset = process.env.SANITY_DATASET
  if (!projectId || !dataset) {
    console.error(
      `[syncSlackEmoji] missing SANITY_PROJECT_ID (${projectId ?? 'unset'}) or SANITY_DATASET (${dataset ?? 'unset'}) — check the env block in sanity.blueprint.ts`,
    )
    return
  }

  const client = createClient({
    projectId,
    dataset,
    token: context.clientOptions?.token,
    apiVersion: '2026-02-01',
    useCdn: false,
  })

  console.log(`[syncSlackEmoji] Syncing into dataset: ${dataset}`)

  const result = await syncSlackEmojiCatalog(client, token)
  if (!result) return

  console.log(`[syncSlackEmoji] catalog updated with ${result.entriesCount} entries`)
})

/**
 * Build the catalog `entries[]` from Slack's flat name -> URL map.
 * Aliases (`alias:targetName`) get their imageUrl resolved from the target;
 * unresolvable aliases (target missing) are dropped.
 */
function buildCatalog(raw: Record<string, string>): CatalogEntry[] {
  const entries: CatalogEntry[] = []

  for (const [name, value] of Object.entries(raw)) {
    if (typeof value !== 'string') continue

    if (value.startsWith('alias:')) {
      const aliasFor = value.slice('alias:'.length)
      const targetUrl = resolveAlias(raw, aliasFor)
      if (!targetUrl) continue
      entries.push({
        _key: keyForName(name),
        name,
        imageUrl: targetUrl,
        isAlias: true,
        aliasFor,
      })
      continue
    }

    if (!isHttpUrl(value)) continue
    entries.push({
      _key: keyForName(name),
      name,
      imageUrl: value,
      isAlias: false,
    })
  }

  // Stable ordering — Slack's response order is not guaranteed; sorting by
  // name keeps catalog diffs smaller across syncs and is friendlier in the
  // Studio readonly view.
  entries.sort((a, b) => a.name.localeCompare(b.name))
  return entries
}

/**
 * Resolve an alias chain to its terminal HTTP URL. Bounded depth to avoid
 * infinite loops on malformed data.
 */
function resolveAlias(raw: Record<string, string>, target: string, depth = 0): string | null {
  if (depth > 5) return null
  const next = raw[target]
  if (typeof next !== 'string') return null
  if (next.startsWith('alias:')) {
    return resolveAlias(raw, next.slice('alias:'.length), depth + 1)
  }
  return isHttpUrl(next) ? next : null
}

function isHttpUrl(value: string): boolean {
  return value.startsWith('http://') || value.startsWith('https://')
}

/**
 * Stable per-emoji key. Slack emoji names are unique, ASCII-bounded, and
 * already a valid `_key` shape (no quotes / brackets), so we use the name
 * directly. This is `_key`, not `_id`, so deriving it from a value is fine.
 */
function keyForName(name: string): string {
  return name
}
