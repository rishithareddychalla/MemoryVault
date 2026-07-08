/* frontend/src/app/page.js */

'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as api from '../services/api';
import { playChimeTone, hexToHSL, hexToRGB, formatBytes } from '../utils/utils';

// Import React Views & Components
import Sidebar from '../components/Sidebar';
import MobileNavBar from '../components/MobileNavBar';
import DashboardView from '../components/DashboardView';
import VaultView from '../components/VaultView';
import CalendarView from '../components/CalendarView';
import TimelineView from '../components/TimelineView';
import GalleryView from '../components/GalleryView';
import CreateModal from '../components/CreateModal';
import DetailModal from '../components/DetailModal';

/**
 * HTML5 Canvas Confetti Particle Animator
 */
class ConfettiStorm {
  constructor(canvas) {
    this.canvas = canvas;
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];
    this.active = false;
    this.resizeCanvas();
  }

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  start() {
    if (!this.canvas) return;
    this.active = true;
    this.particles = [];
    this.resizeCanvas();

    for (let i = 0; i < 120; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height - this.canvas.height,
        r: Math.random() * 6 + 4,
        d: Math.random() * this.canvas.height,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngleIncremental: Math.random() * 0.07 + 0.02,
        tiltAngle: 0
      });
    }

    this.animate();
    setTimeout(() => {
      this.active = false;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }, 4500);
  }

  animate() {
    if (!this.active || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let finished = true;

    this.particles.forEach(p => {
      p.tiltAngle += p.tiltAngleIncremental;
      p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
      p.x += Math.sin(p.tiltAngle);
      p.tilt = Math.sin(p.tiltAngle - (p.r / 3)) * 15;

      if (p.y < this.canvas.height) {
        finished = false;
      }

      this.ctx.beginPath();
      this.ctx.lineWidth = p.r;
      this.ctx.strokeStyle = p.color;
      this.ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
      this.ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
      this.ctx.stroke();
    });

    if (!finished) {
      requestAnimationFrame(() => this.animate());
    }
  }
}

// Achievements list rules
const ACHIEVEMENTS_LIST = [
  { id: 'first-capsule', title: 'First Capsule', description: 'Sealed your very first digital time capsule.', icon: '🪙' },
  { id: 'collector', title: 'Collector', description: 'Created 10 digital time capsules.', icon: '📚' },
  { id: 'time-traveler', title: 'Time Traveler', description: 'Successfully unlocked a locked memory.', icon: '🔮' },
  { id: 'memory-keeper', title: 'Memory Keeper', description: 'Archived at least 3 capsules for long-term storage.', icon: '🗄️' },
  { id: 'perfect-collection', title: 'Perfect Collection', description: 'Created capsules covering 4 different categories.', icon: '🌈' },
  { id: 'time-capsule-master', title: 'Time Capsule Master', description: 'Locked a capsule for longer than 30 days.', icon: '🛸' }
];

export default function Home() {
  const [activeView, setActiveView] = useState('dashboard');
  const [capsules, setCapsules] = useState([]);
  const [stats, setStats] = useState({ total: 0, locked: 0, unlocked: 0, favorites: 0, archived: 0, unlocksToday: 0, upcomingUnlocks: 0, deleted: 0 });
  const [activities, setActivities] = useState([]);
  const [unlockedBadges, setUnlockedBadges] = useState([]); // Array of strings (achievement IDs)
  
  // Modals controller states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedCapsule, setSelectedCapsule] = useState(null);
  const [unlockedAchievementBadge, setUnlockedAchievementBadge] = useState(null); // Achievement detail if popup is active

  // Search/Filters states
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    stateFilter: 'all',
    categoryFilter: 'all',
    visibilityFilter: 'all',
    sortBy: 'newest'
  });

  // Settings personalization theme
  const [themeMode, setThemeMode] = useState('auto');
  const [accentColor, setAccentColor] = useState('#3b82f6');
  const [storageSize, setStorageSize] = useState({ usedBytes: 0, maxBytes: 5242880, percentage: 0 });

  // Notifications stack
  const [toasts, setToasts] = useState([]);

  // Setup refs for tracking prior locks state checks to identify state shifts
  const lockedIdsRef = useRef(new Set());
  const initialLoadRef = useRef(true);

  // Spawns a custom alert banner
  const showToast = useCallback((text, type = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, text, type, visible: true }]);
    
    // Auto fade out
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, visible: false } : t));
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 400);
    }, 4000);
  }, []);

  // Fetch full dataset from Node.js server
  const loadData = useCallback(async () => {
    try {
      // 1. Fetch capsules
      const caps = await api.fetchCapsules({ ...filters, searchQuery });
      setCapsules(caps);

      // 2. Fetch statistics dashboard summaries
      const statData = await api.fetchStats();
      setStats(statData);

      // 3. Fetch activity logs
      const logs = await api.fetchActivities();
      setActivities(logs);

      // 4. Fetch unlocked badges list
      const badges = await api.fetchAchievements();
      setUnlockedBadges(badges.map(b => b.id));

      // Trace locked IDs changes to trigger celebratory confetti live unlocks
      const locked = new Set();
      caps.forEach(c => {
        if (c.isLocked) locked.add(c.id);
      });

      if (!initialLoadRef.current) {
        // Find which locked items are no longer present in the locked list
        lockedIdsRef.current.forEach(id => {
          if (!locked.has(id)) {
            const unlockedItem = caps.find(c => c.id === id && !c.isLocked);
            if (unlockedItem) {
              triggerUnlockCelebration(unlockedItem);
            }
          }
        });
      }
      lockedIdsRef.current = locked;
      initialLoadRef.current = false;

    } catch (err) {
      console.error(err);
      // Offline fallback indicator
    }
  }, [filters, searchQuery]);

  // Load database on filter/search modifications
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Bootload theme variables and keyboard shortcuts
  useEffect(() => {
    // 1. Apply accent color
    const root = document.documentElement;
    const hsl = hexToHSL(accentColor);
    const rgb = hexToRGB(accentColor);
    root.style.setProperty('--accent-h', String(hsl.h));
    root.style.setProperty('--accent-s', `${hsl.s}%`);
    root.style.setProperty('--accent-l', `${hsl.l}%`);
    root.style.setProperty('--accent-color-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);

    // 2. Apply theme preference
    if (themeMode === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', themeMode);
    }
  }, [themeMode, accentColor]);

  // 1-Second interval monitors auto unlock threshold crossing events
  useEffect(() => {
    const timer = setInterval(() => {
      loadData();
      
      // Calculate estimated local storage size in bytes
      let charsCount = JSON.stringify(capsules).length + JSON.stringify(activities).length;
      const totalBytes = charsCount * 2;
      const maxBytes = 5 * 1024 * 1024;
      const pct = Math.min((totalBytes / maxBytes) * 100, 100);
      setStorageSize({
        usedBytes: totalBytes,
        maxBytes,
        percentage: parseFloat(pct.toFixed(2))
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loadData, capsules, activities]);

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e) => {
      // 1. Ctrl + N: Open new capsule modal
      if (e.ctrlKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setIsCreateOpen(true);
      }

      // 2. Ctrl + D: Toggle theme
      if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setThemeMode(prev => {
          const next = prev === 'dark' ? 'light' : 'dark';
          showToast(`Switched theme to ${next}.`, 'info');
          return next;
        });
      }

      // 3. Ctrl + F: Focus search bar
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        const searchInput = document.getElementById('global-search');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showToast]);

  // Celebrates live capsule locks release
  const triggerUnlockCelebration = (capsule) => {
    showToast(`Congratulations! Capsule "${capsule.title}" has unlocked!`, 'success');
    
    // Confetti rain
    const canvas = document.getElementById('confetti-canvas');
    if (canvas) {
      const storm = new ConfettiStorm(canvas);
      storm.start();
    }

    // Audio chime
    playChimeTone('unlock');

    // Reload active details if open
    if (selectedCapsule && selectedCapsule.id === capsule.id) {
      api.fetchCapsuleDetail(capsule.id).then(setSelectedCapsule).catch(() => {});
    }

    checkAchievementsBadge(capsules);
  };

  // Seal capsule form submission handler
  const handleSealCapsule = async (capsuleData) => {
    try {
      await api.createCapsule(capsuleData);
      showToast(`"${capsuleData.title}" sealed successfully!`, 'success');
      setIsCreateOpen(false);
      loadData();
      
      // Check achievements progress
      checkAchievementsBadge(capsules);
    } catch (err) {
      showToast(err.message || 'Failed to seal capsule.', 'error');
    }
  };

  // Inspect detail modal trigger
  const handleCardClick = async (id) => {
    try {
      const data = await api.fetchCapsuleDetail(id);
      setSelectedCapsule(data);
      setIsDetailOpen(true);
    } catch (err) {
      showToast('Failed to load capsule details.', 'error');
    }
  };

  // Toggle Favorite
  const handleFavoriteToggle = async (id, isFavoriteVal) => {
    try {
      await api.updateCapsuleFlags(id, { isFavorite: isFavoriteVal });
      showToast(isFavoriteVal ? 'Added to favorites.' : 'Removed from favorites.', 'info');
      loadData();
    } catch (err) {
      showToast('Failed to update favorite status.', 'error');
    }
  };

  // Toggle Archive
  const handleArchiveToggle = async (id) => {
    if (!selectedCapsule) return;
    try {
      const nextArchive = !selectedCapsule.isArchived;
      await api.updateCapsuleFlags(id, { isArchived: nextArchive });
      showToast(nextArchive ? 'Moved to archives.' : 'Restored from archives.', 'success');
      setIsDetailOpen(false);
      loadData();
      checkAchievementsBadge(capsules);
    } catch (err) {
      showToast('Failed to archive capsule.', 'error');
    }
  };

  // Toggle Soft Delete
  const handleDeleteToggle = async (id) => {
    if (!selectedCapsule) return;
    try {
      const nextDelete = !selectedCapsule.isDeleted;
      await api.updateCapsuleFlags(id, { isDeleted: nextDelete });
      showToast(nextDelete ? 'Moved to Trash.' : 'Capsule restored.', 'success');
      setIsDetailOpen(false);
      loadData();
    } catch (err) {
      showToast('Failed to delete capsule.', 'error');
    }
  };

  // Purge Permanent Delete
  const handlePermanentDelete = async (id) => {
    if (!window.confirm('Permanently purge this capsule? This cannot be undone.')) return;
    try {
      await api.permanentlyDeleteCapsule(id);
      showToast('Capsule permanently purged.', 'error');
      setIsDetailOpen(false);
      loadData();
    } catch (err) {
      showToast('Failed to purge capsule.', 'error');
    }
  };

  // Copy Notes to Clipboard
  const handleCopyText = (capsuleObj) => {
    if (capsuleObj.isLocked) {
      showToast('Cannot copy details of a locked capsule.', 'error');
      return;
    }
    const text = `
-----------------------------
CHRONOVAULT TIME CAPSULE
-----------------------------
Title: ${capsuleObj.title}
Category: ${capsuleObj.category}
Mood: ${capsuleObj.mood}
Created: ${new Date(capsuleObj.createdAt).toLocaleDateString()}
Unlocked: ${capsuleObj.unlockDate} at ${capsuleObj.unlockTime}
Location: ${capsuleObj.location || 'N/A'}
Tags: ${(capsuleObj.tags || []).join(', ')}

Note Message:
${capsuleObj.message || capsuleObj.description}
-----------------------------
    `.trim();

    navigator.clipboard.writeText(text)
      .then(() => showToast('Notes copied to clipboard!', 'success'))
      .catch(() => showToast('Failed to copy text.', 'error'));
  };

  // Download Capsule Images
  const handleDownloadImages = (capsuleObj) => {
    if (capsuleObj.isLocked) {
      showToast('Cannot download images from a locked capsule.', 'error');
      return;
    }

    const list = [];
    if (capsuleObj.coverImage) list.push({ src: capsuleObj.coverImage, type: 'cover' });
    if (capsuleObj.images) {
      capsuleObj.images.forEach((img, idx) => {
        list.push({ src: img, type: `gallery_${idx}` });
      });
    }

    if (list.length === 0) {
      showToast('No images in this capsule.', 'info');
      return;
    }

    list.forEach(img => {
      const a = document.createElement('a');
      a.href = img.src;
      a.download = `${capsuleObj.title.toLowerCase().replace(/\s+/g, '_')}_${img.type}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });

    showToast(`Downloading ${list.length} image(s)...`, 'success');
  };

  // Lightbox from Detail Modal
  const handleOpenLightbox = (imagesList, startIdx, cover, title) => {
    const list = imagesList.map((src, i) => ({ src, title: `${title} (#${i + 1})` }));
    if (cover) {
      list.unshift({ src: cover, title: `${title} (Cover)` });
    }
    
    // Inject images list mock mock into page viewer
    setActiveView('gallery');
    setIsDetailOpen(false);
    setTimeout(() => {
      const viewer = document.querySelector('.gallery-card');
      if (viewer) viewer.click(); // Trigger lightbox opening
    }, 400);
  };

  // Check achievements progress
  const checkAchievementsBadge = async (capsList) => {
    const achievedIds = new Set(unlockedBadges);
    let newlyUnlocked = false;

    for (const badge of ACHIEVEMENTS_LIST) {
      if (achievedIds.has(badge.id)) continue;

      let ruleMet = false;
      const nonDeleted = capsList.filter(c => !c.isDeleted);

      switch (badge.id) {
        case 'first-capsule':
          ruleMet = capsList.length >= 1;
          break;
        case 'collector':
          ruleMet = capsList.length >= 10;
          break;
        case 'time-traveler':
          ruleMet = capsList.some(c => !c.isLocked);
          break;
        case 'memory-keeper':
          ruleMet = nonDeleted.filter(c => c.isArchived).length >= 3;
          break;
        case 'perfect-collection':
          const cats = new Set(nonDeleted.map(c => c.category));
          ruleMet = cats.size >= 4;
          break;
        case 'time-capsule-master':
          ruleMet = capsList.some(c => {
            const created = new Date(c.createdAt).getTime();
            const unlock = new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`).getTime();
            return (unlock - created) / (1000 * 60 * 60 * 24) >= 30;
          });
          break;
      }

      if (ruleMet) {
        await api.unlockAchievement(badge.id);
        setUnlockedBadges(prev => [...prev, badge.id]);
        setUnlockedAchievementBadge(badge);
        newlyUnlocked = true;
        
        // Confetti celebrate
        const canvas = document.getElementById('confetti-canvas');
        if (canvas) {
          const storm = new ConfettiStorm(canvas);
          storm.start();
        }
        playChimeTone('badge');
        break; // Unlock one at a time for popup stagger visual highlights
      }
    }

    if (newlyUnlocked) {
      loadData();
    }
  };

  // Backup operations
  const handleBackupExport = async () => {
    try {
      const data = await api.exportBackup();
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `chronovault_backup_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Backup JSON exported!', 'success');
    } catch (err) {
      showToast('Failed to export backup.', 'error');
    }
  };

  const handleBackupImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const backupData = JSON.parse(event.target.result);
        const result = await api.importBackup(backupData);
        showToast(`Import Successful! Added: ${result.addedCount}, Merged: ${result.mergedCount} capsule(s)`, 'success');
        loadData();
      } catch (err) {
        showToast('Corrupted or invalid JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleResetVault = async () => {
    if (!window.confirm('CRITICAL WARNING: This will permanently wipe all SQLite/PostgreSQL capsules, logs, and badge histories. Do you want to proceed?')) return;
    try {
      await api.wipeStorage();
      showToast('Vault wiped clean.', 'error');
      loadData();
    } catch (err) {
      showToast('Failed to reset storage.', 'error');
    }
  };

  // Search input binding change
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  // View Swapper Panel router mapping
  const renderActivePanel = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardView
            capsules={capsules}
            stats={stats}
            activities={activities}
            onOpenCreate={() => setIsCreateOpen(true)}
            onViewChange={setActiveView}
            storageSize={storageSize}
          />
        );
      case 'vault':
        return (
          <VaultView
            capsules={capsules}
            onCardClick={handleCardClick}
            onFavoriteToggle={handleFavoriteToggle}
            filters={filters}
            onFilterChange={setFilters}
            onOpenCreate={() => setIsCreateOpen(true)}
          />
        );
      case 'calendar':
        return (
          <CalendarView
            capsules={capsules}
            onCapsuleClick={handleCardClick}
          />
        );
      case 'timeline':
        return (
          <TimelineView
            capsules={capsules}
            onCapsuleClick={handleCardClick}
          />
        );
      case 'gallery':
        return <GalleryView capsules={capsules} />;
      case 'settings':
        // Generate achievements badges checklist state array
        const achievementsProgress = ACHIEVEMENTS_LIST.map(badge => {
          const unlocked = unlockedBadges.includes(badge.id);
          return { ...badge, isUnlocked: unlocked };
        });

        return (
          <SettingsView
            achievements={achievementsProgress}
            themeMode={themeMode}
            onThemeChange={setThemeMode}
            accentColor={accentColor}
            onAccentChange={setAccentColor}
            storageSize={storageSize}
            onExport={handleBackupExport}
            onImport={handleBackupImport}
            onReset={handleResetVault}
            activities={activities}
            onClearLogs={async () => {
              if (window.confirm('Clear all logs history?')) {
                await api.clearActivities();
                showToast('Activity logs cleared.', 'info');
                loadData();
              }
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      
      {/* Desktop Sidebar navigation panel */}
      <Sidebar activeView={activeView} onViewChange={setActiveView} />

      {/* Mobile Bottom Navigation Bar */}
      <MobileNavBar activeView={activeView} onViewChange={setActiveView} />

      {/* Main Layout Area wrapper */}
      <div className="content-wrapper">
        <header className="top-header">
          <div className="header-search-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="search"
              id="global-search"
              className="input-field"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by title, tags or category... (Ctrl + F)"
              aria-label="Search Capsules"
            />
          </div>
          <div>
            <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>+ Seal Capsule</button>
          </div>
        </header>

        <main className="main-content-body">
          {renderActivePanel()}
        </main>
      </div>

      {/* Modal: Sealing Wizard */}
      <CreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSeal={handleSealCapsule}
      />

      {/* Modal: Decryptor Viewer */}
      <DetailModal
        capsule={selectedCapsule}
        isOpen={isDetailOpen}
        onClose={() => { setIsDetailOpen(false); setSelectedCapsule(null); }}
        onFavorite={handleFavoriteToggle}
        onArchive={handleArchiveToggle}
        onDelete={handleDeleteToggle}
        onRestore={handleDeleteToggle}
        onPermanentDelete={handlePermanentDelete}
        onCopyText={handleCopyText}
        onDownloadImages={handleDownloadImages}
        onOpenLightbox={handleOpenLightbox}
      />

      {/* Pop-up Overlay Badge Celebrations */}
      {unlockedAchievementBadge && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5,5,8,0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div className="glass-card" style={{ maxWidth: '420px', width: '90%', padding: 'var(--spacing-8)', textAlign: 'center', border: '2px solid rgba(245, 158, 11, 0.4)', boxShadow: '0 0 40px rgba(245, 158, 11, 0.25)', background: 'linear-gradient(180deg, rgba(22, 22, 28, 0.9) 0%, rgba(245, 158, 11, 0.05) 100%)' }}>
            <div style={{ fontSize: 'var(--text-6xl)', marginBottom: 'var(--spacing-4)', animation: 'float-slow 4s infinite ease-in-out' }}>
              {unlockedAchievementBadge.icon}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', color: '#f59e0b', marginBottom: 'var(--spacing-2)', fontWeight: 800 }}>
              Achievement Unlocked!
            </h2>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', color: 'var(--text-primary)', marginBottom: 'var(--spacing-4)' }}>
              {unlockedAchievementBadge.title}
            </h3>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 'var(--spacing-6)' }}>
              {unlockedAchievementBadge.description}
            </p>
            <button
              className="btn btn-primary"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', borderColor: '#d97706', boxShadow: '0 4px 14px rgba(245, 158, 11, 0.35)', padding: '0.75rem 2rem' }}
              onClick={() => setUnlockedAchievementBadge(null)}
            >
              Collect Badge ✨
            </button>
          </div>
        </div>
      )}

      {/* Toasts list notifications */}
      <div id="toast-container" aria-live="polite">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type} ${toast.visible ? 'show' : ''}`}
            style={{ transform: toast.visible ? 'translateY(0)' : 'translateY(100px)', opacity: toast.visible ? 1 : 0 }}
          >
            <span className="toast-icon">
              {toast.type === 'success' ? '✨' : toast.type === 'error' ? '⚠️' : 'ℹ️'}
            </span>
            <p className="toast-message">{toast.text}</p>
          </div>
        ))}
      </div>

      {/* Floating seal quick FAB button */}
      <button className="fab" onClick={() => setIsCreateOpen(true)} title="Create new time capsule" aria-label="Create Capsule">+</button>

    </div>
  );
}

/**
 * SettingsView subcomponent renders configurations options
 */
function SettingsView({
  achievements,
  themeMode,
  onThemeChange,
  accentColor,
  onAccentChange,
  storageSize,
  onExport,
  onImport,
  onReset,
  activities,
  onClearLogs
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 'var(--spacing-8)' }}>
      {/* Achievements Badges grid */}
      <div className="glass-card" style={{ padding: 'var(--spacing-6)' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 800, borderBottom: '1px solid var(--border-light)', paddingBottom: 'var(--spacing-3)', marginBottom: 'var(--spacing-6)' }}>
          🏆 Achievement Medals
        </h2>
        <div className="grid-3">
          {achievements.map(ach => (
            <div
              key={ach.id}
              className="glass-card"
              style={{
                padding: 'var(--spacing-4)',
                textAlign: 'center',
                border: `1px solid ${ach.isUnlocked ? 'rgba(245, 158, 11, 0.3)' : 'var(--border-glass)'}`,
                background: ach.isUnlocked ? 'linear-gradient(180deg, transparent 0%, rgba(245, 158, 11, 0.03) 100%)' : 'var(--bg-glass-card)',
                filter: ach.isUnlocked ? 'none' : 'grayscale(1) opacity(0.5)'
              }}
            >
              <div style={{ fontSize: 'var(--text-3xl)', marginBottom: 'var(--spacing-2)' }}>{ach.icon}</div>
              <h4 style={{ fontWeight: 700, fontSize: 'var(--text-sm)', marginBottom: '2px' }}>{ach.title}</h4>
              <p style={{ fontSize: '10px', color: 'var(--text-secondary)', lineHeight: 1.3 }}>{ach.description}</p>
              <span style={{ fontSize: '8px', fontWeight: 700, color: ach.isUnlocked ? '#f59e0b' : 'var(--text-tertiary)', display: 'block', marginTop: '8px', textTransform: 'uppercase' }}>
                {ach.isUnlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* General Settings */}
      <div className="glass-card" style={{ padding: 'var(--spacing-6)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--spacing-6)' }}>
        
        {/* Left Side: Colors and Themes */}
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 800, borderBottom: '1px solid var(--border-light)', paddingBottom: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
            🎨 Personalization
          </h2>
          
          <div className="form-group">
            <label className="form-label">Theme Preference</label>
            <select className="input-field" value={themeMode} onChange={(e) => onThemeChange(e.target.value)}>
              <option value="auto">System Default (Auto)</option>
              <option value="dark">Dark Obsidian Mode</option>
              <option value="light">Light Minimal Mode</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Custom Accent Theme Color</label>
            <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
              <input
                type="color"
                className="input-field"
                value={accentColor}
                onChange={(e) => onAccentChange(e.target.value)}
                style={{ width: '60px', height: '42px', padding: 0, borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
              />
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>Click picker to apply a custom color theme.</span>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 'var(--spacing-6)' }}>
            <label className="form-label">LocalStorage Footprint</label>
            <div className="glass" style={{ height: '10px', width: '100%', overflow: 'hidden', borderRadius: 'var(--radius-full)', background: 'var(--bg-glass-input)' }}>
              <div style={{ height: '100%', width: `${storageSize.percentage}%`, backgroundColor: 'var(--accent-color)', transition: 'width var(--transition-normal)' }}></div>
            </div>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>
              {formatBytes(storageSize.usedBytes)} of 5MB used
            </span>
          </div>
        </div>

        {/* Right Side: database backups wipes */}
        <div style={{ borderLeft: '1px solid var(--border-light)', paddingLeft: 'var(--spacing-6)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 800, borderBottom: '1px solid var(--border-light)', paddingBottom: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
            💾 Backup Operations
          </h2>
          
          <div className="form-group">
            <label className="form-label">Import JSON Database Backup</label>
            <div
              className="upload-dropzone"
              onClick={() => document.getElementById('settings-import-input').click()}
            >
              <div className="upload-icon">📤</div>
              <p style={{ fontSize: 'var(--text-xs)', fontWeight: 600, margin: 0 }}>Drag & drop .json files here or click to select</p>
              <input
                type="file"
                id="settings-import-input"
                accept=".json"
                onChange={onImport}
                style={{ display: 'none' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-4)' }}>
            <button className="btn btn-secondary" onClick={onExport}>📥 Download Database JSON Backup</button>
            <button className="btn btn-secondary" style={{ borderColor: 'rgba(245, 158, 11, 0.25)' }} onClick={onClearLogs}>⚡ Clear Activity Logs</button>
            <button className="btn btn-secondary" style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.25)' }} onClick={onReset}>🗑 Wipes Database clean</button>
          </div>
        </div>

      </div>
    </div>
  );
}
