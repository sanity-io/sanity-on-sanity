# Sanity on Sanity

**How the people at Sanity use Sanity to solve real problems**

This series goes inside the applications we build on our own stack, the internal tools that run our company well beyond the marketing site. Each episode, the teams behind them walk through the problems the tools solve, the architecture, and the patterns you can reuse.

This repo is the **code companion** to the series. Whenever an episode has code
worth sharing, it gets its own branch here so you can read it, learn from it,
and adapt it to your own Sanity projects.

> [!NOTE]
> The code here is shared for learning and has been trimmed to the parts that
> are safe to publish — anything proprietary or secret (internal token brokers,
> private infrastructure, real project credentials) has been removed or replaced
> with simple, self-contained stand-ins. Each episode's README spells out
> exactly what changed.

## Watch the series

Each episode of Sanity on Sanity airs in Discord with a live Q&A with the application's builders. The episodes also live on our YouTube.
- 🍿 **Discord** — [Join Server](https://www.sanity.io/community/join)
- 📺 **YouTube** — [@sanity_io](https://www.youtube.com/@sanity_io)

## Episodes

Each episode lives on its own branch; this `main` branch is the index. Different
episodes feature different teams and different parts of Sanity.

| # | Episode | By | Branch |
|---|---------|----|--------|
| 1 | **Sanity on Sanity: How we built a living intranet** | Systems team | [`episode-1`](https://github.com/sanity-io/sanity-on-sanity/tree/episode-1) |

### Episode 1 — How we built a living intranet

Sanity's **Systems team** walks through **Home**, the living intranet the whole
company runs on: news, people, teams, policies, and the glue that connects them
to the tools we already live in — Slack, calendars, and more. We also dip into a
few features from **Coach**, our onboarding and people-development app. Both are
built on the [Sanity App SDK](https://www.sanity.io/docs/app-sdk), Sanity
Studio, and [Sanity Functions](https://www.sanity.io/docs/compute-and-ai/functions).

The [`episode-1`](https://github.com/sanity-io/sanity-on-sanity/tree/episode-1)
branch shares one slice of that build in full: the two Sanity Functions that
keep Home in sync with Slack.

_More episodes — and more teams — to come._

## Explore an episode

```bash
git clone https://github.com/sanity-io/sanity-on-sanity.git
cd sanity-on-sanity
git checkout episode-1   # then read that branch's README
```

## Checkout the Knowledge-base Starter kit
A starter kit you can deploy to build your own intranet:
```bash
https://github.com/sanity-labs/starters/tree/main/knowledge-base
```

## License

[MIT](./LICENSE) — use it, learn from it, build on it.
