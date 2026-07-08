/* frontend/src/components/VaultView.js */

import React from 'react';
import CapsuleCard from './CapsuleCard';

export default function VaultView({
  capsules,
  onCardClick,
  onFavoriteToggle,
  filters,
  onFilterChange,
  onOpenCreate
}) {
  const tabs = [
    { id: 'all', label: 'All', icon: '' },
    { id: 'locked', label: '🔒 Locked', icon: '' },
    { id: 'unlocked', label: '🔓 Unlocked', icon: '' },
    { id: 'soon', label: '⏳ Unlocks Soon', icon: '' },
    { id: 'favorites', label: '❤️ Favorites', icon: '' },
    { id: 'archived', label: '🗄️ Archived', icon: '' },
    { id: 'trash', label: '🗑️ Trash', icon: '', style: { color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.15)' } }
  ];

  const handleTabClick = (tabId) => {
    onFilterChange({ ...filters, stateFilter: tabId });
  };

  const handleCategoryChange = (e) => {
    onFilterChange({ ...filters, categoryFilter: e.target.value });
  };

  const handleVisibilityChange = (e) => {
    onFilterChange({ ...filters, visibilityFilter: e.target.value });
  };

  const handleSortChange = (e) => {
    onFilterChange({ ...filters, sortBy: e.target.value });
  };

  const getEmptyStateDetails = () => {
    if (filters.stateFilter === 'trash') {
      return { icon: '🗑️', title: 'Trash is Empty', desc: 'No deleted time capsules are currently in your recycling bin.' };
    }
    if (filters.stateFilter === 'favorites') {
      return { icon: '❤️', title: 'No Favorites Saved', desc: 'Pin capsules to your favorites to access them quickly here.' };
    }
    if (filters.stateFilter === 'archived') {
      return { icon: '🗄️', title: 'Archives are Empty', desc: 'Move unlocked or locked memories into archives to store them out of active boards.' };
    }
    return { icon: '📦', title: 'No Capsules Found', desc: 'Seal new memories today to populate your digital vaults.' };
  };

  const empty = getEmptyStateDetails();

  return (
    <div>
      {/* Filters Toolbar card */}
      <div className="glass-card" style={{ padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-6)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
        <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* Tab selectors status */}
          <div style={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap' }} role="tablist" aria-label="Capsule Status Filters">
            {tabs.map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={filters.stateFilter === tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`btn btn-secondary ${filters.stateFilter === tab.id ? 'active' : ''}`}
                style={tab.style || {}}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sorting select */}
          <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
            <span className="form-label" style={{ marginBottom: 0 }}>Sort:</span>
            <select
              id="sort-by"
              value={filters.sortBy}
              onChange={handleSortChange}
              className="input-field"
              style={{ width: '160px', padding: '0.5rem 2.2rem 0.5rem 1rem' }}
              aria-label="Sort Capsules By"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="unlock-date">Unlock Date</option>
              <option value="created-date">Creation Date</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="favorites">Favorites First</option>
            </select>
          </div>
        </div>

        {/* Dropdown multi filters */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--spacing-4)', borderTop: '1px solid var(--border-light)', paddingTop: 'var(--spacing-4)' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-category" className="form-label">Category</label>
            <select
              id="filter-category"
              value={filters.categoryFilter}
              onChange={handleCategoryChange}
              className="input-field"
              aria-label="Filter by Category"
            >
              <option value="all">All Categories</option>
              <option value="personal">Personal Keep</option>
              <option value="future-self">Letters to Future Self</option>
              <option value="predictions">Future Predictions</option>
              <option value="bucket-list">Bucket List Logs</option>
              <option value="secret">Confidential Secrets</option>
              <option value="other">Other Memories</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-visibility" className="form-label">Visibility</label>
            <select
              id="filter-visibility"
              value={filters.visibilityFilter}
              onChange={handleVisibilityChange}
              className="input-field"
              aria-label="Filter by Visibility"
            >
              <option value="all">All Visibilities</option>
              <option value="private">Private Lock</option>
              <option value="public">Public Lock</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
            <span className="form-label" style={{ marginBottom: 'var(--spacing-3)', fontWeight: 700, color: 'var(--accent-color)', textTransform: 'none' }}>
              Showing {capsules.length} capsule(s)
            </span>
          </div>
        </div>
      </div>

      {/* Cards list grid container */}
      <div className="capsule-grid" id="vault-grid">
        {capsules.length === 0 ? (
          <div className="empty-state-container" style={{ gridColumn: '1 / -1' }}>
            <div className="empty-state-icon">{empty.icon}</div>
            <h3 className="empty-state-title">{empty.title}</h3>
            <p className="empty-state-desc">{empty.desc}</p>
            {filters.stateFilter !== 'trash' && (
              <button className="btn btn-primary" onClick={onOpenCreate}>
                Seal New Capsule
              </button>
            )}
          </div>
        ) : (
          capsules.map(cap => (
            <CapsuleCard
              key={cap.id}
              capsule={cap}
              onCardClick={onCardClick}
              onFavoriteToggle={onFavoriteToggle}
            />
          ))
        )}
      </div>
    </div>
  );
}
