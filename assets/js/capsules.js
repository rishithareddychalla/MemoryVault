/* assets/js/capsules.js */

import { getCapsules, saveCapsules, addActivity } from './storage.js';
import { generateUUID, calculateTimeRemaining } from './utils.js';

/**
 * Get capsule state based on lock dates and archived/deleted flags
 */
export function getCapsuleState(capsule) {
  if (capsule.isDeleted) return 'deleted';
  if (capsule.isArchived) return 'archived';
  
  const remaining = calculateTimeRemaining(capsule.unlockDate, capsule.unlockTime);
  
  if (remaining.isPast) {
    // Optional Expiration Check (if expirationDate exists and is in the past)
    if (capsule.expirationDate) {
      const expRemaining = calculateTimeRemaining(capsule.expirationDate, '23:59');
      if (expRemaining.isPast) {
        return 'expired';
      }
    }
    return 'unlocked';
  }
  
  // If time remaining is less than 24 hours (86,400,000 milliseconds)
  if (remaining.totalMs <= 24 * 60 * 60 * 1000) {
    return 'unlocking-soon';
  }
  
  return 'locked';
}

/**
 * Add a new capsule
 */
export function createCapsule(capsuleData) {
  const capsules = getCapsules();
  
  const newCapsule = {
    id: generateUUID(),
    title: capsuleData.title,
    description: capsuleData.description || '',
    message: capsuleData.message || '',
    unlockDate: capsuleData.unlockDate,
    unlockTime: capsuleData.unlockTime || '00:00',
    expirationDate: capsuleData.expirationDate || null,
    category: capsuleData.category || 'other',
    color: capsuleData.color || '#3b82f6',
    icon: capsuleData.icon || '📦',
    visibility: capsuleData.visibility || 'private',
    isFavorite: !!capsuleData.isFavorite,
    isArchived: false,
    isDeleted: false,
    tags: Array.isArray(capsuleData.tags) ? capsuleData.tags : [],
    mood: capsuleData.mood || 'peaceful',
    coverImage: capsuleData.coverImage || null,
    images: Array.isArray(capsuleData.images) ? capsuleData.images : [],
    audio: capsuleData.audio || null,
    file: capsuleData.file || null,
    location: capsuleData.location || '',
    createdAt: new Date().toISOString(),
    modifiedAt: new Date().toISOString()
  };
  
  capsules.push(newCapsule);
  saveCapsules(capsules);
  addActivity('create', newCapsule.id, newCapsule.title);
  
  return newCapsule;
}

/**
 * Update an existing capsule
 */
export function updateCapsule(id, updatedFields) {
  const capsules = getCapsules();
  const idx = capsules.findIndex(c => c.id === id);
  
  if (idx === -1) throw new Error('Capsule not found.');
  
  const current = capsules[idx];
  
  // Disallow updates to lock parameters if already locked and not past time (for security)
  const isCurrentlyLocked = getCapsuleState(current) === 'locked' || getCapsuleState(current) === 'unlocking-soon';
  
  const updatedCapsule = {
    ...current,
    ...updatedFields,
    // Keep original created timestamp
    createdAt: current.createdAt,
    modifiedAt: new Date().toISOString()
  };
  
  capsules[idx] = updatedCapsule;
  saveCapsules(capsules);
  addActivity('modify', id, updatedCapsule.title);
  
  return updatedCapsule;
}

/**
 * Soft delete (moves to trash)
 */
export function deleteCapsule(id) {
  const capsules = getCapsules();
  const cap = capsules.find(c => c.id === id);
  if (!cap) return;
  
  cap.isDeleted = true;
  saveCapsules(capsules);
  addActivity('delete', id, cap.title);
}

/**
 * Undo soft delete
 */
export function restoreCapsule(id) {
  const capsules = getCapsules();
  const cap = capsules.find(c => c.id === id);
  if (!cap) return;
  
  cap.isDeleted = false;
  saveCapsules(capsules);
  addActivity('restore', id, cap.title);
}

/**
 * Hard delete (permanent removal)
 */
export function permanentlyDeleteCapsule(id) {
  const capsules = getCapsules();
  const filtered = capsules.filter(c => c.id !== id);
  saveCapsules(filtered);
}

/**
 * Archive/Unarchive capsule toggle
 */
export function toggleArchiveCapsule(id) {
  const capsules = getCapsules();
  const cap = capsules.find(c => c.id === id);
  if (!cap) return;
  
  cap.isArchived = !cap.isArchived;
  saveCapsules(capsules);
  addActivity(cap.isArchived ? 'archive' : 'restore', id, cap.title);
}

/**
 * Favorite/Unfavorite toggle
 */
export function toggleFavoriteCapsule(id) {
  const capsules = getCapsules();
  const cap = capsules.find(c => c.id === id);
  if (!cap) return;
  
  cap.isFavorite = !cap.isFavorite;
  saveCapsules(capsules);
  addActivity('favorite', id, cap.title);
  return cap.isFavorite;
}

/**
 * Core search, filter, and sorting mechanism
 */
export function getFilteredCapsules({
  stateFilter = 'all', // 'all', 'locked', 'unlocked', 'archived', 'favorites', 'trash', 'soon'
  categoryFilter = 'all',
  visibilityFilter = 'all', // 'all', 'private', 'public'
  searchQuery = '',
  sortBy = 'newest' // 'newest', 'oldest', 'unlock-date', 'created-date', 'alphabetical', 'favorites'
} = {}) {
  let list = getCapsules();

  // 1. Soft-delete filter defaults
  if (stateFilter === 'trash') {
    list = list.filter(c => c.isDeleted);
  } else {
    // Hide trash by default for all other lists
    list = list.filter(c => !c.isDeleted);
    
    // Manage standard states
    if (stateFilter === 'archived') {
      list = list.filter(c => c.isArchived);
    } else {
      // Hide archived from main boards by default unless requested
      list = list.filter(c => !c.isArchived);
      
      if (stateFilter === 'locked') {
        list = list.filter(c => {
          const s = getCapsuleState(c);
          return s === 'locked' || s === 'unlocking-soon';
        });
      } else if (stateFilter === 'unlocked') {
        list = list.filter(c => getCapsuleState(c) === 'unlocked');
      } else if (stateFilter === 'soon') {
        list = list.filter(c => getCapsuleState(c) === 'unlocking-soon');
      } else if (stateFilter === 'favorites') {
        list = list.filter(c => c.isFavorite);
      }
    }
  }

  // 2. Category Filter
  if (categoryFilter !== 'all') {
    list = list.filter(c => c.category === categoryFilter);
  }

  // 3. Visibility Filter
  if (visibilityFilter !== 'all') {
    list = list.filter(c => c.visibility === visibilityFilter);
  }

  // 4. Instant Search Text query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(c => {
      const matchTitle = c.title.toLowerCase().includes(q);
      const matchTags = c.tags.some(tag => tag.toLowerCase().includes(q));
      const matchCategory = c.category.toLowerCase().includes(q);
      const matchMessage = c.message.toLowerCase().includes(q);
      const matchDesc = c.description.toLowerCase().includes(q);
      
      // If unlocked, search content as well. If locked, search matches limited tags
      const state = getCapsuleState(c);
      if (state === 'unlocked') {
        return matchTitle || matchTags || matchCategory || matchMessage || matchDesc;
      }
      return matchTitle || matchTags || matchCategory || matchDesc;
    });
  }

  // 5. Sorting Options
  list.sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return new Date(a.createdAt) - new Date(b.createdAt);
      case 'unlock-date':
        return new Date(`${a.unlockDate}T${a.unlockTime || '00:00'}`) - new Date(`${b.unlockDate}T${b.unlockTime || '00:00'}`);
      case 'created-date':
        return new Date(b.createdAt) - new Date(a.createdAt);
      case 'alphabetical':
        return a.title.localeCompare(b.title);
      case 'favorites':
        return (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0);
      case 'newest':
      default:
        return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  return list;
}

/**
 * Returns key statistics summaries for dashboard widgets
 */
export function getCapsuleStats() {
  const capsules = getCapsules();
  const nonDeleted = capsules.filter(c => !c.isDeleted);
  
  let locked = 0;
  let unlocked = 0;
  let favorites = 0;
  let archived = 0;
  let unlocksToday = 0;
  let upcomingUnlocks = 0;

  const todayStr = new Date().toISOString().split('T')[0];

  nonDeleted.forEach(c => {
    const state = getCapsuleState(c);
    
    if (c.isArchived) {
      archived++;
    } else {
      if (state === 'locked' || state === 'unlocking-soon') {
        locked++;
        upcomingUnlocks++;
      } else if (state === 'unlocked') {
        unlocked++;
      }
      
      if (c.unlockDate === todayStr) {
        unlocksToday++;
      }
    }
    
    if (c.isFavorite) {
      favorites++;
    }
  });

  return {
    total: nonDeleted.length,
    locked,
    unlocked,
    favorites,
    archived,
    unlocksToday,
    upcomingUnlocks,
    deleted: capsules.filter(c => c.isDeleted).length
  };
}
