# Broken Pagination

Single-page UI that consumes a paginated API with unreliable behavior (overlaps, truncation, empty responses, unstable order). No duplicates, correct end-of-list detection without a total count.

## Run

```bash
npm install
npm run dev
```

Open the URL shown (e.g. http://localhost:5173). Use **Load more** to fetch pages; the list deduplicates by item ID and stops when the API returns no new items.

## Structure

- `src/App.jsx` — UI: list, Load more button, loading/end states
- `src/hooks/usePaginatedList.js` — Pagination state, ID-based deduplication, end detection
- `src/api/mockApi.js` — Mock API (random overlaps, truncation, empty responses)
- `EXPLANATION.md` — How deduplication, state, and end-of-list detection work

## Build

```bash
npm run build
npm run preview   # serve dist/
```
