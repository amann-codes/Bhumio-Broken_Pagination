/**
 * Mock paginated API that simulates unreliable behavior:
 * - Fixed nominal page size 10; may return fewer
 * - Random overlaps between pages
 * - Unstable item order
 * - Occasional empty responses before the true end
 *
 * Total pool size and "true end" are internal; caller has no total count.
 */

const PAGE_SIZE = 10;
const TOTAL_ITEMS = 47; // Arbitrary; API never exposes this.
const EMPTY_BEFORE_END_PROB = 0.15; // Chance of empty response before end.
const OVERLAP_MIN = 0;
const OVERLAP_MAX = 4;
const TRUNCATE_PROB = 0.25; // Chance to return fewer than 10 items.

// Build a stable pool of items with unique IDs (simulates server-side data).
function buildPool() {
  return Array.from({ length: TOTAL_ITEMS }, (_, i) => ({
    id: `item-${String(i).padStart(3, '0')}`,
    label: `Item ${i + 1}`,
  }));
}

const pool = buildPool();

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Simulates network delay.
 */
function delay(ms = 300) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Fetches one page. Page is 0-based.
 * - May return 0 items (empty) even before end.
 * - May return fewer than 10 items.
 * - May include overlapping items with previous pages.
 * - Order is randomized per request.
 */
export async function fetchPage(page) {
  await delay(200 + randomInt(0, 200));

  const start = page * PAGE_SIZE;

  // Occasional empty response before the true end.
  if (start < TOTAL_ITEMS && Math.random() < EMPTY_BEFORE_END_PROB) {
    return { items: [] };
  }

  if (start >= TOTAL_ITEMS) {
    return { items: [] };
  }

  // Overlap: include some items from the previous page.
  const overlap = randomInt(OVERLAP_MIN, OVERLAP_MAX);
  const readStart = Math.max(0, start - overlap);
  const readEnd = Math.min(TOTAL_ITEMS, start + PAGE_SIZE);
  let slice = pool.slice(readStart, readEnd);

  // Random truncation (return fewer than 10).
  if (slice.length === PAGE_SIZE && Math.random() < TRUNCATE_PROB) {
    const keep = randomInt(1, PAGE_SIZE - 1);
    slice = slice.slice(0, keep);
  }

  // Unstable order: shuffle so order is not stable across requests.
  const items = shuffle(slice);
  return { items };
}
