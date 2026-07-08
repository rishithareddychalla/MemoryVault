/* assets/js/timeline.js */

import { createElement, $, formatDate } from './utils.js';
import { getCapsuleState } from './capsules.js';

export class HistoryTimeline {
  constructor(containerId, capsules, onCapsuleClick) {
    this.container = $(containerId);
    this.capsules = capsules;
    this.onCapsuleClick = onCapsuleClick;
  }

  setCapsules(capsules) {
    this.capsules = capsules;
    this.render();
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    const activeCapsules = this.capsules.filter(c => !c.isDeleted);
    
    if (activeCapsules.length === 0) {
      this.renderEmptyState();
      return;
    }

    // Build timeline events list from all capsules
    const events = [];

    activeCapsules.forEach(c => {
      const state = getCapsuleState(c);
      
      // 1. Creation Event (always exists)
      events.push({
        type: 'create',
        timestamp: new Date(c.createdAt),
        title: 'Capsule Created',
        desc: `"${c.title}" was sealed and cached in the vault.`,
        icon: c.icon || '📦',
        capsule: c
      });

      // 2. Unlock Event (always exists, either in past or future)
      const isPast = state === 'unlocked' || state === 'expired';
      events.push({
        type: 'unlock',
        timestamp: new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`),
        title: isPast ? 'Capsule Unlocked' : 'Locked Release Scheduled',
        desc: isPast 
          ? `The timeline threshold was crossed. "${c.title}" is now open.`
          : `"${c.title}" is scheduled to unlock.`,
        icon: isPast ? '🔓' : '🔒',
        capsule: c
      });

      // 3. Optional Archive Event
      if (c.isArchived) {
        events.push({
          type: 'archive',
          timestamp: new Date(c.modifiedAt), // archive timestamp approximations
          title: 'Capsule Archived',
          desc: `"${c.title}" was placed in deep cold storage archives.`,
          icon: '🗄️',
          capsule: c
        });
      }
    });

    // Sort events by timestamp (Newest first)
    events.sort((a, b) => b.timestamp - a.timestamp);

    // Render timeline structure
    const track = createElement('div', { class: 'timeline-track' });
    const listContainer = createElement('div', { style: 'position: relative; z-index: 2;' });

    events.forEach(ev => {
      const state = getCapsuleState(ev.capsule);
      const isLocked = state === 'locked' || state === 'unlocking-soon';
      
      const item = createElement('div', {
        class: 'timeline-item',
        onclick: () => {
          if (this.onCapsuleClick) this.onCapsuleClick(ev.capsule.id);
        }
      }, [
        createElement('div', { class: ['timeline-node', ev.type] }, ev.icon),
        createElement('div', { class: 'timeline-content' }, [
          createElement('div', { class: 'timeline-header' }, [
            createElement('h4', { class: 'timeline-title' }, ev.title),
            createElement('span', { class: 'timeline-date' }, ev.timestamp.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }))
          ]),
          createElement('p', { class: 'timeline-desc' }, ev.desc),
          createElement('div', { class: 'timeline-meta' }, [
            createElement('span', { class: ['timeline-badge', ev.type] }, ev.type),
            createElement('span', { class: ['badge', 'badge-outline'] }, `Ref: ${ev.capsule.title}`),
            createElement('span', { class: ['badge', 'badge-outline'] }, isLocked ? '🔒 Encrypted' : '🔓 Decrypted')
          ])
        ])
      ]);

      listContainer.appendChild(item);
    });

    this.container.appendChild(track);
    this.container.appendChild(listContainer);
  }

  renderEmptyState() {
    const empty = createElement('div', { class: 'empty-state-container' }, [
      createElement('div', { class: 'empty-state-icon' }, '⏳'),
      createElement('h3', { class: 'empty-state-title' }, 'No Timeline Milestones'),
      createElement('p', { class: 'empty-state-desc' }, 'Seal your first time capsule to start tracking creation, release, and archive events on this line.')
    ]);
    this.container.appendChild(empty);
  }
}
