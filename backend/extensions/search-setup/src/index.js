import { MeiliSearch } from 'meilisearch';
import { ServiceUnavailableException } from '@directus/api'; 

export default (router, { env, services }) => {
  const client = new MeiliSearch({
    host: env.MEILISEARCH_HOST || 'http://localhost:7700',
    apiKey: env.MEILISEARCH_API_KEY
  });

  const indexName = `${env.MEILISEARCH_INDEX_PREFIX || 'directus_'}memes`;

  // --- Endpoint de configuration initiale ---
  router.post('/meilisearch', async (req, res) => {
    try {
      const index = client.index(indexName);

      // 1️⃣ Définition des champs utilisés par Meilisearch
      await index.updateSearchableAttributes([
        'title',
        'searchable_content',
        'tags',
        'creator'
      ]);

      await index.updateFilterableAttributes([
        'tags',
        'creator_id',
        'status',
        'date_created'
      ]);

      await index.updateSortableAttributes([
        'likes',
        'views',
        'date_created'
      ]);

      // 2️⃣ Récupération des memes publiés
      const { ItemsService } = services;
      const memesService = new ItemsService('memes', {
        knex: services.knex,
        schema: services.schema,
        accountability: req.accountability
      });

      const result = await memesService.readByQuery({
        fields: [
          '*',
          'user_created.id',
          'user_created.first_name',
          'user_created.last_name',
          'tags.tags_id.id',
          'tags.tags_id.name'
        ],
        filter: {
          status: { _eq: 'published' }
        }
      });

      const existingMemes = result?.data || [];

      const documents = existingMemes.map(meme => ({
        id: meme.id,
        title: meme.title || '',
        searchable_content: `${meme.title || ''} ${meme.description || ''}`,
        tags: meme.tags?.map(t => t.tags_id?.name).filter(Boolean) || [],
        creator: `${meme.user_created?.first_name || ''} ${meme.user_created?.last_name || ''}`.trim(),
        creator_id: meme.user_created?.id,
        likes: parseInt(meme.likes) || 0,
        views: parseInt(meme.views) || 0,
        status: meme.status,
        date_created: meme.date_created,
        collection: 'memes'
      }));

      let task = null;
      if (documents.length > 0) {
        task = await index.addDocuments(documents);
      }

      res.json({
        success: true,
        message: 'Index Meilisearch configuré avec succès',
        indexName,
        documentsCount: documents.length,
        taskId: task?.taskUid || null
      });
    } catch (error) {
      console.error('Erreur configuration Meilisearch:', error);
      throw new ServiceUnavailableException(`Erreur configuration Meilisearch: ${error.message}`);
    }
  });

  // --- Endpoint de statut ---
  router.get('/meilisearch/status', async (req, res) => {
    try {
      const health = await client.health();
      const index = client.index(indexName);
      const stats = await index.getStats();

      res.json({
        meilisearch: {
          status: health.status,
          host: env.MEILISEARCH_HOST
        },
        index: {
          name: indexName,
          documentsCount: stats.numberOfDocuments,
          isIndexing: stats.isIndexing,
          lastUpdate: stats.lastUpdate
        }
      });
    } catch (error) {
      res.status(500).json({
        error: 'Impossible de se connecter à Meilisearch',
        details: error.message
      });
    }
  });
};
