# Sanity on Sanity

A behind-the-scenes series where the Sanity team shares **real code** from the
internal apps we run our own company on — small, self-contained pieces you can
read, learn from, and adapt to your own Sanity projects.

Everything here is lifted from **Home** and **Coach**, the two apps our team
uses every day:

- **Home** — our internal employee hub: news, people, teams, policies, and the
  glue that connects them to the tools we already live in (Slack, calendars,
  and more).
- **Coach** — our onboarding and people-development app: plans, templates, and
  reviews built on the same content.

Both are built on the [Sanity App SDK](https://www.sanity.io/docs/app-sdk),
Sanity Studio, and [Sanity Functions](https://www.sanity.io/docs/compute-and-ai/functions).

> [!NOTE]
> This is shared for learning. The code has been trimmed to the parts that are
> safe and useful to publish — anything proprietary or secret (internal token
> brokers, private infrastructure, real project credentials) has been removed
> or replaced with simple, self-contained stand-ins. See each episode's README
> for the specifics.

## How this repo is organized

**Each episode lives on its own branch.** This `main` branch is just the index
you're reading now. To explore an episode, check out its branch — the README on
that branch walks you through what we shared and how to set it up yourself.

```bash
git clone https://github.com/sanity-io/sanity-on-sanity.git
cd sanity-on-sanity
git checkout episode-1   # then read that branch's README
```

## Episodes

| # | Episode | Branch | What's inside |
|---|---------|--------|---------------|
| 1 | **Sanity Functions × Slack** | [`episode-1`](https://github.com/sanity-io/sanity-on-sanity/tree/episode-1) | Two real Sanity Functions that connect content to Slack — one **document-triggered**, one **scheduled (cron)**. Auto-link people to their Slack identity, and mirror your workspace's custom emoji into Sanity. |

_More episodes coming as we share more of what we've built._

## License

[MIT](./LICENSE) — use it, learn from it, build on it.
