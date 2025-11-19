import { MeiliSearch } from 'meilisearch';

export default ({ action }, { env, services, database, getSchema, logger }) => {
  const client = new MeiliSearch({
    host: env.MEILISEARCH_HOST || 'http://localhost:7700',
    apiKey: env.MEILISEARCH_API_KEY,
  });

  const indexName = `${env.MEILISEARCH_INDEX_PREFIX || 'directus_'}memes`;
  const index = client.index(indexName);

  async function transformMemeForSearch(id, accountability) {
    const schema = await getSchema({ database, accountability });
    const { ItemsService } = services;
    const memes = new ItemsService('memes', { schema, accountability });

    const meme = await memes.readOne(id, {
      fields: [
        '*',
        'user_created.id',
        'user_created.first_name',
        'user_created.last_name',
        'tags.tags_id.id',
        'tags.tags_id.name',
      ],
    });

    if (!meme || meme.status !== 'published') return null;

    return {
      id: meme.id,
      title: meme.title || '',
      searchable_content: `${meme.title || ''} ${meme.description || ''}`.trim(),
      tags: (meme.tags || []).map(t => t?.tags_id?.name).filter(Boolean),
      creator: `${meme.user_created?.first_name || ''} ${meme.user_created?.last_name || ''}`.trim(),
      creator_id: meme.user_created?.id || null,
      likes: Number(meme.likes || 0),
      views: Number(meme.views || 0),
      status: meme.status,
      date_created: meme.date_created,
      collection: 'memes',
    };
  }

  // CREATE
  action('items.create', async (payload, ctx) => {
    if (payload.collection !== 'memes') return;
    try {
      const id = payload.key;
      const doc = await transformMemeForSearch(id, ctx.accountability);
      if (doc) {
        await index.addDocuments([doc]);
        logger.info(`Meilisearch: meme ${id} ajouté`);
      }
    } catch (e) {
      logger.error(`Meilisearch CREATE error: ${e.message}`);
    }
  }, { collection: 'memes' });

  // UPDATE
  action('items.update', async (payload, ctx) => {
    if (payload.collection !== 'memes') return;
    try {
      for (const id of payload.keys || []) {
        const doc = await transformMemeForSearch(id, ctx.accountability);
        if (doc) {
          await index.updateDocuments([doc]);
          logger.info(`Meilisearch: meme ${id} mis à jour`);
        } else {
          await index.deleteDocument(id);
          logger.info(`Meilisearch: meme ${id} supprimé (dépublié)`);
        }
      }
    } catch (e) {
      logger.error(`Meilisearch UPDATE error: ${e.message}`);
    }
  }, { collection: 'memes' });

  // DELETE
  action('items.delete', async payload => {
    if (payload.collection !== 'memes') return;
    try {
      const keys = payload.keys || [];
      if (keys.length) {
        await index.deleteDocuments(keys);
        logger.info(`Meilisearch: memes ${keys.join(', ')} supprimés`);
      }
    } catch (e) {
      logger.error(`Meilisearch DELETE error: ${e.message}`);
    }
  }, { collection: 'memes' });

  logger.info('Hook Meilisearch (memes) prêt 🎯');
};
