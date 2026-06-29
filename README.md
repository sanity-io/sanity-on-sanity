# Sanity on Sanity

**How the people at Sanity use Sanity to solve real problems.**

Sanity on Sanity is our series — on Instagram, TikTok, and live streams — where
teams from across the company show what they've actually built on top of Sanity
to run Sanity day to day. Real problems, real content models, real code.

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

Sanity on Sanity airs on Instagram, TikTok, and as live streams.

<!-- TODO: drop in the real handles/links before promoting the repo -->

- 📸 **Instagram** — _@handle_
- 🎵 **TikTok** — _@handle_
- 📺 **Streams** — _link_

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

## License

[MIT](./LICENSE) — use it, learn from it, build on it.
