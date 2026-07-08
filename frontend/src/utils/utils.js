/* frontend/src/utils/utils.js */

/**
 * Format date string (YYYY-MM-DD) into user-friendly format
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

/**
 * Format date and time string into full format
 */
export function formatDateTime(dateStr, timeStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  const [hours, minutes] = (timeStr || '00:00').split(':');
  const date = new Date(year, month - 1, day, hours, minutes);
  return date.toLocaleTimeString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Calculate distance between current time and target lock date/time
 */
export function calculateTimeRemaining(dateStr, timeStr) {
  const targetDate = new Date(`${dateStr}T${timeStr || '00:00'}:00`);
  const now = new Date();
  const totalMs = targetDate - now;
  
  if (totalMs <= 0) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, totalMs: 0 };
  }

  let seconds = Math.floor(totalMs / 1000);
  let minutes = Math.floor(seconds / 60);
  let hours = Math.floor(minutes / 60);
  let days = Math.floor(hours / 24);
  
  seconds = seconds % 60;
  minutes = minutes % 60;
  hours = hours % 24;
  
  const years = Math.floor(days / 365);
  days = days % 365;
  const months = Math.floor(days / 30.44);
  days = Math.floor(days % 30.44);

  return {
    years,
    months,
    days,
    hours,
    minutes,
    seconds,
    isPast: false,
    totalMs
  };
}

/**
 * Convert File object to Base64 string
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

/**
 * Compress image using Canvas
 */
export function compressImage(file, maxWidth = 1000, maxHeight = 1000, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = function(event) {
      const img = new Image();
      img.src = event.target.result;
      img.onload = function() {
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

/**
 * Format bytes to human readable string (KB, MB)
 */
export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Converts Hex string to HSL
 */
export function hexToHSL(hex) {
  hex = hex.replace(/^#/, '');
  let r = parseInt(hex.substring(0, 2), 16) / 255;
  let g = parseInt(hex.substring(2, 4), 16) / 255;
  let b = parseInt(hex.substring(4, 6), 16) / 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

/**
 * Converts Hex string to RGB
 */
export function hexToRGB(hex) {
  hex = hex.replace(/^#/, '');
  const bigint = parseInt(hex, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r, g, b };
}

/**
 * Sound effect chime helper
 */
export function playChimeTone(type = 'success') {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.connect(gain);
    gain.connect(context.destination);
    
    if (type === 'badge') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, context.currentTime); // C5
      gain.gain.setValueAtTime(0.08, context.currentTime);
      osc.start();
      osc.frequency.setValueAtTime(659.25, context.currentTime + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, context.currentTime + 0.3); // G5
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.8);
      osc.stop(context.currentTime + 0.8);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, context.currentTime); // A4
      gain.gain.setValueAtTime(0.08, context.currentTime);
      osc.start();
      osc.frequency.setValueAtTime(554.37, context.currentTime + 0.15); // C#5
      osc.frequency.setValueAtTime(659.25, context.currentTime + 0.3); // E5
      osc.frequency.setValueAtTime(880, context.currentTime + 0.45); // A5
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.0);
      osc.stop(context.currentTime + 1.0);
    }
  } catch (e) {
    // Ignore audio autoplays block errors
  }
}
