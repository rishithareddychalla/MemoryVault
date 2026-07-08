/* assets/js/countdown.js */

import { calculateTimeRemaining } from './utils.js';

/**
 * Format double-digit numbers for display (e.g. 9 -> "09")
 */
function padZero(num) {
  return String(num).padStart(2, '0');
}

/**
 * Update the DOM elements representing a countdown
 * @param {HTMLElement} containerElement - The parent node containing selectors
 * @param {Object} remaining - The remaining time object from calculateTimeRemaining
 */
export function updateCountdownDOM(containerElement, remaining) {
  if (!containerElement) return;

  const yVal = containerElement.querySelector('.count-y');
  const moVal = containerElement.querySelector('.count-mo');
  const dVal = containerElement.querySelector('.count-d');
  const hVal = containerElement.querySelector('.count-h');
  const mVal = containerElement.querySelector('.count-m');
  const sVal = containerElement.querySelector('.count-s');

  if (yVal) yVal.textContent = padZero(remaining.years);
  if (moVal) moVal.textContent = padZero(remaining.months);
  if (dVal) dVal.textContent = padZero(remaining.days);
  if (hVal) hVal.textContent = padZero(remaining.hours);
  if (mVal) mVal.textContent = padZero(remaining.minutes);
  if (sVal) sVal.textContent = padZero(remaining.seconds);

  // Auto-hide columns that are zero to keep card layouts tidy if required
  const yCol = containerElement.querySelector('.col-y');
  const moCol = containerElement.querySelector('.col-mo');
  
  if (yCol) {
    yCol.style.display = remaining.years > 0 ? 'flex' : 'none';
  }
  if (moCol) {
    moCol.style.display = (remaining.years > 0 || remaining.months > 0) ? 'flex' : 'none';
  }
}

/**
 * Calculates percentage elapsed of the capsule lock duration
 * @param {string} createdAtIso
 * @param {string} unlockDateStr
 * @param {string} unlockTimeStr
 * @returns {number} percentage float between 0 and 100
 */
export function calculateLockProgress(createdAtIso, unlockDateStr, unlockTimeStr) {
  const createdTime = new Date(createdAtIso).getTime();
  const unlockTime = new Date(`${unlockDateStr}T${unlockTimeStr || '00:00'}:00`).getTime();
  const currentTime = Date.now();

  const totalDuration = unlockTime - createdTime;
  if (totalDuration <= 0) return 100;

  const elapsed = currentTime - createdTime;
  const progress = (elapsed / totalDuration) * 100;

  return Math.min(Math.max(progress, 0), 100);
}

/**
 * Updates an SVG progress circle for card gauges
 * @param {SVGPathElement|SVGCircleElement} circleElement
 * @param {number} percentage - percentage 0 to 100
 */
export function updateProgressCircle(circleElement, percentage) {
  if (!circleElement) return;
  
  // Retrieve radius from element attribute
  const r = parseFloat(circleElement.getAttribute('r'));
  const circumference = 2 * Math.PI * r;
  
  circleElement.style.strokeDasharray = `${circumference}`;
  
  const offset = circumference - (percentage / 100) * circumference;
  circleElement.style.strokeDashoffset = `${offset}`;
}
