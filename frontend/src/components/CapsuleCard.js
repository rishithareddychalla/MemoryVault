/* frontend/src/components/CapsuleCard.js */

import React, { useState, useEffect } from 'react';
import { calculateTimeRemaining } from '@/utils/utils';

export default function CapsuleCard({ capsule, onCardClick, onFavoriteToggle }) {
  const [remaining, setRemaining] = useState(null);
  const [elapsedPercentage, setElapsedPercentage] = useState(100);

  const isLocked = capsule.isLocked;

  // Local card countdown interval ticking
  useEffect(() => {
    if (!isLocked) {
      setRemaining(null);
      setElapsedPercentage(100);
      return;
    }

    const updateTimer = () => {
      // 1. Calculate remaining countdown
      const rem = calculateTimeRemaining(capsule.unlockDate, capsule.unlockTime);
      setRemaining(rem);

      // 2. Calculate SVG progress ring percentage
      const createdTime = new Date(capsule.createdAt).getTime();
      const unlockTime = new Date(`${capsule.unlockDate}T${capsule.unlockTime || '00:00'}:00`).getTime();
      const currentTime = Date.now();

      const totalDuration = unlockTime - createdTime;
      if (totalDuration <= 0) {
        setElapsedPercentage(100);
      } else {
        const elapsed = currentTime - createdTime;
        const progress = Math.min(Math.max((elapsed / totalDuration) * 100, 0), 100);
        setElapsedPercentage(progress);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [capsule, isLocked]);

  const padZero = (num) => String(num).padStart(2, '0');

  // SVG Progress Ring circumference parameters
  const strokeRadius = 16;
  const circumference = 2 * Math.PI * strokeRadius; // ~100.53

  return (
    <div
      className={`glass-card capsule-card ${capsule.state}`}
      onClick={() => onCardClick(capsule.id)}
    >
      {/* Favorite Toggle button */}
      <button
        className={`card-favorite-btn ${capsule.isFavorite ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onFavoriteToggle(capsule.id, !capsule.isFavorite);
        }}
        title={capsule.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
      >
        ♥
      </button>

      {/* Category label tag */}
      <span className="card-category-badge">
        <span style={{ marginRight: '4px' }}>{capsule.icon || '📦'}</span>
        {capsule.category}
      </span>

      {/* Card Cover image banner */}
      <div className="card-cover-wrapper">
        {capsule.coverImage ? (
          <img src={capsule.coverImage} className="card-cover" alt={capsule.title} loading="lazy" />
        ) : (
          <div className="card-cover-fallback">{capsule.icon || '📦'}</div>
        )}
      </div>

      {/* Card Body */}
      <div className="card-body">
        <div className="card-header-row">
          <span className="card-emoji" style={{ marginRight: '6px' }}>{capsule.icon || '📦'}</span>
          <h3 className="card-title">{capsule.title}</h3>
        </div>
        <p className="card-desc">{capsule.description || 'No description provided.'}</p>
        
        {/* Card Footer layout */}
        <div className="card-footer">
          <div className="card-date-info">
            <span className="card-date-label">{isLocked ? 'Unlocks' : 'Unlocked'}</span>
            <span className="card-date-val">{capsule.unlockDate}</span>
          </div>

          <div className="card-status-container">
            {/* Circular progress SVG */}
            <div className="progress-ring-container">
              <svg className="progress-ring-svg" viewBox="0 0 36 36">
                <circle className="progress-ring-track" cx="18" cy="18" r={strokeRadius} />
                <circle
                  className="progress-ring-bar"
                  cx="18"
                  cy="18"
                  r={strokeRadius}
                  style={{
                    strokeDasharray: `${circumference}`,
                    strokeDashoffset: `${circumference - (elapsedPercentage / 100) * circumference}`
                  }}
                />
              </svg>
              <span className="progress-ring-icon">{isLocked ? '🔒' : '🔓'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Locked overlay ticking numbers countdown */}
      {isLocked && remaining && (
        <div className="card-countdown-overlay">
          <div className="card-countdown-grid">
            {remaining.years > 0 && (
              <div className="card-countdown-unit col-y">
                <span className="card-countdown-num">{padZero(remaining.years)}</span>
                <span className="card-countdown-lbl">Yrs</span>
              </div>
            )}
            {(remaining.years > 0 || remaining.months > 0) && (
              <div className="card-countdown-unit col-mo">
                <span className="card-countdown-num">{padZero(remaining.months)}</span>
                <span className="card-countdown-lbl">Mths</span>
              </div>
            )}
            <div className="card-countdown-unit">
              <span className="card-countdown-num">{padZero(remaining.days)}</span>
              <span className="card-countdown-lbl">Days</span>
            </div>
            <div className="card-countdown-unit">
              <span className="card-countdown-num">{padZero(remaining.hours)}</span>
              <span className="card-countdown-lbl">Hrs</span>
            </div>
            <div className="card-countdown-unit">
              <span className="card-countdown-num">{padZero(remaining.minutes)}</span>
              <span className="card-countdown-lbl">Min</span>
            </div>
            <div className="card-countdown-unit">
              <span className="card-countdown-num">{padZero(remaining.seconds)}</span>
              <span className="card-countdown-lbl">Sec</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
