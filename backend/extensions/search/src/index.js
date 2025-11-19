import { MeiliSearch } from 'meilisearch';

export default (router, { env, logger }) => {
  const client = new MeiliSearch({
    host: env.MEILISEARCH_HOST || 'http://localhost:7700',
    apiKey: env.MEILISEARCH_API_KEY,
  });

  const indexName = `${env.MEILISEARCH_INDEX_PREFIX || 'directus_'}memes`;

  router.get('/memes', async (req, res) => {
    try {
      const health = await client.health();
      if (health.status !== 'available') throw new Error('Meilisearch non disponible');

      const index = client.index(indexName);
      await index.getStats();

      const { q, limit = 20, offset = 0, tags, creator, sort } = req.query;

      const searchOptions = {
        limit: parseInt(limit),
        offset: parseInt(offset),
        attributesToRetrieve: ['*'],
        attributesToHighlight: ['title', 'searchable_content'],
        attributesToCrop: ['searchable_content'],
        cropLength: 100,
      };

      const filters = [];
      if (tags) {
        const tagList = Array.isArray(tags) ? tags : [tags];
        filters.push(`tags IN [${tagList.map(t => `"${t}"`).join(',')}]`);
      }
      if (creator) filters.push(`creator_id = "${creator}"`);
      if (filters.length) searchOptions.filter = filters.join(' AND ');

      if (sort) {
        const sortOptions = [];
        sort.split(',').forEach(s => {
          if (s.endsWith('_asc')) sortOptions.push(s.replace('_asc', ':asc'));
          else if (s.endsWith('_desc')) sortOptions.push(s.replace('_desc', ':desc'));
        });
        if (sortOptions.length) searchOptions.sort = sortOptions;
      }

      const results = await index.search(q || '', searchOptions);
      res.json({
        hits: results.hits,
        totalHits: results.estimatedTotalHits,
        query: q,
        processingTimeMs: results.processingTimeMs,
      });
    } catch (error) {
      logger.error('Erreur recherche Meilisearch:', error);
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/memes/suggest', async (req, res) => {
    try {
      const { q, limit = 5 } = req.query;
      if (!q) return res.json({ suggestions: [] });

      const index = client.index(indexName);
      const results = await index.search(q, {
        limit: parseInt(limit),
        attributesToRetrieve: ['id', 'title'],
      });

      res.json({
        suggestions: results.hits.map(hit => ({
          id: hit.id,
          title: hit.title,
        })),
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
};
