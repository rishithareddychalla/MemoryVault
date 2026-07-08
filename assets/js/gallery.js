/* assets/js/gallery.js */

import { createElement, $ } from './utils.js';
import { getCapsuleState } from './capsules.js';

export class MediaGallery {
  constructor(containerId, capsules) {
    this.container = $(containerId);
    this.capsules = capsules;
    this.lightbox = null;
    this.currentImageIndex = 0;
    this.unlockedImages = []; // List of { src: string, title: string, id: string }
    
    this.initLightboxDOM();
  }

  setCapsules(capsules) {
    this.capsules = capsules;
    this.extractImages();
    this.render();
  }

  extractImages() {
    this.unlockedImages = [];
    const activeCapsules = this.capsules.filter(c => !c.isDeleted && !c.isArchived);

    activeCapsules.forEach(c => {
      const state = getCapsuleState(c);
      if (state === 'unlocked') {
        // Collect Cover Image if exists
        if (c.coverImage) {
          this.unlockedImages.push({
            src: c.coverImage,
            title: `${c.title} (Cover)`,
            capsuleId: c.id
          });
        }
        // Collect uploaded gallery images
        if (Array.isArray(c.images)) {
          c.images.forEach((img, idx) => {
            this.unlockedImages.push({
              src: img,
              title: `${c.title} (#${idx + 1})`,
              capsuleId: c.id
            });
          });
        }
      }
    });
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    if (this.unlockedImages.length === 0) {
      this.renderEmptyState();
      return;
    }

    // Build masonry columns layout (e.g. 3 columns)
    const columnsCount = window.innerWidth > 992 ? 3 : (window.innerWidth > 600 ? 2 : 1);
    const columns = [];

    for (let i = 0; i < columnsCount; i++) {
      const col = createElement('div', {
        class: 'masonry-col',
        style: 'display: flex; flex-direction: column; gap: var(--spacing-4); flex: 1;'
      });
      columns.push(col);
      this.container.appendChild(col);
    }

    // Distribute images sequentially across columns
    this.unlockedImages.forEach((imgObj, idx) => {
      const colIndex = idx % columnsCount;
      const card = createElement('div', {
        class: 'gallery-card glass-card',
        style: 'cursor: pointer; position: relative; margin-bottom: var(--spacing-1); overflow: hidden; border-radius: var(--radius-lg);',
        onclick: () => this.openLightbox(idx)
      }, [
        createElement('img', {
          src: imgObj.src,
          alt: imgObj.title,
          loading: 'lazy',
          style: 'width: 100%; display: block; transition: transform var(--transition-slow);'
        }),
        createElement('div', {
          class: 'gallery-hover-overlay',
          style: 'position: absolute; inset: 0; background: rgba(10, 10, 15, 0.6); display: flex; align-items: flex-end; padding: var(--spacing-4); opacity: 0; transition: opacity var(--transition-normal); pointer-events: none;'
        }, [
          createElement('div', {}, [
            createElement('p', { style: 'font-weight: 700; font-size: var(--text-sm); color: #fff;' }, imgObj.title),
            createElement('span', { style: 'font-size: 10px; color: var(--text-secondary);' }, 'Click to enlarge')
          ])
        ])
      ]);

      // Simple mouse hover style bindings (vanilla replacement for tailwind hover)
      card.addEventListener('mouseenter', () => {
        const overlay = card.querySelector('.gallery-hover-overlay');
        const img = card.querySelector('img');
        if (overlay) overlay.style.opacity = '1';
        if (img) img.style.transform = 'scale(1.06)';
      });
      card.addEventListener('mouseleave', () => {
        const overlay = card.querySelector('.gallery-hover-overlay');
        const img = card.querySelector('img');
        if (overlay) overlay.style.opacity = '0';
        if (img) img.style.transform = 'scale(1)';
      });

      columns[colIndex].appendChild(card);
    });

    // Masonry Layout CSS adjustment for container
    this.container.style.display = 'flex';
    this.container.style.gap = 'var(--spacing-4)';
    this.container.style.alignItems = 'start';
  }

  renderEmptyState() {
    const empty = createElement('div', { class: 'empty-state-container', style: 'width: 100%;' }, [
      createElement('div', { class: 'empty-state-icon' }, '🖼️'),
      createElement('h3', { class: 'empty-state-title' }, 'No Unlocked Images'),
      createElement('p', { class: 'empty-state-desc' }, 'Pictures stored inside locked capsules will automatically pop up in this masonry matrix once their locks release.')
    ]);
    this.container.appendChild(empty);
  }

  initLightboxDOM() {
    // Check if lightbox already exists
    let lBox = document.getElementById('gallery-lightbox');
    if (lBox) {
      this.lightbox = lBox;
      return;
    }

    this.lightbox = createElement('div', {
      id: 'gallery-lightbox',
      style: 'position: fixed; inset: 0; background: rgba(5, 5, 8, 0.95); backdrop-filter: blur(12px); display: none; align-items: center; justify-content: center; z-index: 500; opacity: 0; transition: opacity var(--transition-normal);'
    }, [
      // Close btn
      createElement('button', {
        id: 'lightbox-close',
        style: 'position: absolute; top: var(--spacing-6); right: var(--spacing-6); background: rgba(255,255,255,0.1); border: none; font-size: var(--text-xl); color: #fff; width: 44px; height: 44px; border-radius: var(--radius-full); cursor: pointer; display: flex; align-items: center; justify-content: center;',
        onclick: () => this.closeLightbox()
      }, '✕'),
      // Previous btn
      createElement('button', {
        id: 'lightbox-prev',
        style: 'position: absolute; left: var(--spacing-6); top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.06); border: none; font-size: var(--text-2xl); color: #fff; width: 50px; height: 50px; border-radius: var(--radius-full); cursor: pointer; display: flex; align-items: center; justify-content: center;',
        onclick: () => this.navigateLightbox(-1)
      }, '◀'),
      // Next btn
      createElement('button', {
        id: 'lightbox-next',
        style: 'position: absolute; right: var(--spacing-6); top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.06); border: none; font-size: var(--text-2xl); color: #fff; width: 50px; height: 50px; border-radius: var(--radius-full); cursor: pointer; display: flex; align-items: center; justify-content: center;',
        onclick: () => this.navigateLightbox(1)
      }, '▶'),
      // Canvas / Image container
      createElement('div', {
        id: 'lightbox-content',
        style: 'display: flex; flex-direction: column; align-items: center; gap: var(--spacing-4); max-width: 80%; text-align: center;'
      }, [
        createElement('img', {
          id: 'lightbox-img',
          src: '',
          alt: '',
          style: 'max-width: 100%; max-height: 75vh; border-radius: var(--radius-md); box-shadow: var(--shadow-xl); object-fit: contain; transition: transform var(--transition-normal);'
        }),
        createElement('p', {
          id: 'lightbox-caption',
          style: 'color: #fff; font-family: var(--font-display); font-weight: 600; font-size: var(--text-base);'
        })
      ])
    ]);

    document.body.appendChild(this.lightbox);

    // Escape button closer
    document.addEventListener('keydown', (e) => {
      if (this.lightbox.style.display === 'flex') {
        if (e.key === 'Escape') this.closeLightbox();
        if (e.key === 'ArrowLeft') this.navigateLightbox(-1);
        if (e.key === 'ArrowRight') this.navigateLightbox(1);
      }
    });
  }

  openLightbox(idx) {
    this.currentImageIndex = idx;
    const imgObj = this.unlockedImages[idx];
    if (!imgObj) return;

    const lightboxImg = $('#lightbox-img', this.lightbox);
    const lightboxCaption = $('#lightbox-caption', this.lightbox);

    lightboxImg.src = imgObj.src;
    lightboxCaption.textContent = imgObj.title;

    this.lightbox.style.display = 'flex';
    setTimeout(() => {
      this.lightbox.style.opacity = '1';
    }, 10);
  }

  closeLightbox() {
    this.lightbox.style.opacity = '0';
    setTimeout(() => {
      this.lightbox.style.display = 'none';
    }, 300);
  }

  navigateLightbox(direction) {
    let nextIdx = this.currentImageIndex + direction;
    if (nextIdx < 0) nextIdx = this.unlockedImages.length - 1;
    if (nextIdx >= this.unlockedImages.length) nextIdx = 0;
    
    this.openLightbox(nextIdx);
  }
}
