/* assets/js/filters.js */

import { $$, $ } from './utils.js';

export class FilterManager {
  constructor(onFilterChange) {
    this.onFilterChange = onFilterChange;
    this.currentFilters = {
      stateFilter: 'all',     // 'all', 'locked', 'unlocked', 'archived', 'favorites', 'trash', 'soon'
      categoryFilter: 'all',  // 'all', 'personal', 'predictions', etc.
      visibilityFilter: 'all',// 'all', 'private', 'public'
      sortBy: 'newest'
    };

    this.initEvents();
  }

  initEvents() {
    // 1. Sidebar/State Tab Clicks
    $$('.filter-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        $$('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        this.currentFilters.stateFilter = tab.dataset.state;
        this.triggerChange();
      });
    });

    // 2. Category Selector Dropdown
    const catSelect = $('#filter-category');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        this.currentFilters.categoryFilter = e.target.value;
        this.triggerChange();
      });
    }

    // 3. Visibility Selector Dropdown
    const visSelect = $('#filter-visibility');
    if (visSelect) {
      visSelect.addEventListener('change', (e) => {
        this.currentFilters.visibilityFilter = e.target.value;
        this.triggerChange();
      });
    }

    // 4. Sort Selector Dropdown
    const sortSelect = $('#sort-by');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.currentFilters.sortBy = e.target.value;
        this.triggerChange();
      });
    }
  }

  setFilterState(state) {
    this.currentFilters.stateFilter = state;
    // Highlight correct tab element
    $$('.filter-tab').forEach(t => {
      if (t.dataset.state === state) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });
    this.triggerChange();
  }

  reset() {
    this.currentFilters = {
      stateFilter: 'all',
      categoryFilter: 'all',
      visibilityFilter: 'all',
      sortBy: 'newest'
    };
    
    // Reset dropdowns
    const catSelect = $('#filter-category');
    const visSelect = $('#filter-visibility');
    const sortSelect = $('#sort-by');
    
    if (catSelect) catSelect.value = 'all';
    if (visSelect) visSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'newest';

    $$('.filter-tab').forEach(t => {
      if (t.dataset.state === 'all') {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    this.triggerChange();
  }

  triggerChange() {
    if (this.onFilterChange) {
      this.onFilterChange(this.currentFilters);
    }
  }
}
