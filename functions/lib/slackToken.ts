/**
 * Resolves the Slack bot token a function should use to call the Slack Web API.
 *
 * Bot tokens are workspace-wide `xoxb-…` tokens used by functions that act as
 * the Slack app itself — here, `syncSlackEmoji` calling `emoji.list`.
 *
 * ## This demo vs. production
 *
 * This version reads the token straight from the `SLACK_BOT_TOKEN` env var,
 * which the blueprint injects at deploy time. That's all you need to get the
 * example running.
 *
 * In our internal apps this helper does more: bot tokens are short-lived once
 * Slack token rotation is enabled, so production resolves them from a small
 * token-broker service (with refresh-on-use) and falls back to the env var
 * only during migration windows. We've deliberately left that infrastructure
 * out — it's specific to our setup and not the interesting part. The contract
 * is the same: callers get a token string or `null`, and never see how it was
 * obtained.
 *
 * ## Logging safety
 *
 * Treat the returned token as toxic data. Never `console.log` it, never put it
 * in an error message, never spread it into an object that later gets logged.
 * Log env-var *names* ("SLACK_BOT_TOKEN is not set"), never values. If a token
 * ever lands in function logs it can be read by anyone with log access — at
 * which point rotate it immediately (Slack app → OAuth & Permissions →
 * Reinstall to Workspace) and redeploy.
 */
export async function getBotToken(): Promise<string | null> {
  const token = process.env.SLACK_BOT_TOKEN
  return token && token.length > 0 ? token : null
}
