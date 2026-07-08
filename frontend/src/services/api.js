/* frontend/src/services/api.js */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

/**
 * Helper to build HTTP query strings
 */
function buildQueryString(params) {
  const query = [];
  for (const key in params) {
    if (params.hasOwnProperty(key) && params[key] !== undefined && params[key] !== null) {
      query.push(`${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`);
    }
  }
  return query.length > 0 ? `?${query.join('&')}` : '';
}

/**
 * Standard HTTP request wrapper
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json'
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers
    }
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (err) {
    console.error(`API Request failed for ${endpoint}:`, err);
    throw err;
  }
}

/**
 * API EXPORTS
 */

export async function fetchCapsules(filters = {}) {
  const query = buildQueryString({
    state: filters.stateFilter,
    category: filters.categoryFilter,
    visibility: filters.visibilityFilter,
    search: filters.searchQuery,
    sortBy: filters.sortBy
  });
  return request(`/api/capsules${query}`);
}

export async function fetchCapsuleDetail(id) {
  return request(`/api/capsules/${id}`);
}

export async function createCapsule(capsuleData) {
  return request('/api/capsules', {
    method: 'POST',
    body: JSON.stringify(capsuleData)
  });
}

export async function updateCapsuleFlags(id, flags) {
  return request(`/api/capsules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(flags)
  });
}

export async function updateCapsuleDetails(id, fields) {
  return request(`/api/capsules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(fields)
  });
}

export async function permanentlyDeleteCapsule(id) {
  return request(`/api/capsules/${id}`, {
    method: 'DELETE'
  });
}

export async function fetchStats() {
  return request('/api/stats');
}

export async function fetchActivities() {
  return request('/api/activities');
}

export async function clearActivities() {
  return request('/api/activities/clear', {
    method: 'POST'
  });
}

export async function fetchAchievements() {
  return request('/api/achievements');
}

export async function unlockAchievement(id) {
  return request('/api/achievements/unlock', {
    method: 'POST',
    body: JSON.stringify({ id })
  });
}

export async function exportBackup() {
  return request('/api/backup/export');
}

export async function importBackup(backupData) {
  return request('/api/backup/import', {
    method: 'POST',
    body: JSON.stringify(backupData)
  });
}

export async function wipeStorage() {
  return request('/api/storage/wipe', {
    method: 'POST'
  });
}
