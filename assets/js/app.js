/* assets/js/app.js */

import { $$, $, createElement, formatDateTime, calculateTimeRemaining, compressImage, fileToBase64, formatBytes } from './utils.js';
import { initStorage, getCapsules, saveCapsules, getSettings, getActivity, clearActivity, wipeStorage, calculateStorageSize } from './storage.js';
import { getCapsuleState, createCapsule, updateCapsule, deleteCapsule, restoreCapsule, permanentlyDeleteCapsule, toggleArchiveCapsule, toggleFavoriteCapsule, getFilteredCapsules, getCapsuleStats } from './capsules.js';
import { updateCountdownDOM, calculateLockProgress, updateProgressCircle } from './countdown.js';
import { initTheme, saveThemeMode, saveAccentColor } from './theme.js';
import { initSearch } from './search.js';
import { FilterManager } from './filters.js';
import { exportToJSON, exportToCSV, triggerPrint, copyCapsuleDetails, downloadCapsuleImages } from './export.js';
import { initImport } from './import.js';
import { HeatmapCalendar } from './calendar.js';
import { HistoryTimeline } from './timeline.js';
import { MediaGallery } from './gallery.js';
import { renderDashboardCharts } from './charts.js';
import { checkAchievements, getAchievementsProgress } from './achievements.js';
import { showToast, openModal, closeModal, createRipple, AudioRecorder, ConfettiStorm } from './ui.js';

// Global variables
let activeView = 'dashboard';
let filterManager = null;
let calendarInstance = null;
let timelineInstance = null;
let galleryInstance = null;
let audioRecorderInstance = null;
let tickingInterval = null;
let currentSelectedCapsuleId = null;

// Temporary attachment stores for form
let formCoverBase64 = null;
let formGalleryBase64 = [];
let formFileAttachment = null;
let formRecordedAudioBase64 = null;

/**
 * App Entry Point
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Storage & Theme Startup
  initStorage();
  initTheme();

  // 2. Navigation Tab Click Event Listeners
  initNavigation();

  // 3. Modals and FAB listeners
  initModals();

  // 4. Form attachments & compression UI links
  initFormUploads();

  // 5. Initialize modules
  initAppModules();

  // 6. Start global intervals
  startTickingLoop();

  // 7. Render initial screen
  renderCurrentView();

  // 8. Bind global keyboard shortcuts
  initKeyboardShortcuts();
});

/**
 * Navigation Router
 */
function initNavigation() {
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.dataset.view;
      switchView(target);
    });
  });

  // Landing page Hero CTA
  const heroCTA = $('#hero-create-btn');
  if (heroCTA) {
    heroCTA.addEventListener('click', (e) => {
      e.preventDefault();
      openModal('modal-create');
    });
  }

  const heroExplore = $('#hero-explore-btn');
  if (heroExplore) {
    heroExplore.addEventListener('click', (e) => {
      e.preventDefault();
      switchView('vault');
    });
  }
}

function switchView(viewName) {
  activeView = viewName;
  
  // Update nav link active highlights
  $$('.nav-link').forEach(l => {
    if (l.dataset.view === viewName) {
      l.classList.add('active');
    } else {
      l.classList.remove('active');
    }
  });

  // Update panels visibility
  $$('.view-panel').forEach(p => {
    p.classList.remove('active');
  });

  const targetPanel = $(`#view-${viewName}`);
  if (targetPanel) {
    targetPanel.classList.add('active');
  }

  // Reload data for target view
  renderCurrentView();
}

/**
 * Initialize Modals, CTA Buttons, FAB
 */
function initModals() {
  // Global buttons ripple effect binding
  document.body.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn') || e.target.closest('.btn')) {
      const btn = e.target.classList.contains('btn') ? e.target : e.target.closest('.btn');
      createRipple({ currentTarget: btn, clientX: e.clientX, clientY: e.clientY });
    }
  });

  // FAB clicks
  const fab = $('#global-fab');
  if (fab) {
    fab.addEventListener('click', () => openModal('modal-create'));
  }

  // Close modals clicking overlays
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

  // Close button bindings inside modals
  $$('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      const overlay = btn.closest('.modal-overlay');
      if (overlay) closeModal(overlay.id);
    });
  });
}

/**
 * Audio Recording, Image resizer attachments
 */
function initFormUploads() {
  const coverInput = $('#create-cover');
  const galleryInput = $('#create-images');
  const fileInput = $('#create-file');

  // Drag and drop areas setup
  setupDragAndDropZone($('#cover-dropzone'), coverInput, async (file) => {
    formCoverBase64 = await compressImage(file, 1200, 600, 0.7);
    showToast('Cover image compressed and cached.', 'success');
    updateUploadStatusText('cover-status', file.name);
  });

  setupDragAndDropZone($('#gallery-dropzone'), galleryInput, async (file) => {
    const base64 = await compressImage(file, 1000, 1000, 0.75);
    formGalleryBase64.push(base64);
    showToast(`Gallery image cached (${formGalleryBase64.length} total).`, 'success');
    updateUploadStatusText('gallery-status', `${formGalleryBase64.length} image(s) uploaded`);
  });

  setupDragAndDropZone($('#file-dropzone'), fileInput, async (file) => {
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Attachments are strictly capped at 1.5MB to save local storage.', 'error');
      return;
    }
    const base64 = await fileToBase64(file);
    formFileAttachment = {
      name: file.name,
      type: file.type,
      data: base64,
      size: file.size
    };
    showToast('File attachment cached.', 'success');
    updateUploadStatusText('file-status', `${file.name} (${formatBytes(file.size)})`);
  });

  // Traditional inputs change backups
  if (coverInput) {
    coverInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        formCoverBase64 = await compressImage(file, 1200, 600, 0.7);
        showToast('Cover image compressed.', 'success');
        updateUploadStatusText('cover-status', file.name);
      }
    });
  }

  if (galleryInput) {
    galleryInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files);
      for (const file of files) {
        const base64 = await compressImage(file, 1000, 1000, 0.75);
        formGalleryBase64.push(base64);
      }
      showToast(`${files.length} Gallery image(s) processed.`, 'success');
      updateUploadStatusText('gallery-status', `${formGalleryBase64.length} image(s) uploaded`);
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 1.5 * 1024 * 1024) {
          showToast('File attachments are capped at 1.5MB.', 'error');
          e.target.value = '';
          return;
        }
        const base64 = await fileToBase64(file);
        formFileAttachment = {
          name: file.name,
          type: file.type,
          data: base64,
          size: file.size
        };
        showToast('Attachment processed.', 'success');
        updateUploadStatusText('file-status', `${file.name} (${formatBytes(file.size)})`);
      }
    });
  }

  // Audio recording initialization
  audioRecorderInstance = new AudioRecorder(
    $('#audio-visualizer-canvas'),
    $('#btn-audio-record-start'),
    $('#btn-audio-record-stop'),
    $('#audio-recording-duration')
  );

  window.addEventListener('audioRecorded', (e) => {
    formRecordedAudioBase64 = e.detail;
    $('#audio-saved-indicator').style.display = 'inline-block';
  });

  // Modal Submit creation hook
  const createForm = $('#capsule-creation-form');
  if (createForm) {
    createForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCapsuleCreationSubmit();
    });
  }
}

function setupDragAndDropZone(zone, fileInput, onProcessedCallback) {
  if (!zone || !fileInput) return;

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) {
      onProcessedCallback(file);
    }
  });

  zone.addEventListener('click', () => {
    fileInput.click();
  });
}

function updateUploadStatusText(id, text) {
  const elem = document.getElementById(id);
  if (elem) {
    elem.textContent = text;
    elem.style.color = 'var(--accent-color)';
  }
}

function clearFormAttachments() {
  formCoverBase64 = null;
  formGalleryBase64 = [];
  formFileAttachment = null;
  formRecordedAudioBase64 = null;
  
  if (audioRecorderInstance) {
    audioRecorderInstance.clear();
  }

  const coverStatus = $('#cover-status');
  const galleryStatus = $('#gallery-status');
  const fileStatus = $('#file-status');
  const audioSaved = $('#audio-saved-indicator');

  if (coverStatus) coverStatus.textContent = 'Drag & drop cover banner image here, or click to browse';
  if (galleryStatus) galleryStatus.textContent = 'Drag & drop multiple gallery images here';
  if (fileStatus) fileStatus.textContent = 'Drag & drop file attachments (PDF, Zip, Doc up to 1.5MB)';
  if (audioSaved) audioSaved.style.display = 'none';

  $$('#cover-status, #gallery-status, #file-status').forEach(el => el.style.color = '');
}

/**
 * Handle Capsule Builder form seals
 */
function handleCapsuleCreationSubmit() {
  const title = $('#create-title').value.trim();
  const desc = $('#create-desc').value.trim();
  const message = $('#create-message').value.trim();
  const unlockDate = $('#create-unlock-date').value;
  const unlockTime = $('#create-unlock-time').value || '00:00';
  const category = $('#create-category').value;
  const mood = $('#create-mood').value;
  const color = $('#create-color').value;
  const icon = $('#create-icon').value;
  const visibility = $('#create-visibility').value;
  const isFavorite = $('#create-favorite').checked;
  const tagsStr = $('#create-tags').value.trim();

  // Enforce validation
  if (!title) {
    showToast('A capsule title is strictly required.', 'error');
    $('#create-title').classList.add('shake');
    setTimeout(() => $('#create-title').classList.remove('shake'), 400);
    return;
  }

  if (!unlockDate) {
    showToast('Unlock date is required.', 'error');
    $('#create-unlock-date').classList.add('shake');
    setTimeout(() => $('#create-unlock-date').classList.remove('shake'), 400);
    return;
  }

  // Check if unlock date is in past
  const targetDate = new Date(`${unlockDate}T${unlockTime}:00`);
  if (targetDate <= new Date()) {
    showToast('Unlock time must represent a future timestamp.', 'error');
    $('#create-unlock-date').classList.add('shake');
    setTimeout(() => $('#create-unlock-date').classList.remove('shake'), 400);
    return;
  }

  // Parse tags
  const tags = tagsStr 
    ? tagsStr.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag.length > 0)
    : [];

  try {
    const capsuleData = {
      title,
      description: desc,
      message,
      unlockDate,
      unlockTime,
      category,
      mood,
      color,
      icon,
      visibility,
      isFavorite,
      tags,
      coverImage: formCoverBase64,
      images: formGalleryBase64,
      audio: formRecordedAudioBase64,
      file: formFileAttachment,
      location: $('#create-location').value.trim()
    };

    const sealed = createCapsule(capsuleData);
    showToast(`"${sealed.title}" successfully sealed and cached!`, 'success');
    
    // Check achievements
    checkAchievements(getCapsules());

    // Reset Form
    $('#capsule-creation-form').reset();
    clearFormAttachments();
    
    closeModal('modal-create');
    
    // Refresh display
    renderCurrentView();
  } catch (err) {
    console.error(err);
    showToast('localStorage capacity exceeded. Try using smaller attachment files.', 'error');
  }
}

/**
 * Initialize modular JS elements
 */
function initAppModules() {
  // Filters Setup
  filterManager = new FilterManager(() => {
    // Refresh card lists on filters changes
    if (activeView === 'vault') {
      renderVaultView();
    }
  });

  // Search input live hooks
  initSearch((query) => {
    if (activeView === 'vault') {
      renderVaultView();
    }
  });

  // Backup file inputs
  initImport(() => {
    renderCurrentView();
  });

  // Settings Accents Picker & Reset listeners
  const colorPicker = $('#settings-accent');
  if (colorPicker) {
    const currentSettings = getSettings();
    colorPicker.value = currentSettings.accentColor || '#3b82f6';
    colorPicker.addEventListener('input', (e) => {
      saveAccentColor(e.target.value);
    });
  }

  const themeSelector = $('#settings-theme');
  if (themeSelector) {
    const currentSettings = getSettings();
    themeSelector.value = currentSettings.theme || 'auto';
    themeSelector.addEventListener('change', (e) => {
      saveThemeMode(e.target.value);
      renderCurrentView();
    });
  }

  // Backup buttons links
  const btnExportJson = $('#settings-btn-export-json');
  if (btnExportJson) btnExportJson.addEventListener('click', exportToJSON);

  const btnExportCsv = $('#settings-btn-export-csv');
  if (btnExportCsv) btnExportCsv.addEventListener('click', exportToCSV);

  const btnClearLogs = $('#settings-btn-clear-logs');
  if (btnClearLogs) {
    btnClearLogs.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear the recent activity history?')) {
        clearActivity();
        showToast('Activity history cleared.', 'info');
        renderCurrentView();
      }
    });
  }

  const btnResetVault = $('#settings-btn-wipe');
  if (btnResetVault) {
    btnResetVault.addEventListener('click', () => {
      if (confirm('CRITICAL WARNING: This will permanently wipe all local storage data, capsules, images and achievements. Do you want to proceed?')) {
        wipeStorage();
        showToast('Vault database purged to defaults.', 'error');
        window.location.reload();
      }
    });
  }
}

/**
 * Primary View Swapper & Core Renderer
 */
function renderCurrentView() {
  const capsules = getCapsules();

  switch (activeView) {
    case 'dashboard':
      renderDashboardView(capsules);
      break;
    case 'vault':
      renderVaultView();
      break;
    case 'calendar':
      renderCalendarView(capsules);
      break;
    case 'timeline':
      renderTimelineView(capsules);
      break;
    case 'gallery':
      renderGalleryView(capsules);
      break;
    case 'settings':
      renderSettingsView(capsules);
      break;
  }
}

/**
 * Dashboard View Builder
 */
function renderDashboardView(capsules) {
  const stats = getCapsuleStats();
  
  // Show Landing Hero screen if no capsules exist
  const landingHero = $('#dashboard-landing-hero');
  const dashboardDetails = $('#dashboard-details-view');

  if (stats.total === 0 && stats.deleted === 0) {
    if (landingHero) landingHero.style.display = 'block';
    if (dashboardDetails) dashboardDetails.style.display = 'none';
    return;
  }

  if (landingHero) landingHero.style.display = 'none';
  if (dashboardDetails) dashboardDetails.style.display = 'grid';

  // Fill Stats Grid numbers
  const totalVal = $('#stat-val-total');
  const lockedVal = $('#stat-val-locked');
  const unlockedVal = $('#stat-val-unlocked');
  const favesVal = $('#stat-val-favorites');
  const archivedVal = $('#stat-val-archived');
  const todayVal = $('#stat-val-today-unlocks');

  if (totalVal) totalVal.textContent = String(stats.total);
  if (lockedVal) lockedVal.textContent = String(stats.locked);
  if (unlockedVal) unlockedVal.textContent = String(stats.unlocked);
  if (favesVal) favesVal.textContent = String(stats.favorites);
  if (archivedVal) archivedVal.textContent = String(stats.archived);
  if (todayVal) todayVal.textContent = String(stats.unlocksToday);

  // Render recent activities
  renderActivitiesList();

  // Render charts (Chart.js wrapper)
  if (typeof renderDashboardCharts === 'function') {
    renderDashboardCharts(capsules);
  }
}

function renderActivitiesList() {
  const list = $('#dashboard-activity-list');
  if (!list) return;
  list.innerHTML = '';

  const activities = getActivity().slice(0, 10); // Show only top 10 logs

  if (activities.length === 0) {
    list.appendChild(createElement('p', { style: 'font-size: var(--text-xs); color: var(--text-tertiary); text-align: center; padding: var(--spacing-4) 0;' }, 'No activity recorded yet.'));
    return;
  }

  activities.forEach(act => {
    const timeText = new Date(act.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date(act.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    
    let actionText = '';
    switch (act.type) {
      case 'create': actionText = `Sealed capsule <span>${act.title}</span>`; break;
      case 'unlock': actionText = `Unlocked capsule <span>${act.title}</span>`; break;
      case 'modify': actionText = `Modified metadata of <span>${act.title}</span>`; break;
      case 'archive': actionText = `Moved <span>${act.title}</span> to cold storage`; break;
      case 'delete': actionText = `Moved <span>${act.title}</span> to trash`; break;
      case 'restore': actionText = `Restored <span>${act.title}</span> from trash`; break;
      case 'favorite': actionText = `Toggled favorite for <span>${act.title}</span>`; break;
      case 'import': actionText = act.title; break;
      case 'achievement': actionText = `Earned Badge: <span>${act.title}</span>`; break;
      default: actionText = act.title;
    }

    const item = createElement('div', { class: 'activity-item' }, [
      createElement('span', { class: ['activity-dot', act.type || 'create'] }),
      createElement('div', { class: 'activity-content' }, [
        createElement('p', { class: 'activity-text' }, actionText),
        createElement('span', { class: 'activity-time' }, timeText)
      ])
    ]);

    list.appendChild(item);
  });
}

/**
 * Capsules Grid View Builder
 */
function renderVaultView() {
  const container = $('#vault-grid');
  if (!container) return;
  container.innerHTML = '';

  const filters = filterManager ? filterManager.currentFilters : {};
  const searchInput = $('#global-search');
  const searchQuery = searchInput ? searchInput.value : '';

  const list = getFilteredCapsules({
    ...filters,
    searchQuery
  });

  // Display count of results
  const resultCount = $('#vault-result-count');
  if (resultCount) {
    resultCount.textContent = `Showing ${list.length} capsule(s)`;
  }

  if (list.length === 0) {
    const emptyIcon = filters.stateFilter === 'trash' ? '🗑️' : (filters.stateFilter === 'favorites' ? '❤️' : '📦');
    const emptyTitle = filters.stateFilter === 'trash' ? 'Trash is Empty' : (filters.stateFilter === 'favorites' ? 'No Favorites Saved' : 'No Capsules Found');
    const emptyDesc = searchQuery ? 'Try widening your search terms or checking different filters.' : 'Seal memories today to build your vault collection.';

    const empty = createElement('div', { class: 'empty-state-container', style: 'grid-column: 1 / -1;' }, [
      createElement('div', { class: 'empty-state-icon' }, emptyIcon),
      createElement('h3', { class: 'empty-state-title' }, emptyTitle),
      createElement('p', { class: 'empty-state-desc' }, emptyDesc),
      filters.stateFilter !== 'trash' ? createElement('button', {
        class: ['btn', 'btn-primary'],
        onclick: () => openModal('modal-create')
      }, 'Seal New Capsule') : null
    ]);
    container.appendChild(empty);
    return;
  }

  list.forEach(c => {
    const state = getCapsuleState(c);
    const isLocked = state === 'locked' || state === 'unlocking-soon';
    
    // Countdown details
    const remaining = calculateTimeRemaining(c.unlockDate, c.unlockTime);
    
    // Progress Ring configurations
    const elapsedPercentage = calculateLockProgress(c.createdAt, c.unlockDate, c.unlockTime);

    // Card card elements
    const card = createElement('div', {
      class: ['glass-card', 'capsule-card', state],
      dataset: { id: c.id },
      onclick: (e) => {
        // Stop click triggers if toggling favorite button
        if (e.target.closest('.card-favorite-btn')) return;
        openCapsuleDetails(c.id);
      }
    }, [
      // Favorite toggles
      createElement('button', {
        class: ['card-favorite-btn', c.isFavorite ? 'active' : ''],
        title: c.isFavorite ? 'Remove from favorites' : 'Mark as favorite',
        onclick: (e) => {
          e.preventDefault();
          const active = toggleFavoriteCapsule(c.id);
          e.currentTarget.classList.toggle('active', active);
          showToast(active ? 'Added to favorites.' : 'Removed from favorites.', 'info');
          // If in favorites view, refresh layout immediately
          if (filters.stateFilter === 'favorites') {
            renderVaultView();
          }
        }
      }, '♥'),
      // Category label tag
      createElement('span', { class: 'card-category-badge' }, [
        createElement('span', {}, c.icon || '📦'),
        c.category
      ]),
      // Card Cover image
      createElement('div', { class: 'card-cover-wrapper' }, 
        c.coverImage 
          ? [createElement('img', { class: 'card-cover', src: c.coverImage, alt: c.title, loading: 'lazy' })]
          : [createElement('div', { class: 'card-cover-fallback' }, c.icon || '📦')]
      ),
      // Card Body content
      createElement('div', { class: 'card-body' }, [
        createElement('div', { class: 'card-header-row' }, [
          createElement('span', { class: 'card-emoji' }, c.icon || '📦'),
          createElement('h3', { class: 'card-title' }, c.title)
        ]),
        createElement('p', { class: 'card-desc' }, c.description || 'No description provided.'),
        
        // Footer layout
        createElement('div', { class: 'card-footer' }, [
          createElement('div', { class: 'card-date-info' }, [
            createElement('span', { class: 'card-date-label' }, isLocked ? 'Unlocks' : 'Unlocked'),
            createElement('span', { class: 'card-date-val' }, c.unlockDate)
          ]),
          createElement('div', { class: 'card-status-container' }, [
            // Circular progress SVG
            createElement('div', { class: 'progress-ring-container' }, [
              createElement('svg', { class: 'progress-ring-svg', viewBox: '0 0 36 36' }, [
                createElement('circle', { class: 'progress-ring-track', cx: '18', cy: '18', r: '16' }),
                createElement('circle', {
                  class: 'progress-ring-bar',
                  cx: '18',
                  cy: '18',
                  r: '16',
                  style: `stroke-dasharray: 100.53; stroke-dashoffset: ${100.53 - (elapsedPercentage / 100) * 100.53};`
                })
              ]),
              createElement('span', { class: 'progress-ring-icon' }, isLocked ? '🔒' : '🔓')
            ])
          ])
        ])
      ]),
      // Live Card ticking countdown footer overlays for locked states
      isLocked ? createElement('div', { class: 'card-countdown-overlay' }, [
        createElement('div', { class: 'card-countdown-grid', dataset: { id: c.id } }, [
          createElement('div', { class: ['card-countdown-unit', 'col-y'] }, [
            createElement('span', { class: ['card-countdown-num', 'count-y'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Yrs')
          ]),
          createElement('div', { class: ['card-countdown-unit', 'col-mo'] }, [
            createElement('span', { class: ['card-countdown-num', 'count-mo'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Mths')
          ]),
          createElement('div', { class: 'card-countdown-unit' }, [
            createElement('span', { class: ['card-countdown-num', 'count-d'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Days')
          ]),
          createElement('div', { class: 'card-countdown-unit' }, [
            createElement('span', { class: ['card-countdown-num', 'count-h'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Hrs')
          ]),
          createElement('div', { class: 'card-countdown-unit' }, [
            createElement('span', { class: ['card-countdown-num', 'count-m'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Min')
          ]),
          createElement('div', { class: 'card-countdown-unit' }, [
            createElement('span', { class: ['card-countdown-num', 'count-s'] }, '00'),
            createElement('span', { class: 'card-countdown-lbl' }, 'Sec')
          ])
        ])
      ]) : null
    ]);

    // Force run single update loop for correct countdown start numbers immediately
    if (isLocked) {
      updateCountdownDOM(card.querySelector('.card-countdown-grid'), remaining);
    }

    container.appendChild(card);
  });
}

/**
 * Calendar Heatmap Builder
 */
function renderCalendarView(capsules) {
  if (!calendarInstance) {
    calendarInstance = new HeatmapCalendar('#calendar-root', capsules, (dateStr) => {
      // Filter list of card items by date selected
      const list = capsules.filter(c => !c.isDeleted && (c.unlockDate === dateStr || c.createdAt.split('T')[0] === dateStr));
      renderCalendarCapsulesList(list);
    });
  } else {
    calendarInstance.setCapsules(capsules);
  }
  
  calendarInstance.render();
  // Clear details list on monthly shifts
  renderCalendarCapsulesList([]);
}

function renderCalendarCapsulesList(list) {
  const container = $('#calendar-details-list');
  if (!container) return;
  container.innerHTML = '';

  if (list.length === 0) {
    container.appendChild(createElement('p', {
      style: 'text-align: center; color: var(--text-tertiary); font-size: var(--text-sm); padding: var(--spacing-6);'
    }, 'Select highlighted days in the calendar above to list related milestones.'));
    return;
  }

  const grid = createElement('div', { class: 'capsule-grid' });
  container.appendChild(grid);

  list.forEach(c => {
    // Generate mini horizontal details strip cards
    const state = getCapsuleState(c);
    const isLocked = state === 'locked' || state === 'unlocking-soon';
    
    const card = createElement('div', {
      class: 'glass-card',
      style: 'padding: var(--spacing-4); cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-4);',
      onclick: () => openCapsuleDetails(c.id)
    }, [
      createElement('div', { style: 'display: flex; align-items: center; gap: var(--spacing-3);' }, [
        createElement('span', { style: 'font-size: var(--text-xl);' }, c.icon || '📦'),
        createElement('div', {}, [
          createElement('h4', { style: 'font-weight: 700; font-size: var(--text-sm);' }, c.title),
          createElement('span', { class: 'form-label', style: 'font-size: 9px;' }, `Category: ${c.category}`)
        ])
      ]),
      createElement('div', {}, [
        createElement('span', { class: ['badge', isLocked ? 'badge-outline' : 'btn-primary'], style: 'font-size: 10px;' }, isLocked ? '🔒 Encrypted' : '🔓 Decrypted')
      ])
    ]);
    grid.appendChild(card);
  });
}

/**
 * Timeline Builder
 */
function renderTimelineView(capsules) {
  if (!timelineInstance) {
    timelineInstance = new HistoryTimeline('#timeline-root', capsules, (capsuleId) => {
      openCapsuleDetails(capsuleId);
    });
  } else {
    timelineInstance.setCapsules(capsules);
  }
  timelineInstance.render();
}

/**
 * Masonry Gallery Builder
 */
function renderGalleryView(capsules) {
  if (!galleryInstance) {
    galleryInstance = new MediaGallery('#gallery-root', capsules);
  } else {
    galleryInstance.setCapsules(capsules);
  }
  galleryInstance.render();
}

/**
 * Settings Details panel updates
 */
function renderSettingsView(capsules) {
  // Show storage usage details
  const storageVal = $('#settings-storage-val');
  if (storageVal) {
    const footprint = calculateStorageSize();
    storageVal.textContent = `${formatBytes(footprint.usedBytes)} of ${formatBytes(footprint.maxBytes)} used`;
  }

  // Load achievement badges checklist progress lists
  const achievementsContainer = $('#achievements-badges-grid');
  if (achievementsContainer) {
    achievementsContainer.innerHTML = '';
    const progress = getAchievementsProgress(capsules);

    progress.forEach(ach => {
      const card = createElement('div', {
        class: ['glass-card', 'achievement-badge-card'],
        style: `padding: var(--spacing-4); text-align: center; border: 1px solid ${ach.isUnlocked ? 'rgba(245, 158, 11, 0.3)' : 'var(--border-glass)'}; background: ${ach.isUnlocked ? 'linear-gradient(180deg, transparent 0%, rgba(245, 158, 11, 0.03) 100%)' : 'var(--bg-glass-card)'}; filter: ${ach.isUnlocked ? 'none' : 'grayscale(1) opacity(0.5)'};`
      }, [
        createElement('div', { style: 'font-size: var(--text-3xl); margin-bottom: var(--spacing-2);' }, ach.icon),
        createElement('h4', { style: 'font-weight: 700; font-size: var(--text-sm); margin-bottom: 2px;' }, ach.title),
        createElement('p', { style: 'font-size: 10px; color: var(--text-secondary); line-height: 1.3;' }, ach.description),
        ach.isUnlocked 
          ? createElement('span', { style: 'font-size: 8px; font-weight: 700; color: #f59e0b; display: block; margin-top: var(--spacing-2); text-transform: uppercase;' }, `Unlocked ${new Date(ach.unlockedAt).toLocaleDateString()}`)
          : createElement('span', { style: 'font-size: 8px; font-weight: 700; color: var(--text-tertiary); display: block; margin-top: var(--spacing-2); text-transform: uppercase;' }, 'Locked')
      ]);
      achievementsContainer.appendChild(card);
    });
  }
}

/**
 * Open Capsule Details View Overlay Modals
 */
function openCapsuleDetails(id) {
  const capsules = getCapsules();
  const cap = capsules.find(c => c.id === id);
  if (!cap) return;

  currentSelectedCapsuleId = id;
  const state = getCapsuleState(cap);
  const isLocked = state === 'locked' || state === 'unlocking-soon';

  const modal = $('#modal-detail');
  if (!modal) return;

  // Clear modal contents & build dynamic views depending on Lock Status
  const body = modal.querySelector('.modal-body');
  if (!body) return;
  body.innerHTML = '';

  if (isLocked) {
    // 1. RENDER LOCKED OVERLAY INTERFACE
    body.appendChild(createElement('div', {
      class: 'detail-locked-view',
      style: 'text-align: center; padding: var(--spacing-8) 0; display: flex; flex-direction: column; align-items: center; gap: var(--spacing-6);'
    }, [
      createElement('div', {
        class: 'detail-lock-icon-container',
        style: 'position: relative; width: 80px; height: 80px; border-radius: var(--radius-full); display: flex; align-items: center; justify-content: center; font-size: var(--text-4xl); background: rgba(245, 158, 11, 0.1); border: 2px solid rgba(245, 158, 11, 0.3); color: #f59e0b;'
      }, [
        createElement('span', { class: 'lock-shake-trigger' }, '🔒'),
        createElement('div', { class: 'pulse-ring' })
      ]),
      createElement('div', {}, [
        createElement('h2', { style: 'font-family: var(--font-display); font-size: var(--text-xl); margin-bottom: var(--spacing-2);' }, 'Time Capsule Encrypted'),
        createElement('p', { style: 'font-size: var(--text-sm); color: var(--text-secondary); max-width: 400px; margin: 0 auto;' }, 
          `This digital memory vault was sealed on ${new Date(cap.createdAt).toLocaleDateString()}. It cannot be opened until the scheduled lock duration threshold has been reached.`
        )
      ]),
      // Large ticking countdown grids
      createElement('div', {
        class: 'detail-countdown-grid',
        dataset: { id: cap.id },
        style: 'display: flex; gap: var(--spacing-4); padding: var(--spacing-4) var(--spacing-6); background: var(--bg-glass-card); border-radius: var(--radius-lg); border: 1px solid var(--border-glass);'
      }, [
        createDetailCountdownUnit('col-y', 'count-y', 'Years'),
        createDetailCountdownUnit('col-mo', 'count-mo', 'Months'),
        createDetailCountdownUnit('count-d-col', 'count-d', 'Days'),
        createDetailCountdownUnit('count-h-col', 'count-h', 'Hours'),
        createDetailCountdownUnit('count-m-col', 'count-m', 'Minutes'),
        createDetailCountdownUnit('count-s-col', 'count-s', 'Seconds')
      ]),
      createElement('div', { style: 'font-size: var(--text-xs); color: var(--text-tertiary);' }, [
        'Unlocks: ',
        createElement('strong', { style: 'color: var(--text-secondary);' }, formatDateTime(cap.unlockDate, cap.unlockTime))
      ]),
      // Trash operations overlay
      cap.isDeleted ? createElement('div', { style: 'display: flex; gap: var(--spacing-3); margin-top: var(--spacing-4);' }, [
        createElement('button', {
          class: ['btn', 'btn-secondary'],
          onclick: () => { restoreCapsule(cap.id); closeModal('modal-detail'); renderCurrentView(); showToast('Capsule restored.', 'success'); }
        }, 'Restore Capsule'),
        createElement('button', {
          class: ['btn', 'btn-secondary'],
          style: 'color: #ef4444; border-color: rgba(239, 68, 68, 0.25);',
          onclick: () => { if (confirm('Permanently purge this capsule? This cannot be undone.')) { permanentlyDeleteCapsule(cap.id); closeModal('modal-detail'); renderCurrentView(); showToast('Capsule permanently deleted.', 'error'); } }
        }, 'Purge Permanently')
      ]) : null
    ]));

    // Start single loop update immediately
    const remaining = calculateTimeRemaining(cap.unlockDate, cap.unlockTime);
    updateCountdownDOM(body.querySelector('.detail-countdown-grid'), remaining);
  } else {
    // 2. RENDER UNLOCKED DECRYPTED CONTENT
    const headerActionRow = createElement('div', {
      style: 'display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-4); flex-wrap: wrap; gap: var(--spacing-2);'
    }, [
      createElement('div', { style: 'display: flex; align-items: center; gap: var(--spacing-3);' }, [
        createElement('span', { style: 'font-size: var(--text-3xl);' }, cap.icon || '📦'),
        createElement('div', {}, [
          createElement('h2', { style: 'font-family: var(--font-display); font-size: var(--text-xl); font-weight: 800;' }, cap.title),
          createElement('span', { class: ['badge', 'badge-outline'], style: 'text-transform: capitalize;' }, `${cap.icon || '📦'} ${cap.category}`)
        ])
      ]),
      // Actions: Copy, Print, Download, Archive, Delete
      createElement('div', { style: 'display: flex; gap: var(--spacing-2);' }, [
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: 'Copy Capsule Details',
          onclick: () => copyCapsuleDetails(cap)
        }, '📋'),
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: 'Print Capsule Report',
          onclick: triggerPrint
        }, '🖨️'),
        (cap.coverImage || cap.images.length > 0) ? createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: 'Download Images',
          onclick: () => downloadCapsuleImages(cap)
        }, '📥') : null,
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: cap.isArchived ? 'Unarchive capsule' : 'Archive capsule',
          onclick: () => { toggleArchiveCapsule(cap.id); closeModal('modal-detail'); renderCurrentView(); showToast(cap.isArchived ? 'Restored to active list.' : 'Moved to archives.', 'success'); }
        }, cap.isArchived ? '📤' : '🗄️'),
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: cap.isDeleted ? 'Restore capsule' : 'Move to Trash',
          style: cap.isDeleted ? '' : 'color: #ef4444;',
          onclick: () => {
            if (cap.isDeleted) {
              restoreCapsule(cap.id);
              showToast('Capsule restored.', 'success');
            } else {
              deleteCapsule(cap.id);
              showToast('Capsule moved to trash.', 'error');
            }
            closeModal('modal-detail');
            renderCurrentView();
          }
        }, cap.isDeleted ? '♻️' : '🗑️')
      ])
    ]);

    // Cover Banner
    const banner = cap.coverImage 
      ? createElement('div', {
          style: `width:100%; height: 240px; border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border-glass); margin-bottom: var(--spacing-6);`
        }, [
          createElement('img', { src: cap.coverImage, style: 'width:100%; height:100%; object-fit:cover;' })
        ])
      : null;

    // Core note body
    const bodyContent = createElement('div', { class: 'detail-body-main', style: 'margin-bottom: var(--spacing-6);' }, [
      createElement('h3', { class: 'form-label', style: 'margin-bottom: var(--spacing-2);' }, 'Long Note Memo'),
      createElement('div', {
        class: 'glass',
        style: 'padding: var(--spacing-5); border-radius: var(--radius-lg); background: var(--bg-glass-card); font-family: var(--font-body); font-size: var(--text-sm); line-height: 1.6; color: var(--text-primary); white-space: pre-wrap; word-break: break-word; min-height: 120px;'
      }, cap.message || cap.description || 'No long message note sealed inside this capsule.')
    ]);

    // Images gallery list
    let galleryBlock = null;
    if (Array.isArray(cap.images) && cap.images.length > 0) {
      const itemsList = createElement('div', {
        style: 'display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: var(--spacing-3);'
      });
      cap.images.forEach((imgSrc, idx) => {
        itemsList.appendChild(createElement('div', {
          class: 'glass-card',
          style: 'aspect-ratio: 1; overflow: hidden; border-radius: var(--radius-md); cursor: pointer;',
          onclick: () => {
            // open fullscreen preview
            const viewer = new MediaGallery('#gallery-root', getCapsules());
            viewer.unlockedImages = cap.images.map((src, i) => ({ src, title: `${cap.title} (#${i + 1})` }));
            if (cap.coverImage) {
              viewer.unlockedImages.unshift({ src: cap.coverImage, title: `${cap.title} (Cover)` });
              viewer.openLightbox(idx + 1);
            } else {
              viewer.openLightbox(idx);
            }
          }
        }, [
          createElement('img', { src: imgSrc, style: 'width:100%; height:100%; object-fit:cover;' })
        ]));
      });

      galleryBlock = createElement('div', { style: 'margin-bottom: var(--spacing-6);' }, [
        createElement('h3', { class: 'form-label', style: 'margin-bottom: var(--spacing-2);' }, 'Gallery Memories'),
        itemsList
      ]);
    }

    // Custom base64 Audio player
    let audioBlock = null;
    if (cap.audio) {
      const audioTag = createElement('audio', { src: cap.audio, controls: true, style: 'width: 100%; border-radius: var(--radius-md); outline:none;' });
      
      audioBlock = createElement('div', { style: 'margin-bottom: var(--spacing-6);' }, [
        createElement('h3', { class: 'form-label', style: 'margin-bottom: var(--spacing-2);' }, 'Recorded Voice Memo'),
        createElement('div', {
          class: 'glass-card',
          style: 'padding: var(--spacing-4); background: var(--bg-glass-card); display: flex; align-items: center; gap: var(--spacing-4);'
        }, [
          createElement('span', { style: 'font-size: var(--text-2xl);' }, '🎙️'),
          createElement('div', { style: 'flex:1;' }, [
            audioTag
          ])
        ])
      ]);
    }

    // Generic file attachment download
    let fileBlock = null;
    if (cap.file) {
      const downloadBtn = createElement('a', {
        class: ['btn', 'btn-primary'],
        href: cap.file.data,
        download: cap.file.name,
        style: 'font-size: var(--text-xs); padding: 0.5rem 1rem;'
      }, 'Download File');

      fileBlock = createElement('div', { style: 'margin-bottom: var(--spacing-6);' }, [
        createElement('h3', { class: 'form-label', style: 'margin-bottom: var(--spacing-2);' }, 'File Attachments'),
        createElement('div', {
          class: 'glass-card',
          style: 'padding: var(--spacing-4); background: var(--bg-glass-card); display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-4);'
        }, [
          createElement('div', { style: 'display:flex; align-items:center; gap: var(--spacing-3);' }, [
            createElement('span', { style: 'font-size: var(--text-2xl);' }, '📎'),
            createElement('div', {}, [
              createElement('p', { style: 'font-weight: 700; font-size: var(--text-sm);' }, cap.file.name),
              createElement('span', { style: 'font-size: 10px; color: var(--text-tertiary);' }, formatBytes(cap.file.size))
            ])
          ]),
          downloadBtn
        ])
      ]);
    }

    // Metadata grid row: Created date, days locked, mood, location, tags
    const creationTime = new Date(cap.createdAt).getTime();
    const unlockTime = new Date(`${cap.unlockDate}T${cap.unlockTime}:00`).getTime();
    const daysSealed = Math.max(Math.round((unlockTime - creationTime) / (1000 * 60 * 60 * 24)), 1);

    const metaGrid = createElement('div', {
      class: 'grid-3',
      style: 'margin-bottom: var(--spacing-6); gap: var(--spacing-4);'
    }, [
      createMetaInfoBox('📅 Sealed On', new Date(cap.createdAt).toLocaleDateString()),
      createMetaInfoBox('🔓 Opened On', new Date(cap.unlockDate).toLocaleDateString()),
      createMetaInfoBox('⏳ Lock Duration', `${daysSealed} Day(s)`),
      createMetaInfoBox('🎭 Current Mood', cap.mood),
      createMetaInfoBox('📍 Location Coords', cap.location || 'Not recorded')
    ]);

    // Tags list
    let tagsBlock = null;
    if (Array.isArray(cap.tags) && cap.tags.length > 0) {
      tagsBlock = createElement('div', { style: 'margin-top: var(--spacing-4); display:flex; flex-wrap:wrap; gap: var(--spacing-2);' }, 
        cap.tags.map(tag => createElement('span', { class: ['badge', 'badge-outline'] }, `#${tag}`))
      );
    }

    // Append all blocks to detail body
    body.appendChild(headerActionRow);
    if (banner) body.appendChild(banner);
    body.appendChild(metaGrid);
    body.appendChild(bodyContent);
    if (galleryBlock) body.appendChild(galleryBlock);
    if (audioBlock) body.appendChild(audioBlock);
    if (fileBlock) body.appendChild(fileBlock);
    if (tagsBlock) body.appendChild(tagsBlock);
  }

  openModal('modal-detail');
}

function createDetailCountdownUnit(colClass, numClass, lblText) {
  return createElement('div', { class: ['card-countdown-unit', colClass] }, [
    createElement('span', { class: ['card-countdown-num', numClass], style: 'font-size: var(--text-xl);' }, '00'),
    createElement('span', { class: 'card-countdown-lbl' }, lblText)
  ]);
}

function createMetaInfoBox(title, val) {
  return createElement('div', {
    class: 'glass-card',
    style: 'padding: var(--spacing-3) var(--spacing-4); background: var(--bg-glass-card); text-align: center;'
  }, [
    createElement('span', { class: 'form-label', style: 'font-size: 8px;' }, title),
    createElement('p', { style: 'font-size: var(--text-xs); font-weight: 700; color: var(--text-primary); margin-top:2px; text-transform: capitalize;' }, val)
  ]);
}

/**
 * Live 1-Second ticks for countdown updates and auto-unlock monitors
 */
function startTickingLoop() {
  if (tickingInterval) {
    clearInterval(tickingInterval);
  }

  tickingInterval = setInterval(() => {
    const capsules = getCapsules();
    
    // Check auto unlocks
    let stateChanged = false;

    capsules.forEach(c => {
      if (c.isDeleted || c.isArchived) return;

      const previousState = getCapsuleState(c);
      
      // Update countdown elements visible in grid card DOM
      const cardGrid = $(`.card-countdown-grid[data-id="${c.id}"]`);
      // Update countdown elements visible inside Detail View DOM
      const detailGrid = $(`.detail-countdown-grid[data-id="${c.id}"]`);

      if (cardGrid || detailGrid) {
        const remaining = calculateTimeRemaining(c.unlockDate, c.unlockTime);
        
        if (cardGrid) updateCountdownDOM(cardGrid, remaining);
        if (detailGrid) updateCountdownDOM(detailGrid, remaining);
        
        // Dynamic circles stroke offsets
        const progress = calculateLockProgress(c.createdAt, c.unlockDate, c.unlockTime);
        const cardNode = $(`.capsule-card[data-id="${c.id}"]`);
        if (cardNode) {
          const bar = cardNode.querySelector('.progress-ring-bar');
          if (bar) updateProgressCircle(bar, progress);
        }
      }

      // Check threshold change
      const currentState = getCapsuleState(c);
      if (previousState !== currentState) {
        stateChanged = true;
        
        // If transitioned to unlocked state, run celebration sequence!
        if (currentState === 'unlocked' && (previousState === 'locked' || previousState === 'unlocking-soon')) {
          triggerLiveUnlockCelebration(c);
        }
      }
    });

    if (stateChanged) {
      checkAchievements(getCapsules());
      renderCurrentView();
    }
  }, 1000);
}

/**
 * Trigger unlock animation sequences without requiring browser refreshes
 */
function triggerLiveUnlockCelebration(capsule) {
  showToast(`Congratulations! Capsule "${capsule.title}" has unlocked!`, 'success');
  addActivity('unlock', capsule.id, `Unlocked memory: ${capsule.title}`);

  // Confetti particles storm!
  const storm = new ConfettiStorm();
  storm.start();

  // Success chime
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.connect(gain);
    gain.connect(context.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, context.currentTime); // A4
    gain.gain.setValueAtTime(0.08, context.currentTime);
    osc.start();
    osc.frequency.setValueAtTime(554.37, context.currentTime + 0.15); // C#5
    osc.frequency.setValueAtTime(659.25, context.currentTime + 0.3); // E5
    osc.frequency.setValueAtTime(880, context.currentTime + 0.45); // A5
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.0);
    osc.stop(context.currentTime + 1.0);
  } catch (e) {}

  // If the user currently has this specific capsule details modal open, reload content live!
  if (currentSelectedCapsuleId === capsule.id && $('#modal-detail').classList.contains('open')) {
    // Vibrate lock icon and fade to reveal note
    const lockWrapper = $('.detail-lock-icon-container');
    if (lockWrapper) {
      lockWrapper.classList.add('unlocking-spin');
      setTimeout(() => {
        openCapsuleDetails(capsule.id); // Reload content
      }, 1000);
    } else {
      openCapsuleDetails(capsule.id);
    }
  }
}

/**
 * Keyboard Shortcuts Manager
 */
function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // 1. Ctrl + N: Open new capsule modal
    if (e.ctrlKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      openModal('modal-create');
    }

    // 2. Ctrl + D: Toggle theme
    if (e.ctrlKey && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      const currentSettings = getSettings();
      const nextTheme = currentSettings.theme === 'dark' ? 'light' : 'dark';
      saveThemeMode(nextTheme);
      showToast(`Switched to ${nextTheme} theme.`, 'info');
      
      const themeSelector = $('#settings-theme');
      if (themeSelector) themeSelector.value = nextTheme;
      renderCurrentView();
    }

    // 3. Delete: Delete selected capsule if details are open
    if (e.key === 'Delete' && currentSelectedCapsuleId) {
      const detailModal = $('#modal-detail');
      if (detailModal && detailModal.classList.contains('open')) {
        const cap = getCapsules().find(c => c.id === currentSelectedCapsuleId);
        if (cap) {
          e.preventDefault();
          if (cap.isDeleted) {
            if (confirm('Permanently purge this capsule?')) {
              permanentlyDeleteCapsule(cap.id);
              showToast('Capsule permanently deleted.', 'error');
              closeModal('modal-detail');
              renderCurrentView();
            }
          } else {
            deleteCapsule(cap.id);
            showToast('Capsule moved to trash.', 'error');
            closeModal('modal-detail');
            renderCurrentView();
          }
        }
      }
    }
  });
}
