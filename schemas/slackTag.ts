import { defineField, defineType } from 'sanity'
import { TbBrandSlack } from 'react-icons/tb'

/**
 * Slack Tag Schema
 *
 * Represents a Slack identity (person or user group) synced from the Slack API.
 * Person tags map to individual Slack users by email.
 * Group tags map to Slack user groups (e.g. @studio-support).
 *
 * Most fields are readOnly because they're managed by a sync function (not
 * included in this episode — it's a straightforward `users.list` /
 * `usergroups.list` mirror). Person and team/department documents reference
 * these via their `slackTags` array, and the `linkPersonSlackTag` function in
 * this episode keeps that array up to date automatically.
 */
export default defineType({
  name: 'slackTag',
  title: 'Slack Tag',
  type: 'document',
  icon: TbBrandSlack,
  fields: [
    // --- Shared fields ---
    defineField({
      name: 'tagType',
      title: 'Tag Type',
      type: 'string',
      options: { list: ['person', 'group'] },
      validation: (Rule) => Rule.required(),
      readOnly: true,
    }),
    defineField({
      name: 'slackId',
      title: 'Slack ID',
      type: 'string',
      description: 'Slack user ID (U/W prefix) or group ID (S prefix)',
      validation: (Rule) => Rule.required(),
      readOnly: true,
    }),
    defineField({
      name: 'teamId',
      title: 'Slack Workspace ID',
      type: 'string',
      description: 'The Slack workspace this tag belongs to',
      readOnly: true,
    }),
    defineField({
      name: 'name',
      title: 'Display Name',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'guidelines',
      title: 'Guidelines',
      // In our app this is a shared custom Portable Text type; a plain block
      // array keeps this example self-contained.
      type: 'array',
      of: [{ type: 'block' }],
      description:
        'How to use this tag — when to mention it, when not to, who can use it, and any norms or etiquette to follow.',
    }),

    // --- Person-specific fields ---
    defineField({
      name: 'username',
      title: 'Username',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'realName',
      title: 'Real Name',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'displayName',
      title: 'Display Name (Profile)',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'firstName',
      title: 'First Name',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'lastName',
      title: 'Last Name',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'jobTitle',
      title: 'Job Title',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'avatarUrl',
      title: 'Avatar URL',
      type: 'url',
      description: 'Profile image (image_192)',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),
    defineField({
      name: 'timezone',
      title: 'Timezone',
      type: 'string',
      hidden: ({ document }) => document?.tagType !== 'person',
      readOnly: true,
    }),

    // --- Group-specific fields ---
    defineField({
      name: 'handle',
      title: 'Handle',
      type: 'string',
      description: 'The @-mention handle (e.g. studio-support)',
      hidden: ({ document }) => document?.tagType !== 'group',
      readOnly: true,
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      hidden: ({ document }) => document?.tagType !== 'group',
      readOnly: true,
    }),
    defineField({
      name: 'members',
      title: 'Members',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'Slack user IDs of group members',
      hidden: ({ document }) => document?.tagType !== 'group',
      readOnly: true,
    }),

    // --- Sync metadata ---
    defineField({
      name: 'lastSyncedAt',
      title: 'Last Synced',
      type: 'datetime',
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      tagType: 'tagType',
      handle: 'handle',
      email: 'email',
    },
    prepare({ title, tagType, handle, email }) {
      return {
        title: tagType === 'group' ? handle || title || 'Unnamed' : title || 'Unnamed',
        subtitle: tagType === 'group' ? `Group · @${handle || '?'}` : `Person · ${email || ''}`,
      }
    },
  },
  orderings: [
    {
      title: 'Name A-Z',
      name: 'nameAsc',
      by: [{ field: 'name', direction: 'asc' }],
    },
    {
      title: 'Type',
      name: 'tagTypeAsc',
      by: [
        { field: 'tagType', direction: 'asc' },
        { field: 'name', direction: 'asc' },
      ],
    },
  ],
})
