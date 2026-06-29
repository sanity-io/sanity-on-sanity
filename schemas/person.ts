import { defineField, defineType } from 'sanity'
import { TbUser } from 'react-icons/tb'

/**
 * Person — a single employee.
 *
 * This is a deliberately minimal version of our real `person` type, trimmed to
 * just the fields the `linkPersonSlackTag` function in this episode touches:
 *
 * - `email` — the join key. The function matches it (case-insensitively)
 *   against `slackTag.email` to find the person's Slack identity.
 * - `slackTags` — references to the matching `slackTag` documents. The function
 *   appends to this automatically on create/update; you don't edit it by hand.
 *
 * Add your own fields (name, photo, team, role, …) around these.
 */
export default defineType({
  name: 'person',
  title: 'Person',
  type: 'document',
  icon: TbUser,
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string',
      description: 'Used to match the person to their Slack identity.',
      validation: (Rule) => Rule.email(),
    }),
    defineField({
      name: 'slackTags',
      title: 'Slack tags',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'slackTag' }] }],
      description:
        'Linked Slack identity + group memberships. Maintained automatically by the linkPersonSlackTag function — no need to edit by hand.',
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'email' },
  },
})
