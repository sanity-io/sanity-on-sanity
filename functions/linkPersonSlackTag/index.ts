import { createClient } from '@sanity/client'
import type { DocumentEventHandler } from '@sanity/functions'

interface PersonData {
  _id: string
  email: string
  slackTagRefs?: string[]
}

/**
 * Automatically links a person document to their matching slackTags.
 *
 * Fires on person create/update when email is defined. Finds the person-type
 * slackTag by email, then finds all group-type slackTags whose members array
 * contains the person's Slack user ID. Appends any missing references.
 *
 * This is a *document-triggered* function: the trigger (document type, event,
 * filter, and projection) is declared in `sanity.blueprint.ts`, and the
 * runtime hands us exactly the projected fields on `event.data`.
 */
export const handler: DocumentEventHandler<PersonData> = async ({ context, event }) => {
  const { _id, email, slackTagRefs } = event.data

  if (!email) return

  const client = createClient({
    ...context.clientOptions,
    apiVersion: '2026-02-01',
    useCdn: false,
  })

  // Case-insensitive + whitespace-tolerant match. The slackTag.email field can have
  // mixed casing or stray whitespace (Slack profile data is freeform); matching loosely
  // here closes a gap where a handful of people missed their personal slackTag because
  // of casing/trim mismatches.
  const personTag = await client.fetch<{ _id: string; slackId: string } | null>(
    `*[_type == "slackTag" && tagType == "person" && lower(email) == lower($email)][0]{ _id, slackId }`,
    { email: email.trim() },
  )

  if (!personTag) return

  const groupTags = await client.fetch<Array<{ _id: string }>>(
    `*[_type == "slackTag" && tagType == "group" && $slackId in members]{ _id }`,
    { slackId: personTag.slackId },
  )

  const existingRefs = new Set(slackTagRefs ?? [])
  const newRefs = [personTag._id, ...groupTags.map((g) => g._id)].filter(
    (id) => !existingRefs.has(id),
  )

  if (newRefs.length === 0) return

  await client
    .patch(_id)
    .setIfMissing({ slackTags: [] })
    .append(
      'slackTags',
      newRefs.map((ref) => ({ _type: 'reference', _ref: ref })),
    )
    .commit({ autoGenerateArrayKeys: true })

  console.log(
    `[linkPersonSlackTag] Linked ${_id} to ${newRefs.length} slackTag(s): ${newRefs.join(', ')}`,
  )
}
