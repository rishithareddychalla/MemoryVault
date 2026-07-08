/* frontend/src/components/DashboardView.js */

import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export default function DashboardView({
  capsules,
  stats,
  activities,
  onOpenCreate,
  onViewChange,
  storageSize
}) {
  const categoriesCanvasRef = useRef(null);
  const moodsCanvasRef = useRef(null);
  const activityCanvasRef = useRef(null);

  const categoryChartInstance = useRef(null);
  const moodChartInstance = useRef(null);
  const activityChartInstance = useRef(null);

  useEffect(() => {
    if (stats.total === 0) return;

    // Determine active theme colors for chart labels
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
    const textColor = isDark ? '#9ea2b0' : '#475569';
    const activeCapsules = capsules.filter(c => !c.isDeleted);

    // 1. Categories Chart (Doughnut)
    if (categoriesCanvasRef.current) {
      const categories = {
        'personal': 0,
        'future-self': 0,
        'predictions': 0,
        'bucket-list': 0,
        'secret': 0,
        'other': 0
      };

      activeCapsules.forEach(c => {
        if (categories.hasOwnProperty(c.category)) {
          categories[c.category]++;
        } else {
          categories['other']++;
        }
      });

      if (categoryChartInstance.current) categoryChartInstance.current.destroy();
      categoryChartInstance.current = new Chart(categoriesCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Personal', 'Future Self', 'Predictions', 'Bucket List', 'Secrets', 'Others'],
          datasets: [{
            data: Object.values(categories),
            backgroundColor: [
              'rgba(59, 130, 246, 0.7)',  // Blue
              'rgba(139, 92, 246, 0.7)',  // Purple
              'rgba(16, 185, 129, 0.7)',  // Emerald
              'rgba(245, 158, 11, 0.7)',  // Amber
              'rgba(239, 68, 68, 0.7)',   // Red
              'rgba(107, 114, 128, 0.7)'  // Grey
            ],
            borderColor: isDark ? '#16161c' : '#ffffff',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: textColor, font: { family: 'Inter', size: 11 } }
            }
          },
          cutout: '70%'
        }
      });
    }

    // 2. Moods Chart (Polar Area)
    if (moodsCanvasRef.current) {
      const moods = {
        'excited': 0,
        'peaceful': 0,
        'nostalgic': 0,
        'hopeful': 0,
        'anxious': 0
      };

      activeCapsules.forEach(c => {
        if (moods.hasOwnProperty(c.mood)) {
          moods[c.mood]++;
        }
      });

      if (moodChartInstance.current) moodChartInstance.current.destroy();
      moodChartInstance.current = new Chart(moodsCanvasRef.current, {
        type: 'polarArea',
        data: {
          labels: ['Excited', 'Peaceful', 'Nostalgic', 'Hopeful', 'Anxious'],
          datasets: [{
            data: Object.values(moods),
            backgroundColor: [
              'rgba(236, 72, 153, 0.6)',  // Pink
              'rgba(16, 185, 129, 0.6)',  // Emerald
              'rgba(139, 92, 246, 0.6)',  // Purple
              'rgba(245, 158, 11, 0.6)',  // Amber
              'rgba(239, 68, 68, 0.6)'    // Red
            ],
            borderColor: isDark ? '#16161c' : '#ffffff',
            borderWidth: 1.5
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            r: {
              grid: { color: gridColor },
              angleLines: { color: gridColor },
              ticks: { display: false }
            }
          },
          plugins: {
            legend: {
              position: 'right',
              labels: { color: textColor, font: { family: 'Inter', size: 11 } }
            }
          }
        }
      });
    }

    // 3. Activity Chart (Created vs Unlocked Monthly Bars)
    if (activityCanvasRef.current) {
      const monthsLabels = [];
      const creationsData = [0, 0, 0, 0, 0, 0];
      const unlocksData = [0, 0, 0, 0, 0, 0];
      const now = new Date();

      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        monthsLabels.push(d.toLocaleString('default', { month: 'short' }));
      }

      activeCapsules.forEach(c => {
        const createdDate = new Date(c.createdAt);
        const createdMonthsAgo = (now.getFullYear() - createdDate.getFullYear()) * 12 + (now.getMonth() - createdDate.getMonth());
        if (createdMonthsAgo >= 0 && createdMonthsAgo < 6) {
          creationsData[5 - createdMonthsAgo]++;
        }

        const unlockDateObj = new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`);
        const unlockMonthsAgo = (now.getFullYear() - unlockDateObj.getFullYear()) * 12 + (now.getMonth() - unlockDateObj.getMonth());
        if (unlockMonthsAgo >= 0 && unlockMonthsAgo < 6) {
          if (c.state === 'unlocked' || c.state === 'expired') {
            unlocksData[5 - unlockMonthsAgo]++;
          }
        }
      });

      if (activityChartInstance.current) activityChartInstance.current.destroy();
      activityChartInstance.current = new Chart(activityCanvasRef.current, {
        type: 'bar',
        data: {
          labels: monthsLabels,
          datasets: [
            {
              label: 'Created',
              data: creationsData,
              backgroundColor: 'rgba(59, 130, 246, 0.7)',
              borderRadius: 4
            },
            {
              label: 'Unlocked',
              data: unlocksData,
              backgroundColor: 'rgba(16, 185, 129, 0.7)',
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: textColor, font: { family: 'Inter' } }
            },
            y: {
              grid: { color: gridColor },
              ticks: { color: textColor, precision: 0, font: { family: 'Inter' } }
            }
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: textColor, font: { family: 'Inter', size: 11 } }
            }
          }
        }
      });
    }

    return () => {
      if (categoryChartInstance.current) categoryChartInstance.current.destroy();
      if (moodChartInstance.current) moodChartInstance.current.destroy();
      if (activityChartInstance.current) activityChartInstance.current.destroy();
    };
  }, [capsules, stats]);

  // Case A: Render Landing Page if no capsules exist
  if (stats.total === 0 && stats.deleted === 0) {
    return (
      <div id="dashboard-landing-hero">
        <div className="flex-center" style={{ flexDirection: 'column', minHeight: '60vh', textAlign: 'center', gap: 'var(--spacing-6)' }}>
          <div className="glass-card" style={{ padding: 'var(--spacing-12)', maxWidth: '700px', border: '1px solid rgba(var(--accent-color-rgb), 0.25)', background: 'linear-gradient(135deg, rgba(var(--accent-color-rgb), 0.08) 0%, rgba(22, 22, 28, 0.6) 100%)' }}>
            <div style={{ fontSize: 'var(--text-6xl)', marginBottom: 'var(--spacing-4)', animation: 'float-slow 6s infinite ease-in-out' }}>⏳</div>
            <h1 style={{ fontSize: 'var(--text-5xl)', fontFamily: 'var(--font-display)', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 'var(--spacing-2)' }}>ChronoVault</h1>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 'var(--spacing-6)' }}>Preserve Today. Unlock Tomorrow.</h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '500px', margin: '0 auto var(--spacing-8) auto' }}>
              Create digital time capsules packed with files, images, voice logs and long note diaries. Encrypt them with local system timers that trigger celebrations once they cross your release threshold.
            </p>
            <div className="flex-center" style={{ gap: 'var(--spacing-4)', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={onOpenCreate} style={{ padding: '1rem 2rem' }}>Seal Your First Capsule</button>
              <button className="btn btn-secondary" onClick={() => onViewChange('vault')} style={{ padding: '1rem 2rem' }}>Explore Vault</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case B: Render Dashboard View
  return (
    <div className="dashboard-layout">
      <div className="dashboard-main">
        {/* Welcome Hero banner banner */}
        <div className="dashboard-hero">
          <div className="hero-text">
            <h2 className="hero-title">Welcome to your ChronoVault</h2>
            <p className="hero-subtitle">Safeguard digital keepsakes securely. Time thresholds update live based on your system clock.</p>
          </div>
          <button className="btn btn-primary" onClick={onOpenCreate}>+ Seal New Memory</button>
        </div>

        {/* Stats Grid cards */}
        <div className="stats-grid">
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper">📦</div>
            <div className="stat-info">
              <span className="stat-val">{stats.total}</span>
              <span className="stat-lbl">Total Sealed</span>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>🔒</div>
            <div className="stat-info">
              <span className="stat-val">{stats.locked}</span>
              <span className="stat-lbl">Locked Timer</span>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>🔓</div>
            <div className="stat-info">
              <span className="stat-val">{stats.unlocked}</span>
              <span className="stat-lbl">Unlocked Open</span>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ background: 'rgba(236, 72, 153, 0.1)', color: '#ec4899' }}>❤️</div>
            <div className="stat-info">
              <span className="stat-val">{stats.favorites}</span>
              <span className="stat-lbl">Favorites Pins</span>
            </div>
          </div>
        </div>

        {/* Canvas Charts grid */}
        <div className="charts-grid">
          <div className="glass-card chart-card">
            <div className="chart-header">
              <h3 className="chart-title">Memory Categories</h3>
            </div>
            <div className="chart-wrapper">
              <canvas ref={categoriesCanvasRef}></canvas>
            </div>
          </div>
          <div className="glass-card chart-card">
            <div className="chart-header">
              <h3 className="chart-title">Vault Mood Index</h3>
            </div>
            <div className="chart-wrapper">
              <canvas ref={moodsCanvasRef}></canvas>
            </div>
          </div>
          <div className="glass-card chart-card" style={{ gridColumn: '1 / -1' }}>
            <div className="chart-header">
              <h3 className="chart-title">Activity Trail (Created vs Unlocked)</h3>
            </div>
            <div className="chart-wrapper">
              <canvas ref={activityCanvasRef}></canvas>
            </div>
          </div>
        </div>
      </div>

      {/* Recent activity log side panel */}
      <aside className="glass-card recent-activity-panel" aria-label="Recent activity log">
        <h3 className="sidebar-title">⚡ Recent Vault Logs</h3>
        <div className="activity-list">
          {activities.length === 0 ? (
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textAlign: 'center', padding: 'var(--spacing-4) 0' }}>
              No activity recorded yet.
            </p>
          ) : (
            activities.map(act => {
              const timeText = new Date(act.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date(act.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              
              let actionText = '';
              switch (act.type) {
                case 'create': actionText = <>Sealed capsule <span>{act.title}</span></>; break;
                case 'unlock': actionText = <>Unlocked capsule <span>{act.title}</span></>; break;
                case 'modify': actionText = <>Modified metadata of <span>{act.title}</span></>; break;
                case 'archive': actionText = <>Moved <span>{act.title}</span> to cold storage</>; break;
                case 'delete': actionText = <>Moved <span>{act.title}</span> to trash</>; break;
                case 'restore': actionText = <>Restored <span>{act.title}</span> from trash</>; break;
                case 'favorite': actionText = <>Toggled favorite for <span>{act.title}</span></>; break;
                case 'import': actionText = <>{act.title}</>; break;
                case 'achievement': actionText = <>Earned Badge: <span>{act.title}</span></>; break;
                default: actionText = <>{act.title}</>;
              }

              return (
                <div key={act.id} className="activity-item">
                  <span className={`activity-dot ${act.type || 'create'}`}></span>
                  <div className="activity-content">
                    <p className="activity-text">{actionText}</p>
                    <span className="activity-time">{timeText}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
