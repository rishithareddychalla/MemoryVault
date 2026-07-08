/* assets/js/charts.js */

import { getCapsuleState } from './capsules.js';
import { calculateStorageSize } from './storage.js';

let chartInstances = {};

/**
 * Destroy existing charts to prevent memory leaks or redraw bugs
 */
export function destroyCharts() {
  Object.values(chartInstances).forEach(chart => {
    if (chart) chart.destroy();
  });
  chartInstances = {};
}

/**
 * Render all dashboard charts
 */
export function renderDashboardCharts(capsules) {
  if (typeof Chart === 'undefined') {
    console.warn('Chart.js is not loaded. Skipping chart generation.');
    return;
  }

  destroyCharts();
  
  const activeCapsules = capsules.filter(c => !c.isDeleted);
  
  renderCategoryChart(activeCapsules);
  renderMoodChart(activeCapsules);
  renderActivityChart(activeCapsules);
  renderStorageGauge();
}

/**
 * Doughnut Chart: Capsule Categories
 */
function renderCategoryChart(capsules) {
  const ctx = document.getElementById('chart-categories')?.getContext('2d');
  if (!ctx) return;

  const categories = {
    'personal': 0,
    'future-self': 0,
    'predictions': 0,
    'bucket-list': 0,
    'secret': 0,
    'other': 0
  };

  capsules.forEach(c => {
    if (categories.hasOwnProperty(c.category)) {
      categories[c.category]++;
    } else {
      categories['other']++;
    }
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
  const textColor = isDark ? '#9ea2b0' : '#475569';

  chartInstances.categories = new Chart(ctx, {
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
          labels: {
            color: textColor,
            font: { family: 'Inter', size: 11 }
          }
        }
      },
      cutout: '70%'
    }
  });
}

/**
 * Radar/Polar Chart: Mood Distribution
 */
function renderMoodChart(capsules) {
  const ctx = document.getElementById('chart-moods')?.getContext('2d');
  if (!ctx) return;

  const moods = {
    'excited': 0,
    'peaceful': 0,
    'nostalgic': 0,
    'hopeful': 0,
    'anxious': 0
  };

  capsules.forEach(c => {
    if (moods.hasOwnProperty(c.mood)) {
      moods[c.mood]++;
    }
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
  const textColor = isDark ? '#9ea2b0' : '#475569';

  chartInstances.moods = new Chart(ctx, {
    type: 'polarArea',
    data: {
      labels: ['Excited', 'Peaceful', 'Nostalgic', 'Hopeful', 'Anxious'],
      datasets: [{
        data: Object.values(moods),
        backgroundColor: [
          'rgba(236, 72, 153, 0.6)',  // Pink (Excited)
          'rgba(16, 185, 129, 0.6)',  // Emerald (Peaceful)
          'rgba(139, 92, 246, 0.6)',  // Purple (Nostalgic)
          'rgba(245, 158, 11, 0.6)',  // Amber (Hopeful)
          'rgba(239, 68, 68, 0.6)'    // Red (Anxious)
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
          labels: {
            color: textColor,
            font: { family: 'Inter', size: 11 }
          }
        }
      }
    }
  });
}

/**
 * Bar Chart: Creations & Unlocks per Month (Last 6 Months)
 */
function renderActivityChart(capsules) {
  const ctx = document.getElementById('chart-activity')?.getContext('2d');
  if (!ctx) return;

  // Generate last 6 months labels
  const labels = [];
  const creationsData = [0, 0, 0, 0, 0, 0];
  const unlocksData = [0, 0, 0, 0, 0, 0];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(d.toLocaleString('default', { month: 'short' }));
  }

  capsules.forEach(c => {
    const createdDate = new Date(c.createdAt);
    const createdMonthsAgo = (now.getFullYear() - createdDate.getFullYear()) * 12 + (now.getMonth() - createdDate.getMonth());
    
    if (createdMonthsAgo >= 0 && createdMonthsAgo < 6) {
      creationsData[5 - createdMonthsAgo]++;
    }

    const unlockDateObj = new Date(`${c.unlockDate}T${c.unlockTime || '00:00'}:00`);
    const unlockMonthsAgo = (now.getFullYear() - unlockDateObj.getFullYear()) * 12 + (now.getMonth() - unlockDateObj.getMonth());
    
    if (unlockMonthsAgo >= 0 && unlockMonthsAgo < 6) {
      // Only count if actually unlocked or past its unlock time
      const state = getCapsuleState(c);
      if (state === 'unlocked') {
        unlocksData[5 - unlockMonthsAgo]++;
      }
    }
  });

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)';
  const textColor = isDark ? '#9ea2b0' : '#475569';

  chartInstances.activity = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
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
          labels: {
            color: textColor,
            font: { family: 'Inter', size: 11 }
          }
        }
      }
    }
  });
}

/**
 * Updates HTML dashboard elements for LocalStorage quota size
 */
function renderStorageGauge() {
  const footprint = calculateStorageSize();
  
  const numElem = document.getElementById('storage-gauge-number');
  const barElem = document.getElementById('storage-gauge-bar');
  
  if (numElem) {
    numElem.textContent = `${footprint.percentage}%`;
  }
  
  if (barElem) {
    barElem.style.width = `${footprint.percentage}%`;
    
    // Dynamically change bar color depending on capacity warnings
    if (footprint.percentage > 85) {
      barElem.style.backgroundColor = '#ef4444'; // Red alert
    } else if (footprint.percentage > 60) {
      barElem.style.backgroundColor = '#f59e0b'; // Orange alert
    } else {
      barElem.style.backgroundColor = 'var(--accent-color)'; // Default Blue
    }
  }
}
