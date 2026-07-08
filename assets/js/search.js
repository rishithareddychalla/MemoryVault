/* assets/js/search.js */

import { debounce, $ } from './utils.js';

export function initSearch(onSearchExecute) {
  const searchInput = $('#global-search');
  if (!searchInput) return;

  // Debounced callback to prevent screen flickering
  const debouncedSearch = debounce((event) => {
    const query = event.target.value;
    if (onSearchExecute) {
      onSearchExecute(query);
    }
  }, 250);

  searchInput.addEventListener('input', debouncedSearch);

  // Setup keyboard shortcut listener focus helper
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });
}
