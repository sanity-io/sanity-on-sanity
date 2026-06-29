import {
  defineBlueprint,
  defineDocumentFunction,
  defineRobotToken,
  defineScheduledFunction,
} from '@sanity/blueprints'

/**
 * Example blueprint that wires up the two functions in this episode.
 *
 * A blueprint is how you declare Sanity Functions and their triggers. The
 * Sanity CLI loads this file at deploy time (`sanity blueprints deploy`).
 *
 * This is a simplified, single-dataset version. Our real blueprint deploys to
 * multiple stacks (production + staging) from one file and is org-scoped — see
 * the README for links to the docs on `blueprints promote` and multi-env
 * deploys.
 */

// Read project + dataset from the environment so nothing is hardcoded.
// Set these before deploying (see `.env.example` and the README).
const PROJECT_ID = process.env.SANITY_PROJECT_ID
const DATASET = process.env.SANITY_DATASET

if (!PROJECT_ID || !DATASET) {
  throw new Error(
    'SANITY_PROJECT_ID and SANITY_DATASET must be set before deploying this blueprint. See .env.example.',
  )
}

export default defineBlueprint({
  resources: [
    // --- 1. Document-triggered function -------------------------------------
    // Fires whenever a `person` document is created or updated and has an
    // email. `!(delta::changedOnly(slackTags))` stops the function from
    // re-triggering on its own writes to `slackTags`. The `projection` is
    // exactly the shape the handler reads off `event.data`.
    defineDocumentFunction({
      name: 'linkPersonSlackTag',
      src: './functions/linkPersonSlackTag',
      event: {
        on: ['create', 'update'],
        filter: '_type == "person" && defined(email) && !(delta::changedOnly(slackTags))',
        projection: '{ _id, email, "slackTagRefs": slackTags[]._ref }',
        // Scope to one dataset so a staging deploy never fires on production.
        resource: { type: 'dataset', id: `${PROJECT_ID}.${DATASET}` },
      },
    }),

    // --- 2. Scheduled (cron) function ---------------------------------------
    // Every 6 hours at :30 (00:30, 06:30, 12:30, 18:30 UTC). Scheduled
    // functions can't be dataset-scoped at the platform level, so the handler
    // reads SANITY_PROJECT_ID + SANITY_DATASET from env and builds its own
    // client. Each function declares exactly the env keys its handler reads.
    defineScheduledFunction({
      name: 'syncSlackEmoji',
      src: './functions/syncSlackEmoji',
      event: { minute: '30', hour: '0,6,12,18', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
      timeout: 60,
      // A robot token gives the scheduled function write access to the dataset.
      robotToken: '$.resources.syncSlackEmojiToken.token',
      env: {
        SANITY_PROJECT_ID: PROJECT_ID,
        SANITY_DATASET: DATASET,
        // Empty-string fallback keeps the deploy from crashing when unset
        // locally; the handler detects the empty case and logs + returns.
        SLACK_BOT_TOKEN: process.env.SLACK_BOT_TOKEN ?? '',
      },
    }),
    defineRobotToken({
      name: 'syncSlackEmojiToken',
      label: 'Sync Slack Emoji',
      memberships: [{ resourceType: 'project', resourceId: PROJECT_ID, roleNames: ['editor'] }],
    }),
  ],
})
