import { TbMoodSmile } from 'react-icons/tb'
import { defineField, defineType } from 'sanity'

/**
 * Workspace-wide cache of Slack custom emoji.
 *
 * True singleton — exactly one document per dataset, fixed _id `slackEmojiCatalog`.
 * Maintained automatically by the `syncSlackEmoji` scheduled function in this
 * episode, which fetches from Slack `emoji.list` on a schedule and replaces
 * `entries[]` wholesale via `createOrReplace`.
 *
 * Consumed by an emoji picker in the frontend — read `entries[!isAlias]` and
 * feed it into whatever picker component you use.
 *
 * This document is read-only in the Studio. Any manual editing will be
 * overwritten on the next scheduled sync.
 */
export default defineType({
  name: 'slackEmojiCatalog',
  title: 'Slack Emoji Catalog',
  type: 'document',
  icon: TbMoodSmile,
  readOnly: true,
  fields: [
    defineField({
      name: 'entries',
      title: 'Entries',
      description:
        'One item per workspace custom emoji. Aliases point at a target emoji name and reuse its imageUrl.',
      type: 'array',
      readOnly: true,
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Name',
              type: 'string',
              description: 'Slack emoji shortcode without colons, e.g. `tada` or `parrot`.',
            }),
            defineField({
              name: 'imageUrl',
              title: 'Image URL',
              type: 'url',
              description:
                "Resolved image URL. For aliases, this mirrors the target emoji's URL so consumers do not need to chase the alias chain.",
            }),
            defineField({
              name: 'isAlias',
              title: 'Is alias',
              type: 'boolean',
              description: 'True if this emoji is an alias for another emoji in the catalog.',
            }),
            defineField({
              name: 'aliasFor',
              title: 'Alias target',
              type: 'string',
              description: 'When `isAlias` is true, the name of the emoji this aliases.',
              hidden: ({ parent }) => !parent?.isAlias,
            }),
          ],
          preview: {
            select: { name: 'name', isAlias: 'isAlias', aliasFor: 'aliasFor' },
            prepare({ name, isAlias, aliasFor }) {
              return {
                title: `:${name}:`,
                subtitle: isAlias ? `alias for :${aliasFor}:` : 'emoji',
              }
            },
          },
        },
      ],
    }),
    defineField({
      name: 'lastSyncedAt',
      title: 'Last synced at',
      type: 'datetime',
      readOnly: true,
      description: 'Set by the syncSlackEmoji scheduled function on every successful sync.',
    }),
  ],
  preview: {
    select: { entries: 'entries', lastSyncedAt: 'lastSyncedAt' },
    prepare({ entries, lastSyncedAt }) {
      const count = Array.isArray(entries) ? entries.length : 0
      return {
        title: 'Slack Emoji Catalog',
        subtitle: lastSyncedAt
          ? `${count} entries · last synced ${new Date(lastSyncedAt).toLocaleString()}`
          : `${count} entries · never synced`,
      }
    },
  },
})
