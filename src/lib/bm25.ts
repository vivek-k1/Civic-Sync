/**
 * CivicSync V4 — Native Okapi BM25 retrieval engine.
 *
 * Score(D, Q) = Σ [ IDF(q_i) · ( f(q_i, D) · (k1 + 1) ) /
 *                              ( f(q_i, D) + k1 · (1 − b + b · |D| / avgdl) ) ]
 *
 * with term-frequency saturation k1 = 1.2 and length normalization b = 0.75.
 * IDF uses the standard smoothed form: ln( (N − df + 0.5) / (df + 0.5) + 1 ),
 * which is strictly non-negative. Pure TypeScript — zero dependencies, exact
 * lexical fidelity (no embeddings, no approximation).
 */

export interface BM25Options {
  k1?: number;
  b?: number;
}

export interface BM25Document<TMeta = unknown> {
  id: string;
  text: string;
  meta?: TMeta;
}

export interface BM25Hit<TMeta = unknown> {
  doc: BM25Document<TMeta>;
  score: number;
}

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "for",
  "from", "has", "have", "he", "her", "his", "i", "in", "is", "it", "its",
  "may", "not", "of", "on", "or", "shall", "she", "such", "that", "the",
  "their", "them", "then", "there", "these", "they", "this", "to", "was",
  "were", "which", "who", "will", "with", "would", "any", "all", "if",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export class BM25Index<TMeta = unknown> {
  private readonly k1: number;
  private readonly b: number;
  private readonly docs: BM25Document<TMeta>[];
  /** term → (docIndex → term frequency) */
  private readonly postings = new Map<string, Map<number, number>>();
  private readonly docLengths: number[];
  private readonly avgdl: number;

  constructor(docs: BM25Document<TMeta>[], options: BM25Options = {}) {
    this.k1 = options.k1 ?? 1.2;
    this.b = options.b ?? 0.75;
    this.docs = docs;
    this.docLengths = new Array(docs.length).fill(0);

    docs.forEach((doc, docIndex) => {
      const tokens = tokenize(doc.text);
      this.docLengths[docIndex] = tokens.length;
      for (const token of tokens) {
        let posting = this.postings.get(token);
        if (!posting) {
          posting = new Map<number, number>();
          this.postings.set(token, posting);
        }
        posting.set(docIndex, (posting.get(docIndex) ?? 0) + 1);
      }
    });

    const totalLength = this.docLengths.reduce((sum, len) => sum + len, 0);
    this.avgdl = docs.length > 0 ? totalLength / docs.length : 0;
  }

  get size(): number {
    return this.docs.length;
  }

  private idf(term: string): number {
    const df = this.postings.get(term)?.size ?? 0;
    if (df === 0) return 0;
    const N = this.docs.length;
    return Math.log((N - df + 0.5) / (df + 0.5) + 1);
  }

  /**
   * Score every candidate document against the query and return the topK hits
   * in descending score order. Documents with zero overlap are excluded.
   */
  search(query: string, topK = 8): BM25Hit<TMeta>[] {
    if (this.docs.length === 0) return [];

    const queryTerms = Array.from(new Set(tokenize(query)));
    const scores = new Map<number, number>();

    for (const term of queryTerms) {
      const posting = this.postings.get(term);
      if (!posting) continue;
      const idf = this.idf(term);

      for (const [docIndex, tf] of posting) {
        const dl = this.docLengths[docIndex];
        const norm = 1 - this.b + this.b * (dl / (this.avgdl || 1));
        const saturation = (tf * (this.k1 + 1)) / (tf + this.k1 * norm);
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + idf * saturation);
      }
    }

    return Array.from(scores.entries())
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, topK)
      .map(([docIndex, score]) => ({
        doc: this.docs[docIndex],
        score: Number(score.toFixed(4)),
      }));
  }
}
