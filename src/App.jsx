import { usePaginatedList } from './hooks/usePaginatedList';

function App() {
  const { items, isLoading, isExhausted, error, loadMore } = usePaginatedList();

  return (
    <div>
      <h1 className="app-title">Broken Pagination</h1>

      {error && <div className="error-msg">{error}</div>}

      <ul className="items-list" aria-label="Item list">
        {items.map((item) => (
          <li key={item.id} className="item">
            <span className="item-id">{item.id}</span>
            <span className="item-label">{item.label}</span>
          </li>
        ))}
      </ul>

      <div className="load-more-wrap">
        {isLoading ? (
          <p className="loading-msg">Loading more items…</p>
        ) : (
          <button
            type="button"
            className="load-more"
            onClick={loadMore}
            disabled={isExhausted}
            aria-disabled={isExhausted}
          >
            {isExhausted ? 'No more items' : 'Load more'}
          </button>
        )}
      </div>
      {isExhausted && items.length > 0 && (
        <p className="end-msg">You’ve reached the end of the list.</p>
      )}
    </div>
  );
}

export default App;
