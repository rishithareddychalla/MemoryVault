/* frontend/src/components/GalleryView.js */

import React, { useState, useEffect } from 'react';

export default function GalleryView({ capsules }) {
  const [columnsCount, setColumnsCount] = useState(3);
  const [lightboxIndex, setLightboxIndex] = useState(null); // Index in unlockedImages array
  const [unlockedImages, setUnlockedImages] = useState([]);

  useEffect(() => {
    // 1. Column count resize calculations
    const handleResize = () => {
      const w = window.innerWidth;
      setColumnsCount(w > 992 ? 3 : (w > 600 ? 2 : 1));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // 2. Extract images from unlocked capsules
    const imagesList = [];
    const activeCapsules = capsules.filter(c => !c.isDeleted && !c.isArchived);

    activeCapsules.forEach(c => {
      if (c.state === 'unlocked') {
        if (c.coverImage) {
          imagesList.push({
            src: c.coverImage,
            title: `${c.title} (Cover)`,
            capsuleId: c.id
          });
        }
        if (Array.isArray(c.images)) {
          c.images.forEach((img, idx) => {
            imagesList.push({
              src: img,
              title: `${c.title} (#${idx + 1})`,
              capsuleId: c.id
            });
          });
        }
      }
    });

    setUnlockedImages(imagesList);
  }, [capsules]);

  const handleNavigateLightbox = (direction, e) => {
    e.stopPropagation();
    if (unlockedImages.length === 0) return;
    let nextIdx = lightboxIndex + direction;
    if (nextIdx < 0) nextIdx = unlockedImages.length - 1;
    if (nextIdx >= unlockedImages.length) nextIdx = 0;
    setLightboxIndex(nextIdx);
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') setLightboxIndex(prev => (prev > 0 ? prev - 1 : unlockedImages.length - 1));
      if (e.key === 'ArrowRight') setLightboxIndex(prev => (prev < unlockedImages.length - 1 ? prev + 1 : 0));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, unlockedImages]);

  if (unlockedImages.length === 0) {
    return (
      <div className="empty-state-container" style={{ width: '100%' }}>
        <div className="empty-state-icon">🖼️</div>
        <h3 className="empty-state-title">No Unlocked Images</h3>
        <p className="empty-state-desc">
          Pictures stored inside locked capsules will automatically pop up in this masonry matrix once their locks release.
        </p>
      </div>
    );
  }

  // Split images into masonry columns
  const columns = Array.from({ length: columnsCount }, () => []);
  unlockedImages.forEach((imgObj, idx) => {
    columns[idx % columnsCount].push({ ...imgObj, index: idx });
  });

  return (
    <div style={{ display: 'flex', gap: 'var(--spacing-4)', alignItems: 'start' }}>
      
      {columns.map((col, colIdx) => (
        <div
          key={colIdx}
          className="masonry-col"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', flex: 1 }}
        >
          {col.map(imgObj => (
            <div
              key={imgObj.index}
              className="gallery-card glass-card"
              onClick={() => setLightboxIndex(imgObj.index)}
              style={{
                cursor: 'pointer',
                position: 'relative',
                marginBottom: 'var(--spacing-1)',
                overflow: 'hidden',
                borderRadius: 'var(--radius-lg)'
              }}
            >
              <img
                src={imgObj.src}
                alt={imgObj.title}
                loading="lazy"
                style={{ width: '100%', display: 'block', transition: 'transform var(--transition-slow)' }}
                className="gallery-img"
              />
              <div
                className="gallery-hover-overlay"
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(10, 10, 15, 0.65)',
                  display: 'flex',
                  alignItems: 'flex-end',
                  padding: 'var(--spacing-4)',
                  opacity: 0,
                  transition: 'opacity var(--transition-normal)',
                  pointerEvents: 'none'
                }}
              >
                <div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--text-sm)', color: '#fff', margin: 0 }}>{imgObj.title}</p>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Click to enlarge</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}

      {/* Styled React Lightbox */}
      {lightboxIndex !== null && (
        <div
          onClick={() => setLightboxIndex(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 5, 8, 0.95)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 500,
            padding: 'var(--spacing-4)'
          }}
        >
          {/* Close button */}
          <button
            onClick={() => setLightboxIndex(null)}
            style={{
              position: 'absolute',
              top: 'var(--spacing-6)',
              right: 'var(--spacing-6)',
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              fontSize: 'var(--text-xl)',
              color: '#fff',
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 510
            }}
          >
            ✕
          </button>

          {/* Left Arrow */}
          <button
            onClick={(e) => handleNavigateLightbox(-1, e)}
            style={{
              position: 'absolute',
              left: 'var(--spacing-6)',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              fontSize: 'var(--text-2xl)',
              color: '#fff',
              width: '50px',
              height: '50px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 510
            }}
          >
            ◀
          </button>

          {/* Right Arrow */}
          <button
            onClick={(e) => handleNavigateLightbox(1, e)}
            style={{
              position: 'absolute',
              right: 'var(--spacing-6)',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              fontSize: 'var(--text-2xl)',
              color: '#fff',
              width: '50px',
              height: '50px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 510
            }}
          >
            ▶
          </button>

          {/* Lightbox Media Frame */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--spacing-4)',
              maxWidth: '85%',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()} // Prevent closing lightbox on image click
          >
            <img
              src={unlockedImages[lightboxIndex]?.src}
              alt={unlockedImages[lightboxIndex]?.title}
              style={{
                maxWidth: '100%',
                maxHeight: '75vh',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-xl)',
                objectFit: 'contain'
              }}
            />
            <p style={{ color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'var(--text-base)', margin: 0 }}>
              {unlockedImages[lightboxIndex]?.title}
            </p>
          </div>
        </div>
      )}

      {/* Internal hover interactions style injections */}
      <style jsx global>{`
        .gallery-card:hover .gallery-img {
          transform: scale(1.06);
        }
        .gallery-card:hover .gallery-hover-overlay {
          opacity: 1 !important;
        }
      `}</style>
    </div>
  );
}
