# Sanity on Sanity: How we built a living intranet

> **Episode 1** of [Sanity on Sanity](https://github.com/sanity-io/sanity-on-sanity),
> by Sanity's **Systems team**. This branch is the code companion to the episode;
> the series index lives on the [`main`](https://github.com/sanity-io/sanity-on-sanity)
> branch.

In this episode we walk through **Home**, the living intranet the whole company
runs on: news, people, teams, policies, and the glue that connects them to the
tools we already live in — Slack, calendars, and more. We also dip into a few
features from **Coach**, our onboarding and people-development app.

This branch shares one slice of that build in full: the two
[Sanity Functions](https://www.sanity.io/docs/compute-and-ai/functions) that keep
Home in sync with Slack. They're also a tidy tour of the **two main ways a
function can be triggered**:

| Function | Trigger | What it does |
|----------|---------|--------------|
| **`linkPersonSlackTag`** | **Document event** — runs when a document changes | When a `person` is created or updated, finds their Slack identity by email and auto-links it (plus any Slack groups they belong to) onto the person. |
| **`syncSlackEmoji`** | **Scheduled (cron)** — runs on a timer | Every few hours, mirrors your workspace's custom Slack emoji into a single `slackEmojiCatalog` document so a frontend can render a Slack-accurate emoji picker. |

If you've only ever seen document-triggered functions, the scheduled one is a
good thing to study — the wiring and the way it builds its own client are a bit
different, and the comments in the code explain why.

## What's in this branch

```
.
├── functions/
│   ├── linkPersonSlackTag/
│   │   └── index.ts          # document-triggered handler
│   ├── syncSlackEmoji/
│   │   └── index.ts          # scheduled (cron) handler
│   └── lib/
│       └── slackToken.ts      # resolves the Slack bot token (see note below)
├── schemas/
│   ├── slackTag.ts            # a Slack identity (person or group)
│   ├── slackEmojiCatalog.ts   # the emoji catalog singleton
│   └── person.ts              # minimal person, trimmed to the linked fields
├── sanity.blueprint.ts        # wires both functions + their triggers
├── .env.example               # the env vars you need
├── package.json
└── tsconfig.json
```

> [!IMPORTANT]
> **What we changed before publishing.** This is real code, lightly trimmed so
> it's safe and self-contained:
> - `functions/lib/slackToken.ts` is **simplified**. Internally, bot tokens are
>   resolved through a small token-broker service (rotation, refresh-on-use,
>   per-user OAuth). That's specific to our infrastructure and not the
>   interesting part, so here `getBotToken()` just reads `SLACK_BOT_TOKEN` from
>   the environment. Same contract, none of the plumbing.
> - Real project IDs are replaced with the `SANITY_PROJECT_ID` env var.
> - The `slackTag` "guidelines" field uses a plain Portable Text array instead
>   of our shared custom type, to keep the schema self-contained.
> - The blueprint is reduced to a single dataset (ours deploys to several
>   stacks from one file).

## How each function works

### `linkPersonSlackTag` (document-triggered)

```mermaid
flowchart TD
    A([person created or updated]):::trigger --> B{email defined?}
    B -- no --> Z([skip]):::stop
    B -- yes --> C["Query Sanity: person-type slackTag<br/>matching email — lowercased + trimmed"]
    C --> D{match found?}
    D -- no --> Z
    D -- yes --> E["Query Sanity: group-type slackTags<br/>whose members include the Slack ID"]
    E --> F["Diff against the person's<br/>existing slackTags"]
    F --> G{any new references?}
    G -- no --> Z
    G -- yes --> H["Patch person: append the<br/>missing slackTag references"]:::write
    H --> I([person linked to their Slack<br/>identity + group tags]):::done

    classDef trigger fill:#e8f0fe,stroke:#4285f4,color:#111827
    classDef write fill:#fce8e6,stroke:#ea4335,color:#111827
    classDef stop fill:#f1f3f4,stroke:#9aa0a6,color:#111827
    classDef done fill:#e6f4ea,stroke:#34a853,color:#111827
```

When a `person` document is created or updated with an email:

1. Find the **person** `slackTag` whose email matches (case-insensitive, trimmed
   — Slack profile data is freeform and casing/whitespace mismatches were
   silently dropping a handful of people).
2. Find every **group** `slackTag` whose `members` array contains that person's
   Slack user ID.
3. Append any references that aren't already on the person's `slackTags` array,
   using an idempotent `setIfMissing` + `append` patch.

The trigger filter includes `!(delta::changedOnly(slackTags))` so the function
doesn't re-fire on its own write. The `projection` in the blueprint hands the
handler exactly the three fields it reads.

### `syncSlackEmoji` (scheduled / cron)

```mermaid
flowchart TD
    A([scheduled run — every 6 hours]):::trigger --> B["Resolve Slack bot token<br/>from SLACK_BOT_TOKEN"]
    B --> C{token available?}
    C -- no --> Z([log + stop]):::stop
    C -- yes --> D["Call Slack Web API:<br/>POST emoji.list"]:::slack
    D --> E{ok response?}
    E -- no --> Z
    E -- yes --> F["Build catalog: resolve alias chains,<br/>drop unresolvable, sort by name"]
    F --> G["createOrReplace the<br/>slackEmojiCatalog singleton"]:::write
    G --> H([catalog ready for the<br/>frontend emoji picker]):::done

    classDef trigger fill:#e8f0fe,stroke:#4285f4,color:#111827
    classDef slack fill:#fef7e0,stroke:#fbbc04,color:#111827
    classDef write fill:#fce8e6,stroke:#ea4335,color:#111827
    classDef stop fill:#f1f3f4,stroke:#9aa0a6,color:#111827
    classDef done fill:#e6f4ea,stroke:#34a853,color:#111827
```

On a schedule (every 6 hours in the example blueprint):

1. Call Slack's [`emoji.list`](https://api.slack.com/methods/emoji.list)
   (requires the `emoji:read` bot scope).
2. Normalise the response — resolve Slack's `alias:targetName` chains down to a
   real image URL, drop anything unresolvable, and sort by name for small,
   stable diffs.
3. `createOrReplace` the `slackEmojiCatalog` singleton wholesale. No delete
   logic needed — emoji removed in Slack just disappear on the next sync.

Because scheduled functions can't be bound to a dataset the way document
functions can, the handler reads `SANITY_PROJECT_ID` + `SANITY_DATASET` from
env and builds its own client. The code comments explain why there's no silent
fallback to the project's default dataset.

## The content model

Three document types, all in the same dataset:

- **`slackTag`** — one per Slack identity. `tagType: 'person'` maps to a Slack
  user (matched by email); `tagType: 'group'` maps to a Slack user group and
  carries a `members` array of Slack user IDs. In our app these are kept fresh
  by a separate sync function (a plain `users.list` / `usergroups.list` mirror —
  not included in this episode).
- **`slackEmojiCatalog`** — the read-only singleton `syncSlackEmoji` maintains.
- **`person`** — trimmed here to just `email` (the join key) and `slackTags`
  (the references `linkPersonSlackTag` maintains). Add your own fields around
  these.

## Set it up yourself

### Prerequisites

- A [Sanity project](https://www.sanity.io/manage) (note its **project ID**).
- [Node.js](https://nodejs.org) 20.19+ and [pnpm](https://pnpm.io).
- A [Slack app](https://api.slack.com/apps) installed in your workspace.

### 1. Create a Slack app and get a bot token

In <https://api.slack.com/apps> → **Create New App** → **From scratch**.

Under **OAuth & Permissions**, add the **bot token scopes** these examples use:

- `emoji:read` — required by `syncSlackEmoji`.
- `users:read`, `users:read.email`, `usergroups:read` — needed if you also build
  the `slackTag` sync that feeds `linkPersonSlackTag`.

**Install to Workspace**, then copy the **Bot User OAuth Token** (`xoxb-…`).

### 2. Get the code

```bash
git clone https://github.com/sanity-io/sanity-on-sanity.git
cd sanity-on-sanity
git checkout episode-1
pnpm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in `SANITY_PROJECT_ID`, `SANITY_DATASET`, and `SLACK_BOT_TOKEN`. Never
commit `.env` — it's gitignored.

### 4. Add the schemas to your Studio

Copy the files in `schemas/` into your Studio project and register them in your
schema config, e.g.:

```ts
import person from './schemas/person'
import slackTag from './schemas/slackTag'
import slackEmojiCatalog from './schemas/slackEmojiCatalog'

export const schemaTypes = [person, slackTag, slackEmojiCatalog]
```

If you already have a `person` type, just add the `email` and `slackTags`
fields shown in `schemas/person.ts` rather than replacing it.

### 5. Deploy the functions

The functions are wired up in `sanity.blueprint.ts`. Preview, then deploy:

```bash
pnpm blueprint:plan     # dry-run: shows what will be created/changed
pnpm blueprint:deploy   # creates the functions + robot token
```

> Scheduled (cron) functions require an **org-scoped** blueprint stack. If the
> deploy tells you the stack is project-scoped, run `pnpm exec sanity blueprints
> promote` once — it's a one-way, non-breaking conversion.

### 6. Try it

- **`linkPersonSlackTag`** — make sure you have some `slackTag` documents, then
  create or edit a `person` with a matching email. Within moments their
  `slackTags` array fills in. Check the logs with
  `pnpm exec sanity functions logs linkPersonSlackTag`.
- **`syncSlackEmoji`** — wait for the schedule, or run it locally against the
  emulator with `pnpm exec sanity functions dev`. The `slackEmojiCatalog`
  singleton appears/updates with one entry per custom emoji.

## A note on secrets

`SLACK_BOT_TOKEN` is a secret — anyone holding it can act as your Slack app.
Don't commit it, and never `console.log` a resolved token (see the safety notes
in `functions/lib/slackToken.ts`). If one ever leaks into function logs, rotate
it: Slack app → **OAuth & Permissions** → **Reinstall to Workspace**, then
redeploy.

## Learn more

- [Sanity Functions docs](https://www.sanity.io/docs/compute-and-ai/functions)
- [Blueprints docs](https://www.sanity.io/docs/compute-and-ai/blueprints-cli)
- [Slack Web API](https://api.slack.com/web)
