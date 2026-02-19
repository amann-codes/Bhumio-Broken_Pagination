# Broken Pagination — Explanation

## How duplicates are detected and eliminated

- **Stable IDs**: Every item has a globally unique, stable `id`. We never use array index or page position for identity.
- **Deduplication**: We keep a **Set of seen IDs** (`seenIds`) that grows with every fetched page. When a response arrives:
  - We add every returned item’s `id` to `seenIds`.
  - We append to the displayed list **only** items whose `id` is not already in the current list (we use the same “already seen” check via the functional updater so we use the latest state).
- So duplicates (from overlaps or unstable ordering) are **detected by ID** and **eliminated** by never appending an item whose `id` is already in the list. The UI list is built only by appending new IDs; we never show the same `id` twice.

## How state is stored between requests

- **`items`**: Array of items to show. New items are appended as we get them; order is “first time we saw this ID.”
- **`seenIds`**: Set of all item IDs we have ever seen (across all pages). Used for deduplication and for end-of-list detection.
- **`nextPage`**: The next page index to request (0-based). Incremented after each successful request so the next “Load more” fetches the following page.
- **`isLoading`**, **`isExhausted`**, **error**: UI and flow state.

State is updated only after the fetch resolves; we use React’s functional updaters (`setItems(prev => ...)`, `setSeenIds(prev => ...)`) so we always read the latest state and avoid race conditions when multiple updates are applied.

## How end-of-list is detected without a total count

We do **not** use:

- Total item count (we don’t have it).
- “Fewer than 10 items” or array length to decide we’re done.
- A fixed number of empty responses.

We use a single rule:

- **Empty response** → We do **not** consider the list exhausted. We increment `nextPage` and the user can click “Load more” again (the spec says there can be “occasional empty responses before the true end”).
- **Non-empty response** in which **every** item’s `id` is already in `seenIds` (i.e. the response adds **zero new items**) → We treat this as **no more new data** and set **exhausted**. No further requests are needed for “Load more.”

So:

- We stop only when the API returns a non-empty set of items that are all duplicates. That means we’ve already seen everything in that response and, by the rules of the problem, we treat that as “no more new data.”
- We never stop on the first empty response; we keep trying the next page.

This is **logical** (based on “did this response add any new IDs?”) and not heuristic (no “stop after N empties” or “stop when length &lt; 10”).

## Why this is correct under unstable ordering and overlaps

- **Unstable order**: We never depend on position or order. We only care about the set of IDs. New items are those whose ID we haven’t seen; we append them and add their IDs to `seenIds`. Order of the API response doesn’t change correctness.
- **Overlaps**: Overlapping pages return some IDs we’ve already seen. Those are filtered out by the “id not in current list” check, so they are never appended again. The UI stays duplicate-free.
- **Empty before end**: We never set exhausted on an empty response; we only set exhausted when we get a **non-empty** response that contributes zero new IDs. So we don’t stop early.
- **No infinite loop**: We only set exhausted when we get a non-empty response with no new IDs. After that, “Load more” is disabled and we don’t fetch again. We never treat “fewer than 10 items” or “empty once” as end, so we don’t stop too early; we only stop when the response clearly adds nothing new.

## Implementation details (summary)

- **Deduplication**: ID-based only (Set of IDs + filter before appending).
- **State**: Persists across pagination (items, seenIds, nextPage) and is updated via functional updaters where needed to avoid stale closures and races.
- **End detection**: Exhausted when a non-empty response has zero new IDs; empty responses do not set exhausted.
- **Race safety**: A request ID ref ensures only the latest in-flight request updates state; older responses are ignored.
