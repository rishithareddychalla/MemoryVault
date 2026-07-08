/* frontend/src/components/Sidebar.js */

import React from 'react';

export default function Sidebar({ activeView, onViewChange }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { id: 'vault', label: 'My Vault', icon: '📦' },
    { id: 'calendar', label: 'Calendar View', icon: '📅' },
    { id: 'timeline', label: 'Timeline View', icon: '📈' },
    { id: 'gallery', label: 'Media Gallery', icon: '🖼' },
    { id: 'settings', label: 'Settings & Badges', icon: '⚙️' }
  ];

  return (
    <nav className="sidebar-nav" aria-label="Desktop Navigation">
      <div className="logo-container">
        <div className="logo-icon">⏳</div>
        <span>ChronoVault</span>
      </div>

      <ul className="nav-menu">
        {menuItems.map(item => (
          <li key={item.id}>
            <button
              onClick={() => onViewChange(item.id)}
              className={`nav-link ${activeView === item.id ? 'active' : ''}`}
              style={{
                width: '100%',
                background: 'none',
                border: 'none',
                textAlign: 'left',
                fontFamily: 'inherit',
                cursor: 'pointer'
              }}
            >
              <span className="nav-icon" style={{ marginRight: '8px' }}>{item.icon}</span>
              {item.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="nav-footer">
        <p>ChronoVault v1.0.0</p>
        <p style={{ marginTop: '4px' }}>Preserve Today. Unlock Tomorrow.</p>
      </div>
    </nav>
  );
}
