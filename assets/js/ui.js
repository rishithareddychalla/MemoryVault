/* assets/js/ui.js */

import { createElement } from './utils.js';

/**
 * Toast Notification System
 */
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = createElement('div', {
    class: ['toast', `toast-${type}`]
  }, [
    createElement('span', { class: 'toast-icon' }, getToastIcon(type)),
    createElement('p', { class: 'toast-message' }, message)
  ]);

  container.appendChild(toast);
  
  // Trigger transition reflow
  setTimeout(() => toast.classList.add('show'), 10);

  // Auto remove toast
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

function getToastIcon(type) {
  switch (type) {
    case 'success': return '✨';
    case 'error': return '⚠️';
    case 'info':
    default:
      return 'ℹ️';
  }
}

/**
 * Modal Operations
 */
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.style.display = 'flex';
  setTimeout(() => modal.classList.add('open'), 10);
  
  // Shift focus for accessibility
  const focusable = modal.querySelectorAll('input, button, textarea, select');
  if (focusable.length > 0) focusable[0].focus();
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('open');
  setTimeout(() => {
    modal.style.display = 'none';
  }, 300);
}

/**
 * Button Click Ripple Animation
 */
export function createRipple(event) {
  const btn = event.currentTarget;
  const circle = document.createElement('span');
  const diameter = Math.max(btn.clientWidth, btn.clientHeight);
  const radius = diameter / 2;

  const rect = btn.getBoundingClientRect();
  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${event.clientX - rect.left - radius}px`;
  circle.style.top = `${event.clientY - rect.top - radius}px`;
  circle.classList.add('ripple');

  const existingRipple = btn.querySelector('.ripple');
  if (existingRipple) {
    existingRipple.remove();
  }

  btn.appendChild(circle);
}

/**
 * HTML5 Canvas Confetti Animation System
 */
export class ConfettiStorm {
  constructor() {
    this.canvas = document.getElementById('confetti-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];
    this.active = false;
    
    // Resize canvas
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
  }

  resizeCanvas() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  start() {
    if (!this.canvas) return;
    this.active = true;
    this.particles = [];
    
    // Generate 120 particles
    for (let i = 0; i < 120; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height - this.canvas.height, // start above view
        r: Math.random() * 6 + 4,
        d: Math.random() * this.canvas.height,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngleIncremental: Math.random() * 0.07 + 0.02,
        tiltAngle: 0
      });
    }

    this.animate();
    
    // Fade out after 4 seconds
    setTimeout(() => {
      this.active = false;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }, 4500);
  }

  animate() {
    if (!this.active || !this.canvas) return;
    
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    let finished = true;
    
    this.particles.forEach(p => {
      p.tiltAngle += p.tiltAngleIncremental;
      p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2; // gravity fall rate
      p.x += Math.sin(p.tiltAngle);
      p.tilt = Math.sin(p.tiltAngle - (p.r / 3)) * 15;
      
      if (p.y < this.canvas.height) {
        finished = false;
      }
      
      this.ctx.beginPath();
      this.ctx.lineWidth = p.r;
      this.ctx.strokeStyle = p.color;
      this.ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
      this.ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
      this.ctx.stroke();
    });

    if (!finished) {
      requestAnimationFrame(() => this.animate());
    }
  }
}

/**
 * Custom Audio Recording Handler with Live Canvas Visualizer
 */
export class AudioRecorder {
  constructor(canvasElement, startBtn, stopBtn, durationText) {
    this.canvas = canvasElement;
    this.startBtn = startBtn;
    this.stopBtn = stopBtn;
    this.durationText = durationText;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.recordingInterval = null;
    this.startTime = null;
    this.audioBase64 = null;
    
    this.audioCtx = null;
    this.analyser = null;
    this.source = null;
    this.drawVisual = null;

    this.initEvents();
  }

  initEvents() {
    if (this.startBtn && this.stopBtn) {
      this.startBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.startRecording();
      });
      this.stopBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.stopRecording();
      });
    }
  }

  async startRecording() {
    try {
      this.audioChunks = [];
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(this.stream);
      
      this.mediaRecorder.ondataavailable = (event) => {
        this.audioChunks.push(event.data);
      };

      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        
        // Convert to Base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          this.audioBase64 = reader.result;
          // Dispatch custom event with audio data
          window.dispatchEvent(new CustomEvent('audioRecorded', { detail: this.audioBase64 }));
        };
      };

      this.mediaRecorder.start();
      
      // Start duration updates
      this.startTime = Date.now();
      this.durationText.textContent = "00:00";
      this.recordingInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
        const secs = String(elapsed % 60).padStart(2, '0');
        this.durationText.textContent = `${mins}:${secs}`;
      }, 1000);

      // Start Wave Animation
      this.visualize();

      this.startBtn.style.display = 'none';
      this.stopBtn.style.display = 'inline-flex';
      showToast('Recording audio...', 'info');
    } catch (err) {
      console.error('Microphone access denied or unsupported:', err);
      showToast('Could not access microphone.', 'error');
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    
    // Stop mic stream
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }

    clearInterval(this.recordingInterval);
    
    // Stop Web Audio analyser
    if (this.audioCtx) {
      this.audioCtx.close();
    }
    cancelAnimationFrame(this.drawVisual);
    
    // Clear canvas visual
    if (this.canvas) {
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    this.startBtn.style.display = 'inline-flex';
    this.stopBtn.style.display = 'none';
    showToast('Audio recording saved!', 'success');
  }

  visualize() {
    if (!this.canvas) return;
    const ctx = this.canvas.getContext('2d');
    
    // Set up web audio analyser
    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    this.analyser = this.audioCtx.createAnalyser();
    this.source = this.audioCtx.createMediaStreamSource(this.stream);
    this.source.connect(this.analyser);
    
    this.analyser.fftSize = 256;
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const width = this.canvas.width;
    const height = this.canvas.height;
    
    const draw = () => {
      this.drawVisual = requestAnimationFrame(draw);
      this.analyser.getByteFrequencyData(dataArray);
      
      ctx.clearRect(0, 0, width, height);
      
      const barWidth = (width / bufferLength) * 1.5;
      let barHeight;
      let x = 0;
      
      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * height * 0.8;
        
        // Draw centered audio frequencies (Symmetrical visual wave)
        ctx.fillStyle = `rgba(59, 130, 246, ${barHeight / height + 0.3})`;
        ctx.fillRect(x, (height - barHeight) / 2, barWidth - 2, barHeight);
        
        x += barWidth;
      }
    };
    
    draw();
  }

  clear() {
    this.audioBase64 = null;
    if (this.durationText) this.durationText.textContent = "00:00";
  }
}
