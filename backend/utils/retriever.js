// backend/utils/retriever.js
//
// Lightweight, dependency-free retrieval. The knowledge base is small
// (a portfolio, not a library), so a full vector DB would be overkill and
// would only add latency + hosting cost. Instead we score chunks with a
// simple TF-based overlap score, which is fast (sub-millisecond) and keeps
// the chatbot snappy.

const knowledgeBase = require("../data/knowledgeBase");

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "do", "does", "did", "have", "has", "had", "i", "you", "he", "she",
  "it", "we", "they", "what", "when", "where", "who", "whom", "which",
  "how", "why", "can", "could", "would", "should", "will", "shall",
  "to", "of", "in", "on", "at", "for", "with", "about", "as", "by",
  "and", "or", "but", "if", "than", "that", "this", "these", "those",
  "your", "my", "his", "her", "their", "me", "him", "them", "tell",
  "please", "know", "any", "some",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

function scoreChunk(queryTokens, chunk) {
  const chunkTokens = tokenize(chunk.title + " " + chunk.content);
  const chunkTokenSet = new Set(chunkTokens);

  let score = 0;
  for (const qt of queryTokens) {
    if (chunkTokenSet.has(qt)) score += 1;
    // small boost for exact matches in the title (more targeted signal)
    if (chunk.title.toLowerCase().includes(qt)) score += 0.5;
  }
  return score;
}

/**
 * Retrieve the top-K most relevant chunks for a given query.
 * If nothing scores above zero (i.e. the question shares no real overlap
 * with anything in the knowledge base), returns an empty array — this is
 * the signal the chat route uses to detect an off-topic question.
 */
function retrieveRelevantChunks(query, topK = 4) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const scored = knowledgeBase
    .map((chunk) => ({ chunk, score: scoreChunk(queryTokens, chunk) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, topK).map((entry) => entry.chunk);
}

module.exports = { retrieveRelevantChunks };