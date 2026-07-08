/* assets/js/achievements.js */

import { getAchievements, saveAchievements, addActivity } from './storage.js';
import { getCapsuleState } from './capsules.js';
import { showToast, ConfettiStorm } from './ui.js';
import { createElement } from './utils.js';

// Achievements Database
const ACHIEVEMENTS_LIST = [
  {
    id: 'first-capsule',
    title: 'First Capsule',
    description: 'Sealed your very first digital time capsule.',
    icon: '🪙',
    rule: (capsules) => capsules.length >= 1
  },
  {
    id: 'collector',
    title: 'Collector',
    description: 'Created 10 digital time capsules.',
    icon: '📚',
    rule: (capsules) => capsules.length >= 10
  },
  {
    id: 'time-traveler',
    title: 'Time Traveler',
    description: 'Successfully unlocked a locked memory.',
    icon: '🔮',
    rule: (capsules) => capsules.some(c => getCapsuleState(c) === 'unlocked')
  },
  {
    id: 'memory-keeper',
    title: 'Memory Keeper',
    description: 'Archived at least 3 capsules for long-term storage.',
    icon: '🗄️',
    rule: (capsules) => capsules.filter(c => c.isArchived).length >= 3
  },
  {
    id: 'perfect-collection',
    title: 'Perfect Collection',
    description: 'Created capsules covering 4 different categories.',
    icon: '🌈',
    rule: (capsules) => {
      const categories = new Set(capsules.map(c => c.category));
      return categories.size >= 4;
    }
  },
  {
    id: 'time-capsule-master',
    title: 'Time Capsule Master',
    description: 'Locked a capsule for longer than 30 days.',
    icon: '🛸',
    rule: (capsules) => {
      return capsules.some(c => {
        const created = new Date(c.createdAt).getTime();
        const unlock = new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`).getTime();
        const diffDays = (unlock - created) / (1000 * 60 * 60 * 24);
        return diffDays >= 30;
      });
    }
  }
];

/**
 * Checks all achievements rules against current capsules array
 */
export function checkAchievements(capsules) {
  const currentUnlocked = getAchievements();
  const unlockedIds = new Set(currentUnlocked.map(a => a.id));
  
  let newlyUnlocked = false;

  ACHIEVEMENTS_LIST.forEach(ach => {
    if (!unlockedIds.has(ach.id)) {
      if (ach.rule(capsules)) {
        // Unlock it!
        currentUnlocked.push({
          id: ach.id,
          unlockedAt: new Date().toISOString()
        });
        unlockedIds.add(ach.id);
        saveAchievements(currentUnlocked);
        
        // Log activity
        addActivity('achievement', ach.id, `Unlocked achievement: ${ach.title}`);
        
        // Trigger celebration visual popup
        triggerAchievementPopup(ach);
        newlyUnlocked = true;
      }
    }
  });

  return newlyUnlocked;
}

/**
 * Renders a premium celebration modal overlay for unlocking achievements
 */
function triggerAchievementPopup(achievement) {
  // Create overlay container
  const overlay = createElement('div', {
    id: 'achievement-popup-overlay',
    style: 'position: fixed; inset: 0; background: rgba(5,5,8,0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; opacity: 0; transition: opacity var(--transition-normal);'
  }, [
    createElement('div', {
      class: 'glass-card',
      style: 'max-width: 420px; width: 90%; padding: var(--spacing-8); text-align: center; border: 2px solid rgba(245, 158, 11, 0.4); box-shadow: 0 0 40px rgba(245, 158, 11, 0.25); background: linear-gradient(180deg, rgba(22, 22, 28, 0.9) 0%, rgba(245, 158, 11, 0.05) 100%); transform: scale(0.85); transition: transform var(--transition-bounce);'
    }, [
      // Ribbon Badge Glow
      createElement('div', {
        style: 'font-size: var(--text-6xl); margin-bottom: var(--spacing-4); animation: float-slow 4s infinite ease-in-out;'
      }, achievement.icon),
      createElement('h2', {
        style: 'font-family: var(--font-display); font-size: var(--text-2xl); color: #f59e0b; margin-bottom: var(--spacing-2); font-weight: 800;'
      }, 'Achievement Unlocked!'),
      createElement('h3', {
        style: 'font-family: var(--font-display); font-size: var(--text-lg); color: var(--text-primary); margin-bottom: var(--spacing-4);'
      }, achievement.title),
      createElement('p', {
        style: 'font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.5; margin-bottom: var(--spacing-6);'
      }, achievement.description),
      // Close CTA
      createElement('button', {
        class: ['btn', 'btn-primary'],
        style: 'background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-color: #d97706; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.35); padding: 0.75rem 2rem; cursor: pointer; border-radius: var(--radius-md);',
        onclick: () => {
          overlay.style.opacity = '0';
          const card = overlay.querySelector('.glass-card');
          if (card) card.style.transform = 'scale(0.8)';
          setTimeout(() => overlay.remove(), 400);
        }
      }, 'Collect Badge ✨')
    ])
  ]);

  document.body.appendChild(overlay);

  // Trigger animations
  setTimeout(() => {
    overlay.style.opacity = '1';
    const card = overlay.querySelector('.glass-card');
    if (card) card.style.transform = 'scale(1)';
  }, 20);

  // Trigger Confetti Storm!
  const storm = new ConfettiStorm();
  storm.start();

  // Simple clean success chime
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.connect(gain);
    gain.connect(context.destination);
    
    // Nice high chime double note
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, context.currentTime); // C5
    gain.gain.setValueAtTime(0.08, context.currentTime);
    osc.start();
    osc.frequency.setValueAtTime(659.25, context.currentTime + 0.15); // E5
    osc.frequency.setValueAtTime(783.99, context.currentTime + 0.3); // G5
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.8);
    osc.stop(context.currentTime + 0.8);
  } catch (e) {
    // Ignore audio failures if browser blocks context autoplay
  }
}

/**
 * Returns full achievements configurations with unlocked status flags
 */
export function getAchievementsProgress(capsules) {
  const currentUnlocked = getAchievements();
  const unlockedIds = new Set(currentUnlocked.map(a => a.id));

  return ACHIEVEMENTS_LIST.map(ach => {
    const isUnlocked = unlockedIds.has(ach.id);
    const progressObj = currentUnlocked.find(a => a.id === ach.id);
    return {
      ...ach,
      isUnlocked,
      unlockedAt: isUnlocked ? progressObj.unlockedAt : null
    };
  });
}
