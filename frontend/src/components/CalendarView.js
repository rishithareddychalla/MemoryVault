/* frontend/src/components/CalendarView.js */

import React, { useState } from 'react';

export default function CalendarView({ capsules, onCapsuleClick }) {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth()); // 0-indexed
  const [selectedDateStr, setSelectedDateStr] = useState(null); // YYYY-MM-DD format

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  // Math helper logic to render month grids
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  const prevMonthTotalDays = new Date(currentYear, currentMonth, 0).getDate();

  // Create dates elements array
  const dayCells = [];

  // 1. Prior Month Padding
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    dayCells.push({
      dayNum: prevMonthTotalDays - i,
      isEmpty: true,
      dateStr: null
    });
  }

  // 2. Current Month Dates Loop
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  for (let day = 1; day <= totalDays; day++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    dayCells.push({
      dayNum: day,
      isEmpty: false,
      dateStr,
      isToday: dateStr === todayStr
    });
  }

  // 3. Post Month Padding to match 42 grids cells
  const remaining = 42 - dayCells.length;
  if (remaining > 0) {
    for (let i = 1; i <= remaining; i++) {
      dayCells.push({
        dayNum: i,
        isEmpty: true,
        dateStr: null
      });
    }
  }

  // Scan capsules for the selected day list
  const activeCapsules = capsules.filter(c => !c.isDeleted);
  const selectedDayCapsules = selectedDateStr
    ? activeCapsules.filter(c => c.unlockDate === selectedDateStr || c.createdAt.split('T')[0] === selectedDateStr)
    : [];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 'var(--spacing-6)' }}>
      
      {/* Calendar Grid card */}
      <div className="calendar-wrapper glass-card">
        <div className="calendar-header">
          <div className="calendar-title-wrapper">
            <h3 className="calendar-month-title">{monthNames[currentMonth]} {currentYear}</h3>
          </div>
          <div className="calendar-controls">
            <button className="btn btn-secondary btn-icon" onClick={handlePrevMonth} title="Previous Month">◀</button>
            <button className="btn btn-secondary btn-icon" onClick={handleNextMonth} title="Next Month">▶</button>
          </div>
        </div>

        <div className="calendar-grid">
          {weekdays.map(day => (
            <div key={day} className="calendar-weekday">{day}</div>
          ))}

          {dayCells.map((cell, idx) => {
            if (cell.isEmpty) {
              return (
                <div key={`empty-${idx}`} className="calendar-day empty">
                  <span className="calendar-day-num">{cell.dayNum}</span>
                </div>
              );
            }

            const createdHere = activeCapsules.some(c => c.createdAt.split('T')[0] === cell.dateStr);
            const unlocksHere = activeCapsules.filter(c => c.unlockDate === cell.dateStr);
            const isActive = selectedDateStr === cell.dateStr;

            return (
              <div
                key={cell.dateStr}
                onClick={() => setSelectedDateStr(isActive ? null : cell.dateStr)}
                className={`calendar-day ${cell.isToday ? 'today' : ''} ${isActive ? 'active' : ''}`}
              >
                <span className="calendar-day-num">{cell.dayNum}</span>
                
                {/* Heatmap indicators dots */}
                <div className="calendar-dots">
                  {createdHere && (
                    <span className="calendar-dot created" title="Capsule Sealed Here"></span>
                  )}
                  {unlocksHere.map(c => {
                    const dotClass = c.state === 'unlocked' ? 'unlocked' : 'locked';
                    const dotTitle = c.state === 'unlocked' ? 'Capsule Unlocked Here' : 'Upcoming Lock Release';
                    return (
                      <span key={c.id} className={`calendar-dot ${dotClass}`} title={dotTitle}></span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend labels */}
        <div className="calendar-legend">
          <div className="legend-item">
            <span className="legend-dot created"></span>Created
          </div>
          <div className="legend-item">
            <span className="legend-dot locked"></span>Locked Unlock
          </div>
          <div className="legend-item">
            <span className="legend-dot unlocked"></span>Opened Unlock
          </div>
          <div className="legend-item">
            <span className="legend-dot today"></span>Today
          </div>
        </div>
      </div>

      {/* Selected Day Capsules Detail List */}
      <div className="glass-card" style={{ padding: 'var(--spacing-5)' }}>
        <h3 className="sidebar-title">📅 Capsules Related to Selected Day ({selectedDateStr || 'None selected'})</h3>
        <div id="calendar-details-list">
          {selectedDayCapsules.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)', padding: 'var(--spacing-6)' }}>
              Select highlighted days in the calendar above to list related milestones.
            </p>
          ) : (
            <div className="capsule-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {selectedDayCapsules.map(c => {
                const isLocked = c.state === 'locked' || c.state === 'unlocking-soon';
                return (
                  <div
                    key={c.id}
                    className="glass-card"
                    style={{ padding: 'var(--spacing-4)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-4)' }}
                    onClick={() => onCapsuleClick(c.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                      <span style={{ fontSize: 'var(--text-xl)' }}>{c.icon || '📦'}</span>
                      <div>
                        <h4 style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>{c.title}</h4>
                        <span className="form-label" style={{ fontSize: '9px' }}>Category: {c.category}</span>
                      </div>
                    </div>
                    <div>
                      <span className={`badge ${isLocked ? 'badge-outline' : 'btn-primary'}`} style={{ fontSize: '10px' }}>
                        {isLocked ? '🔒 Encrypted' : '🔓 Decrypted'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
