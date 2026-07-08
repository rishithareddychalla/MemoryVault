/* frontend/src/components/TimelineView.js */

import React from 'react';

export default function TimelineView({ capsules, onCapsuleClick }) {
  const activeCapsules = capsules.filter(c => !c.isDeleted);

  if (activeCapsules.length === 0) {
    return (
      <div className="empty-state-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div className="empty-state-icon">⏳</div>
        <h3 className="empty-state-title">No Timeline Milestones</h3>
        <p className="empty-state-desc">
          Seal your first time capsule to start tracking creation, release, and archive events on this line.
        </p>
      </div>
    );
  }

  // Aggregate all milestones
  const events = [];

  activeCapsules.forEach(c => {
    // 1. Creation milestone
    events.push({
      id: `${c.id}-create`,
      type: 'create',
      timestamp: new Date(c.createdAt),
      title: 'Capsule Created',
      desc: `"${c.title}" was sealed and cached in the vault.`,
      icon: c.icon || '📦',
      capsule: c
    });

    // 2. Unlock milestone
    const isPast = c.state === 'unlocked' || c.state === 'expired';
    events.push({
      id: `${c.id}-unlock`,
      type: 'unlock',
      timestamp: new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`),
      title: isPast ? 'Capsule Unlocked' : 'Locked Release Scheduled',
      desc: isPast 
        ? `The timeline threshold was crossed. "${c.title}" is now open.`
        : `"${c.title}" is scheduled to unlock.`,
      icon: isPast ? '🔓' : '🔒',
      capsule: c
    });

    // 3. Optional Archive milestone
    if (c.isArchived) {
      events.push({
        id: `${c.id}-archive`,
        type: 'archive',
        timestamp: new Date(c.modifiedAt),
        title: 'Capsule Archived',
        desc: `"${c.title}" was placed in deep cold storage archives.`,
        icon: '🗄️',
        capsule: c
      });
    }
  });

  // Sort milestones chronologically (Newest first)
  events.sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="timeline-container">
      {/* Connector Line */}
      <div className="timeline-track"></div>

      <div style={{ position: 'relative', zIndex: 2 }}>
        {events.map((ev, idx) => {
          const isLocked = ev.capsule.state === 'locked' || ev.capsule.state === 'unlocking-soon';
          return (
            <div
              key={ev.id}
              className="timeline-item"
              onClick={() => onCapsuleClick(ev.capsule.id)}
              style={{ animationDelay: `${Math.min(idx * 0.1, 0.8)}s` }}
            >
              <div className={`timeline-node ${ev.type}`}>{ev.icon}</div>
              <div className="timeline-content">
                <div className="timeline-header">
                  <h4 className="timeline-title">{ev.title}</h4>
                  <span className="timeline-date">
                    {ev.timestamp.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <p className="timeline-desc">{ev.desc}</p>
                <div className="timeline-meta">
                  <span className={`timeline-badge ${ev.type}`}>{ev.type}</span>
                  <span className="badge badge-outline">Ref: {ev.capsule.title}</span>
                  <span className="badge badge-outline">{isLocked ? '🔒 Encrypted' : '🔓 Decrypted'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
