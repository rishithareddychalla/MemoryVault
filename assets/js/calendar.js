/* assets/js/calendar.js */

import { createElement, $ } from './utils.js';
import { getCapsuleState } from './capsules.js';

export class HeatmapCalendar {
  constructor(containerId, capsules, onDateSelect) {
    this.container = $(containerId);
    this.capsules = capsules;
    this.onDateSelect = onDateSelect;
    
    const now = new Date();
    this.currentYear = now.getFullYear();
    this.currentMonth = now.getMonth(); // 0-indexed
    this.selectedDateStr = null; // YYYY-MM-DD format
  }

  setCapsules(capsules) {
    this.capsules = capsules;
    this.render();
  }

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.render();
  }

  prevMonth() {
    this.currentMonth--;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    }
    this.render();
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    // Month Names
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    // Calendar Header Controls
    const header = createElement('div', { class: 'calendar-header' }, [
      createElement('div', { class: 'calendar-title-wrapper' }, [
        createElement('h3', { class: 'calendar-month-title', id: 'calendar-title' }, `${monthNames[this.currentMonth]} ${this.currentYear}`)
      ]),
      createElement('div', { class: 'calendar-controls' }, [
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: 'Previous Month',
          onclick: () => this.prevMonth()
        }, '◀'),
        createElement('button', {
          class: ['btn', 'btn-secondary', 'btn-icon'],
          title: 'Next Month',
          onclick: () => this.nextMonth()
        }, '▶')
      ])
    ]);

    // Grid days header
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const grid = createElement('div', { class: 'calendar-grid' });
    
    weekdays.forEach(day => {
      grid.appendChild(createElement('div', { class: 'calendar-weekday' }, day));
    });

    // Calculate dates
    const firstDayIndex = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const totalDays = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    
    // Previous month total days for padding
    const prevMonthTotalDays = new Date(this.currentYear, this.currentMonth, 0).getDate();

    // Pad prior month days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      grid.appendChild(createElement('div', { class: ['calendar-day', 'empty'] }, [
        createElement('span', { class: 'calendar-day-num' }, String(prevMonthTotalDays - i))
      ]));
    }

    // Today comparisons
    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();

    // Loop active month days
    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      const isToday = this.currentYear === todayYear && this.currentMonth === todayMonth && day === todayDate;
      const isActive = this.selectedDateStr === dateStr;

      // Scan capsules on this date
      const daysCapsules = this.capsules.filter(c => !c.isDeleted);
      const createdHere = daysCapsules.some(c => c.createdAt.split('T')[0] === dateStr);
      const unlocksHere = daysCapsules.filter(c => c.unlockDate === dateStr);
      
      const dotsContainer = createElement('div', { class: 'calendar-dots' });
      
      if (createdHere) {
        dotsContainer.appendChild(createElement('span', { class: ['calendar-dot', 'created'], title: 'Capsule Created' }));
      }
      
      unlocksHere.forEach(c => {
        const state = getCapsuleState(c);
        const dotClass = (state === 'unlocked') ? 'unlocked' : 'locked';
        const dotTitle = (state === 'unlocked') ? 'Capsule Unlocked' : 'Upcoming Lock Release';
        dotsContainer.appendChild(createElement('span', { class: ['calendar-dot', dotClass], title: dotTitle }));
      });

      const dayClassList = ['calendar-day'];
      if (isToday) dayClassList.push('today');
      if (isActive) dayClassList.push('active');

      const dayCell = createElement('div', {
        class: dayClassList,
        onclick: () => {
          if (this.selectedDateStr === dateStr) {
            this.selectedDateStr = null; // deselect filter
          } else {
            this.selectedDateStr = dateStr;
          }
          this.render();
          if (this.onDateSelect) this.onDateSelect(this.selectedDateStr);
        }
      }, [
        createElement('span', { class: 'calendar-day-num' }, String(day)),
        dotsContainer
      ]);

      grid.appendChild(dayCell);
    }

    // Pad remaining space of 42 cells grid
    const totalRenderedCells = firstDayIndex + totalDays;
    const remainingCells = 42 - totalRenderedCells;
    if (remainingCells > 0 && remainingCells < 7) { // Only pad to complete the line
      for (let i = 1; i <= remainingCells; i++) {
        grid.appendChild(createElement('div', { class: ['calendar-day', 'empty'] }, [
          createElement('span', { class: 'calendar-day-num' }, String(i))
        ]));
      }
    }

    this.container.appendChild(header);
    this.container.appendChild(grid);
    this.container.appendChild(this.buildLegend());
  }

  buildLegend() {
    return createElement('div', { class: 'calendar-legend' }, [
      createElement('div', { class: 'legend-item' }, [
        createElement('span', { class: ['legend-dot', 'created'] }), 'Created'
      ]),
      createElement('div', { class: 'legend-item' }, [
        createElement('span', { class: ['legend-dot', 'locked'] }), 'Locked Unlock'
      ]),
      createElement('div', { class: 'legend-item' }, [
        createElement('span', { class: ['legend-dot', 'unlocked'] }), 'Opened Unlock'
      ]),
      createElement('div', { class: 'legend-item' }, [
        createElement('span', { class: ['legend-dot', 'today'] }), 'Today'
      ])
    ]);
  }
}
