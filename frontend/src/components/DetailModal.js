/* frontend/src/components/DetailModal.js */

import React, { useState, useEffect } from 'react';
import { calculateTimeRemaining, formatDateTime, formatBytes } from '@/utils/utils';

export default function DetailModal({
  capsule,
  isOpen,
  onClose,
  onFavorite,
  onArchive,
  onDelete,
  onRestore,
  onPermanentDelete,
  onCopyText,
  onDownloadImages,
  onOpenLightbox
}) {
  const [remaining, setRemaining] = useState(null);

  // Ticking countdown effect for locked view inside modal
  useEffect(() => {
    if (!isOpen || !capsule || !capsule.isLocked) {
      setRemaining(null);
      return;
    }

    const updateCountdown = () => {
      const rem = calculateTimeRemaining(capsule.unlockDate, capsule.unlockTime);
      setRemaining(rem);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [isOpen, capsule]);

  if (!isOpen || !capsule) return null;

  const isLocked = capsule.isLocked;

  // Format Helper double digit padders
  const padZero = (num) => String(num).padStart(2, '0');

  // Math calculation of locked sealed days duration
  const getLockDurationDays = () => {
    const created = new Date(capsule.createdAt).getTime();
    const unlock = new Date(`${capsule.unlockDate}T${capsule.unlockTime || '00:00'}:00`).getTime();
    const diff = Math.max(Math.round((unlock - created) / (1000 * 60 * 60 * 24)), 1);
    return `${diff} Day(s)`;
  };

  return (
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`} onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-container" style={{ maxWidth: '760px' }} onClick={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">📜 Capsule Inspection Room</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close Modal">✕</button>
        </div>

        <div className="modal-body">
          {isLocked ? (
            /* ====================================================
               CASE A: LOCKED CAPSULE PREVIEW
               ==================================================== */
            <div className="detail-locked-view" style={{ textAlign: 'center', padding: 'var(--spacing-4) 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-6)' }}>
              
              {/* Capsule public header info */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <span style={{ fontSize: 'var(--text-5xl)' }}>{capsule.icon || '📦'}</span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 800 }}>{capsule.title}</h2>
                <div style={{ display: 'flex', gap: 'var(--spacing-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <span className="badge badge-outline" style={{ textTransform: 'capitalize' }}>
                    {capsule.icon || '📦'} {capsule.category}
                  </span>
                  {capsule.location && (
                    <span className="badge badge-outline">
                      📍 {capsule.location}
                    </span>
                  )}
                  {capsule.mood && (
                    <span className="badge badge-outline" style={{ textTransform: 'capitalize' }}>
                      Mood: {capsule.mood}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', maxWidth: '500px', marginTop: 'var(--spacing-2)' }}>
                  {capsule.description || 'No description provided.'}
                </p>
              </div>

              {/* Radar Pulsing Lock Icon & Countdown info */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-4)', width: '100%' }}>
                <div className="detail-lock-icon-container" style={{ position: 'relative', width: '80px', height: '80px', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-4xl)', background: 'rgba(245, 158, 11, 0.1)', border: '2px solid rgba(245, 158, 11, 0.3)', color: '#f59e0b' }}>
                  <span className="lock-shake-trigger">🔒</span>
                  <div className="pulse-ring"></div>
                </div>

                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                  Sealed: <strong style={{ color: 'var(--text-secondary)' }}>{new Date(capsule.createdAt).toLocaleDateString()}</strong> &bull; Unlocks: <strong style={{ color: 'var(--text-secondary)' }}>{formatDateTime(capsule.unlockDate, capsule.unlockTime)}</strong>
                </div>
              </div>

              {/* Ticking countdown grid */}
              {remaining && (
                <div className="detail-countdown-grid" style={{ display: 'flex', gap: 'var(--spacing-4)', padding: 'var(--spacing-4) var(--spacing-6)', background: 'var(--bg-glass-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-glass)' }}>
                  {remaining.years > 0 && (
                    <div className="card-countdown-unit">
                      <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.years)}</span>
                      <span className="card-countdown-lbl">Years</span>
                    </div>
                  )}
                  {(remaining.years > 0 || remaining.months > 0) && (
                    <div className="card-countdown-unit">
                      <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.months)}</span>
                      <span className="card-countdown-lbl">Months</span>
                    </div>
                  )}
                  <div className="card-countdown-unit">
                    <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.days)}</span>
                    <span className="card-countdown-lbl">Days</span>
                  </div>
                  <div className="card-countdown-unit">
                    <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.hours)}</span>
                    <span className="card-countdown-lbl">Hours</span>
                  </div>
                  <div className="card-countdown-unit">
                    <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.minutes)}</span>
                    <span className="card-countdown-lbl">Minutes</span>
                  </div>
                  <div className="card-countdown-unit">
                    <span className="card-countdown-num" style={{ fontSize: 'var(--text-xl)' }}>{padZero(remaining.seconds)}</span>
                    <span className="card-countdown-lbl">Seconds</span>
                  </div>
                </div>
              )}

              {/* Action buttons for locked capsule */}
              <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-2)' }}>
                {capsule.isDeleted ? (
                  <>
                    <button className="btn btn-secondary" onClick={() => onRestore(capsule.id)}>Restore Capsule</button>
                    <button className="btn btn-secondary" onClick={() => onPermanentDelete(capsule.id)} style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.25)' }}>Purge Permanently</button>
                  </>
                ) : (
                  <>
                    <button
                      className={`btn btn-secondary ${capsule.isFavorite ? 'active' : ''}`}
                      style={capsule.isFavorite ? { color: '#ec4899', borderColor: 'rgba(236, 72, 153, 0.3)' } : {}}
                      onClick={() => onFavorite(capsule.id, !capsule.isFavorite)}
                    >
                      {capsule.isFavorite ? '❤️ Pinned' : '🤍 Pin to Favorites'}
                    </button>
                    <button className="btn btn-secondary" onClick={() => onArchive(capsule.id)}>
                      {capsule.isArchived ? '📤 Move to Active' : '🗄️ Archive'}
                    </button>
                    <button className="btn btn-secondary" style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.25)' }} onClick={() => onDelete(capsule.id)}>
                      🗑️ Move to Trash
                    </button>
                  </>
                )}
              </div>

            </div>
          ) : (
            /* ====================================================
               CASE B: UNLOCKED CAPSULE DETAIL VIEW
               ==================================================== */
            <div>
              {/* Header Action Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                  <span style={{ fontSize: 'var(--text-3xl)' }}>{capsule.icon || '📦'}</span>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800 }}>{capsule.title}</h2>
                    <span className="badge badge-outline" style={{ textTransform: 'capitalize' }}>
                      {capsule.icon || '📦'} {capsule.category}
                    </span>
                  </div>
                </div>

                {/* Top action buttons */}
                <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                  <button className="btn btn-secondary btn-icon" title="Copy Capsule Notes" onClick={() => onCopyText(capsule)}>📋</button>
                  <button className="btn btn-secondary btn-icon" title="Print Capsule Report" onClick={() => window.print()}>🖨️</button>
                  {(capsule.coverImage || (capsule.images && capsule.images.length > 0)) && (
                    <button className="btn btn-secondary btn-icon" title="Download Images" onClick={() => onDownloadImages(capsule)}>📥</button>
                  )}
                  <button className="btn btn-secondary btn-icon" title={capsule.isArchived ? 'Restore to active list' : 'Archive capsule'} onClick={() => onArchive(capsule.id)}>
                    {capsule.isArchived ? '📤' : '🗄️'}
                  </button>
                  <button className="btn btn-secondary btn-icon" title={capsule.isDeleted ? 'Restore capsule' : 'Move to Trash'} style={capsule.isDeleted ? {} : { color: '#ef4444' }} onClick={() => onDelete(capsule.id)}>
                    {capsule.isDeleted ? '♻️' : '🗑️'}
                  </button>
                </div>
              </div>

              {/* Cover Banner Image */}
              {capsule.coverImage && (
                <div style={{ width: '100%', height: '240px', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-glass)', marginBottom: 'var(--spacing-6)' }}>
                  <img src={capsule.coverImage} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Cover Banner" />
                </div>
              )}

              {/* Metadata grids boxes */}
              <div className="grid-3" style={{ marginBottom: 'var(--spacing-6)', gap: 'var(--spacing-4)' }}>
                <div className="glass-card" style={{ padding: 'var(--spacing-3) var(--spacing-4)', background: 'var(--bg-glass-card)', textAlign: 'center' }}>
                  <span className="form-label" style={{ fontSize: '8px' }}>📅 Sealed On</span>
                  <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>{new Date(capsule.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="glass-card" style={{ padding: 'var(--spacing-3) var(--spacing-4)', background: 'var(--bg-glass-card)', textAlign: 'center' }}>
                  <span className="form-label" style={{ fontSize: '8px' }}>🔓 Opened On</span>
                  <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>{new Date(capsule.unlockDate).toLocaleDateString()}</p>
                </div>
                <div className="glass-card" style={{ padding: 'var(--spacing-3) var(--spacing-4)', background: 'var(--bg-glass-card)', textAlign: 'center' }}>
                  <span className="form-label" style={{ fontSize: '8px' }}>⏳ Lock Duration</span>
                  <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>{getLockDurationDays()}</p>
                </div>
                <div className="glass-card" style={{ padding: 'var(--spacing-3) var(--spacing-4)', background: 'var(--bg-glass-card)', textAlign: 'center' }}>
                  <span className="form-label" style={{ fontSize: '8px' }}>🎭 Sealing Mood</span>
                  <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', textTransform: 'capitalize' }}>{capsule.mood}</p>
                </div>
                <div className="glass-card" style={{ padding: 'var(--spacing-3) var(--spacing-4)', background: 'var(--bg-glass-card)', textAlign: 'center' }}>
                  <span className="form-label" style={{ fontSize: '8px' }}>📍 Sealed Location</span>
                  <p style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', textTransform: 'capitalize' }}>{capsule.location || 'Not recorded'}</p>
                </div>
              </div>

              {/* Long rich text note body */}
              <div className="detail-body-main" style={{ marginBottom: 'var(--spacing-6)' }}>
                <h3 className="form-label" style={{ marginBottom: 'var(--spacing-2)' }}>Long Note Memo</h3>
                <div className="glass" style={{ padding: 'var(--spacing-5)', borderRadius: 'var(--radius-lg)', background: 'var(--bg-glass-card)', fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', lineHeight: '1.6', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', minHeight: '120px' }}>
                  {capsule.message || capsule.description || 'No long note message sealed inside this capsule.'}
                </div>
              </div>

              {/* Photo memories sub gallery */}
              {Array.isArray(capsule.images) && capsule.images.length > 0 && (
                <div style={{ marginBottom: 'var(--spacing-6)' }}>
                  <h3 className="form-label" style={{ marginBottom: 'var(--spacing-2)' }}>Gallery Memories</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 'var(--spacing-3)' }}>
                    {capsule.images.map((imgSrc, idx) => (
                      <div
                        key={idx}
                        className="glass-card"
                        style={{ aspectRatio: '1', overflow: 'hidden', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
                        onClick={() => onOpenLightbox(capsule.images, idx, capsule.coverImage, capsule.title)}
                      >
                        <img src={imgSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Gallery Memory item" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Voice Memo Recording Player */}
              {capsule.audio && (
                <div style={{ marginBottom: 'var(--spacing-6)' }}>
                  <h3 className="form-label" style={{ marginBottom: 'var(--spacing-2)' }}>Recorded Voice Memo</h3>
                  <div className="glass-card" style={{ padding: 'var(--spacing-4)', background: 'var(--bg-glass-card)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                    <span style={{ fontSize: 'var(--text-2xl)' }}>🎙️</span>
                    <div style={{ flex: 1 }}>
                      <audio src={capsule.audio} controls style={{ width: '100%', borderRadius: 'var(--radius-md)', outline: 'none' }}></audio>
                    </div>
                  </div>
                </div>
              )}

              {/* Document File Attachment */}
              {capsule.file && (
                <div style={{ marginBottom: 'var(--spacing-6)' }}>
                  <h3 className="form-label" style={{ marginBottom: 'var(--spacing-2)' }}>File Attachment</h3>
                  <div className="glass-card" style={{ padding: 'var(--spacing-4)', background: 'var(--bg-glass-card)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-4)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                      <span style={{ fontSize: 'var(--text-2xl)' }}>📎</span>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: 'var(--text-sm)', margin: 0 }}>{capsule.file.name}</p>
                        <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{formatBytes(capsule.file.size)}</span>
                      </div>
                    </div>
                    <a className="btn btn-primary" href={capsule.file.data} download={capsule.file.name} style={{ fontSize: 'var(--text-xs)', padding: '0.5rem 1rem' }}>
                      Download File
                    </a>
                  </div>
                </div>
              )}

              {/* Tags Badge List */}
              {Array.isArray(capsule.tags) && capsule.tags.length > 0 && (
                <div style={{ marginTop: 'var(--spacing-4)', display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                  {capsule.tags.map(tag => (
                    <span key={tag} className="badge badge-outline">#{tag}</span>
                  ))}
                </div>
              )}

            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Leave Vault</button>
        </div>

      </div>
    </div>
  );
}
