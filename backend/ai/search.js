if (require.main === module) {
  require('dotenv').config({ quiet: true });
}

const fs = require('node:fs');

const { createHash } = require('node:crypto');

const MiniSearch = require('minisearch');

const facts = require('./resume.json')
  .concat(require('./documents.json'));

const {
  embed,
  embeddingModel
} = require('./provider');

const file = __dirname + '/vectors.json';

// Prepare searchable documents
const docs = facts.map(f => ({
  id: f.id,

  title: f.title,

  body: [
    f.text,
    f.tags,
    ...(f.tech || [])
  ].join(' ')
}));

// Detect outdated embeddings
const hash = createHash('sha256')
  .update(JSON.stringify([embeddingModel, docs]))
  .digest('hex');

// Vectorless keyword search
const index = new MiniSearch({
  fields: ['title', 'body']
});

index.addAll(docs);

// Normalize vectors for cosine similarity
function unit(v) {
  const n = Math.hypot(...v);

  if (!n) {
    throw Error('Empty vector');
  }

  return v.map(x => x / n);
}

// Generate document embeddings
async function build() {
  const vectors = [];

  for (let i = 0; i < docs.length; i += 8) {
    const batch = docs
      .slice(i, i + 8)
      .map(d => d.title + ' ' + d.body);

    const rows = await embed(batch, true);

    if (!rows) {
      throw Error('Check Cloudflare account ID and token');
    }

    vectors.push(...rows.map(unit));
  }

  fs.writeFileSync(
    file,
    JSON.stringify({ hash, vectors })
  );

  console.log('Indexed', vectors.length, 'records');
}

let vectors;

// Generate index when executed directly
if (require.main === module) {
  build().catch(e => {
    console.error(e.message);
    process.exitCode = 1;
  });
}

// Load index when imported by chatbot
else if (fs.existsSync(file)) {
  try {
    const saved = JSON.parse(
      fs.readFileSync(file, 'utf8')
    );

    if (
      saved.hash === hash &&
      saved.vectors.length === docs.length
    ) {
      vectors = saved.vectors;
    }
  } catch {
    console.warn('Rebuild the vector index');
  }
}

// Hybrid search
module.exports = async function search(q) {
  const ranks = new Map();

  // Reciprocal Rank Fusion
  function add(list) {
    list.slice(0, 6).forEach(({ id }, i) => {
      ranks.set(
        id,
        (ranks.get(id) || 0) + 1 / (61 + i)
      );
    });
  }

  // Method 1: Keyword retrieval
  add(
    index.search(q, {
      boost: {
        title: 2
      }
    })
  );

  // Method 2: Semantic vector retrieval
  if (vectors) {
    try {
      const rows = await embed([q]);

      if (rows) {
        const query = unit(rows[0]);

        const semanticResults = vectors
          .map((v, i) => ({
            id: docs[i].id,

            score: v.reduce(
              (s, x, j) => s + x * query[j],
              0
            )
          }))

          .filter(r => r.score >= 0.45)

          .sort((a, b) => b.score - a.score);

        add(semanticResults);
      }
    } catch {
      console.warn('Using keyword search only');
    }
  }

  // Return top four combined results
  return [...ranks.keys()]
    .sort((a, b) => ranks.get(b) - ranks.get(a))
    .slice(0, 4)
    .map(id => facts.find(f => f.id === id));
};