/* assets/js/storage.js */

// Keys used in localStorage
const KEYS = {
  CAPSULES: 'cv_capsules',
  SETTINGS: 'cv_settings',
  ACHIEVEMENTS: 'cv_achievements',
  ACTIVITY: 'cv_activity'
};

// Default settings
const DEFAULT_SETTINGS = {
  theme: 'auto',
  accentColor: '#3b82f6',
  notifyUnlocked: true
};

/**
 * Initialize storage with defaults if empty
 */
export function initStorage() {
  if (!localStorage.getItem(KEYS.SETTINGS)) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(KEYS.CAPSULES)) {
    localStorage.setItem(KEYS.CAPSULES, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.ACHIEVEMENTS)) {
    localStorage.setItem(KEYS.ACHIEVEMENTS, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.ACTIVITY)) {
    localStorage.setItem(KEYS.ACTIVITY, JSON.stringify([]));
  }
}

/**
 * Get items from storage
 */
export function getCapsules() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.CAPSULES)) || [];
  } catch (e) {
    console.error('Failed to parse capsules from storage:', e);
    return [];
  }
}

export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.SETTINGS)) || DEFAULT_SETTINGS;
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function getAchievements() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.ACHIEVEMENTS)) || [];
  } catch (e) {
    return [];
  }
}

export function getActivity() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.ACTIVITY)) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Save items to storage
 */
export function saveCapsules(capsules) {
  localStorage.setItem(KEYS.CAPSULES, JSON.stringify(capsules));
}

export function saveSettings(settings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function saveAchievements(achievements) {
  localStorage.setItem(KEYS.ACHIEVEMENTS, JSON.stringify(achievements));
}

/**
 * Add a log entry to the recent activity list
 */
export function addActivity(type, capsuleId, title) {
  const activities = getActivity();
  const newActivity = {
    id: 'act_' + Math.random().toString(36).substr(2, 9),
    type, // 'create' | 'unlock' | 'archive' | 'delete' | 'favorite' | 'restore'
    capsuleId,
    title,
    timestamp: new Date().toISOString()
  };
  
  // Keep only the last 30 activities
  activities.unshift(newActivity);
  if (activities.length > 30) {
    activities.pop();
  }
  
  localStorage.setItem(KEYS.ACTIVITY, JSON.stringify(activities));
  
  // Dispatch dynamic custom event so dashboard ui updates live
  window.dispatchEvent(new CustomEvent('activityAdded', { detail: newActivity }));
}

/**
 * Clear all activity logs
 */
export function clearActivity() {
  localStorage.setItem(KEYS.ACTIVITY, JSON.stringify([]));
  window.dispatchEvent(new CustomEvent('activityAdded', { detail: null }));
}

/**
 * Calculate storage footprint size in bytes
 */
export function calculateStorageSize() {
  let totalChars = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      totalChars += key.length + localStorage.getItem(key).length;
    }
  }
  // Roughly 2 bytes per character in UTF-16
  const totalBytes = totalChars * 2;
  // Browser localStorage is usually 5MB limit
  const maxBytes = 5 * 1024 * 1024;
  const percentage = Math.min((totalBytes / maxBytes) * 100, 100);
  
  return {
    usedBytes: totalBytes,
    maxBytes,
    percentage: parseFloat(percentage.toFixed(2))
  };
}

/**
 * Verify integrity and import a backup object
 */
export function importBackup(backupObject) {
  if (!backupObject || typeof backupObject !== 'object') {
    throw new Error('Invalid backup file structure.');
  }

  const { capsules, settings, achievements, activity } = backupObject;

  // Basic schema checking
  if (!Array.isArray(capsules)) {
    throw new Error('Backup file must contain a valid capsules array.');
  }

  // Validate individual capsules in array
  capsules.forEach(cap => {
    if (!cap.id || !cap.title || !cap.unlockDate) {
      throw new Error('Backup contains corrupted capsule records. Missing required fields.');
    }
  });

  // Safe merge logic - load current capsules and merge duplicates by ID
  const currentCapsules = getCapsules();
  const currentIds = new Set(currentCapsules.map(c => c.id));
  
  let mergedCount = 0;
  let addedCount = 0;

  capsules.forEach(cap => {
    if (currentIds.has(cap.id)) {
      // Overwrite current duplicate capsule with newer version
      const idx = currentCapsules.findIndex(c => c.id === cap.id);
      if (idx !== -1) {
        currentCapsules[idx] = cap;
        mergedCount++;
      }
    } else {
      currentCapsules.push(cap);
      addedCount++;
    }
  });

  saveCapsules(currentCapsules);

  // Restore options/settings if provided
  if (settings && typeof settings === 'object') {
    const activeSettings = getSettings();
    saveSettings({ ...activeSettings, ...settings });
  }

  // Import achievements if provided
  if (Array.isArray(achievements)) {
    const currentAchievements = getAchievements();
    const achievedIds = new Set(currentAchievements.map(a => a.id));
    achievements.forEach(ach => {
      if (ach && ach.id && !achievedIds.has(ach.id)) {
        currentAchievements.push(ach);
      }
    });
    saveAchievements(currentAchievements);
  }

  // Log import event
  addActivity('import', null, `Imported ${addedCount + mergedCount} capsules`);

  return { addedCount, mergedCount };
}

/**
 * Wipe all local storage for ChronoVault
 */
export function wipeStorage() {
  localStorage.removeItem(KEYS.CAPSULES);
  localStorage.removeItem(KEYS.SETTINGS);
  localStorage.removeItem(KEYS.ACHIEVEMENTS);
  localStorage.removeItem(KEYS.ACTIVITY);
  initStorage();
}
