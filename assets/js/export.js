/* assets/js/export.js */

import { getCapsules, getSettings, getAchievements, getActivity } from './storage.js';
import { getCapsuleState } from './capsules.js';
import { showToast } from './ui.js';

/**
 * Triggers download of browser file blobs
 */
function downloadFile(content, fileName, contentType) {
  const a = document.createElement('a');
  const file = new Blob([content], { type: contentType });
  a.href = URL.createObjectURL(file);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

/**
 * Exports full ChronoVault JSON backup
 */
export function exportToJSON() {
  try {
    const backup = {
      app: 'ChronoVault',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      capsules: getCapsules(),
      settings: getSettings(),
      achievements: getAchievements(),
      activity: getActivity()
    };
    
    const jsonStr = JSON.stringify(backup, null, 2);
    downloadFile(jsonStr, `chronovault_backup_${Date.now()}.json`, 'application/json');
    showToast('Backup JSON exported successfully!', 'success');
  } catch (err) {
    showToast('Failed to export JSON backup.', 'error');
  }
}

/**
 * Exports Capsule lists to CSV sheet
 */
export function exportToCSV() {
  try {
    const capsules = getCapsules().filter(c => !c.isDeleted);
    
    if (capsules.length === 0) {
      showToast('No capsules to export.', 'info');
      return;
    }

    const headers = ['ID', 'Title', 'Category', 'Status', 'Visibility', 'Mood', 'Created Date', 'Unlock Date', 'Location', 'Tags'];
    const rows = capsules.map(c => {
      const state = getCapsuleState(c);
      const tags = (c.tags || []).join(';');
      
      return [
        c.id,
        `"${c.title.replace(/"/g, '""')}"`,
        c.category,
        state,
        c.visibility,
        c.mood,
        c.createdAt,
        `${c.unlockDate} ${c.unlockTime}`,
        `"${(c.location || '').replace(/"/g, '""')}"`,
        `"${tags.replace(/"/g, '""')}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    downloadFile(csvContent, `chronovault_report_${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    showToast('Report CSV exported successfully!', 'success');
  } catch (err) {
    showToast('Failed to export CSV report.', 'error');
  }
}

/**
 * Print simple reports
 */
export function triggerPrint() {
  window.print();
}

/**
 * Copy capsule details to clipboard
 */
export function copyCapsuleDetails(capsule) {
  if (!capsule) return;
  const state = getCapsuleState(capsule);
  
  if (state === 'locked' || state === 'unlocking-soon') {
    showToast('Cannot copy details of a locked capsule.', 'error');
    return;
  }

  const text = `
-----------------------------
CHRONOVAULT TIME CAPSULE
-----------------------------
Title: ${capsule.title}
Category: ${capsule.category}
Mood: ${capsule.mood}
Created: ${new Date(capsule.createdAt).toLocaleDateString()}
Unlocked: ${capsule.unlockDate} at ${capsule.unlockTime}
Location: ${capsule.location || 'N/A'}
Tags: ${(capsule.tags || []).join(', ')}

Note Message:
${capsule.message || capsule.description}
-----------------------------
  `;

  navigator.clipboard.writeText(text.trim())
    .then(() => {
      showToast('Capsule data copied to clipboard!', 'success');
    })
    .catch(() => {
      showToast('Failed to copy text.', 'error');
    });
}

/**
 * Download capsule images individually
 */
export function downloadCapsuleImages(capsule) {
  if (!capsule) return;
  const state = getCapsuleState(capsule);
  
  if (state === 'locked' || state === 'unlocking-soon') {
    showToast('Cannot download images from a locked capsule.', 'error');
    return;
  }

  const imagesToDownload = [];
  if (capsule.coverImage) imagesToDownload.push({ src: capsule.coverImage, type: 'cover' });
  if (capsule.images) {
    capsule.images.forEach((img, idx) => {
      imagesToDownload.push({ src: img, type: `gallery_${idx}` });
    });
  }

  if (imagesToDownload.length === 0) {
    showToast('No images in this capsule.', 'info');
    return;
  }

  imagesToDownload.forEach(imgObj => {
    const link = document.createElement('a');
    link.href = imgObj.src;
    link.download = `${capsule.title.toLowerCase().replace(/\s+/g, '_')}_${imgObj.type}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  showToast(`Downloading ${imagesToDownload.length} image(s)...`, 'success');
}
