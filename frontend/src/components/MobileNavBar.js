/* frontend/src/components/MobileNavBar.js */

import React from 'react';

export default function MobileNavBar({ activeView, onViewChange }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { id: 'vault', label: 'Vault', icon: '📦' },
    { id: 'calendar', label: 'Calendar', icon: '📅' },
    { id: 'timeline', label: 'Timeline', icon: '📈' },
    { id: 'gallery', label: 'Gallery', icon: '🖼' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  return (
    <nav className="mobile-nav-bar" aria-label="Mobile Navigation">
      {menuItems.map(item => (
        <button
          key={item.id}
          onClick={() => onViewChange(item.id)}
          className={`nav-link ${activeView === item.id ? 'active' : ''}`}
          style={{
            background: 'none',
            border: 'none',
            fontFamily: 'inherit',
            cursor: 'pointer',
            flex: 1
          }}
        >
          <span className="mobile-nav-icon">{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
