import type { Config } from '@/payload-types'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { unstable_cache } from 'next/cache'

type Collection = keyof Config['collections']
type DocumentID = Config['db']['defaultIDType']

async function getDocument(collection: Collection, slug: string, depth = 0) {
  const payload = await getPayload({ config: configPromise })

  const page = await payload.find({
    collection,
    depth,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return page.docs[0]
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug
 */
export const getCachedDocument = (collection: Collection, slug: string) =>
  unstable_cache(async () => getDocument(collection, slug), [collection, slug], {
    tags: [`${collection}_${slug}`],
  })

async function getDocumentByID(collection: Collection, id: DocumentID, depth = 0) {
  const payload = await getPayload({ config: configPromise })

  return payload.findByID({ collection, depth, id })
}

/** Returns a cached document for a Payload relationship value. */
export const getCachedDocumentByID = (collection: Collection, id: DocumentID) =>
  unstable_cache(async () => getDocumentByID(collection, id), [collection, String(id)], {
    tags: [`${collection}_${id}`],
  })
