/* frontend/src/components/CreateModal.js */

import React, { useState, useRef, useEffect } from 'react';
import { compressImage, fileToBase64, formatBytes } from '@/utils/utils';

export default function CreateModal({ isOpen, onClose, onSeal }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [message, setMessage] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [unlockTime, setUnlockTime] = useState('00:00');
  const [category, setCategory] = useState('personal');
  const [mood, setMood] = useState('peaceful');
  const [color, setColor] = useState('#3b82f6');
  const [icon, setIcon] = useState('📦');
  const [visibility, setVisibility] = useState('private');
  const [isFavorite, setIsFavorite] = useState(false);
  const [tagsStr, setTagsStr] = useState('');
  const [location, setLocation] = useState('');

  // Attachments temp store
  const [coverBase64, setCoverBase64] = useState(null);
  const [galleryBase64, setGalleryBase64] = useState([]);
  const [fileAttachment, setFileAttachment] = useState(null);
  const [recordedAudioBase64, setRecordedAudioBase64] = useState(null);

  // Status displays
  const [coverName, setCoverName] = useState('');
  const [fileName, setFileName] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState('00:00');

  // Input refs for clicking dragzones
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Audio Recorder refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const drawVisualRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const visualizerCanvasRef = useRef(null);

  // Reset form states
  const clearForm = () => {
    setTitle('');
    setDesc('');
    setMessage('');
    setUnlockDate('');
    setUnlockTime('00:00');
    setCategory('personal');
    setMood('peaceful');
    setColor('#3b82f6');
    setIcon('📦');
    setVisibility('private');
    setIsFavorite(false);
    setTagsStr('');
    setLocation('');
    setCoverBase64(null);
    setGalleryBase64([]);
    setFileAttachment(null);
    setRecordedAudioBase64(null);
    setCoverName('');
    setFileName('');
    setIsRecording(false);
    setRecordingDuration('00:00');

    // Clean any ongoing loops
    stopRecording();
  };

  useEffect(() => {
    if (!isOpen) {
      clearForm();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Process banner cover
  const handleCoverSelect = async (file) => {
    try {
      const base64 = await compressImage(file, 1200, 600, 0.7);
      setCoverBase64(base64);
      setCoverName(file.name);
    } catch (err) {
      alert('Failed to process image.');
    }
  };

  // Process sub gallery images
  const handleGallerySelect = async (files) => {
    try {
      const list = [...galleryBase64];
      for (const file of files) {
        const base64 = await compressImage(file, 1000, 1000, 0.75);
        list.push(base64);
      }
      setGalleryBase64(list);
    } catch (err) {
      alert('Failed to process gallery photos.');
    }
  };

  // Process file attachments
  const handleFileSelect = async (file) => {
    if (file.size > 1.5 * 1024 * 1024) {
      alert('File attachments are strictly capped at 1.5MB to prevent database footprint overflow.');
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setFileAttachment({
        name: file.name,
        type: file.type,
        data: base64,
        size: file.size
      });
      setFileName(file.name);
    } catch (err) {
      alert('Failed to read file.');
    }
  };

  // Audio Recording actions
  const startRecording = async (e) => {
    e.preventDefault();
    try {
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const base64 = await fileToBase64(audioBlob);
        setRecordedAudioBase64(base64);
      };

      mediaRecorder.start();
      setIsRecording(true);

      // Duration ticking clock
      const startTime = Date.now();
      setRecordingDuration('00:00');
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
        const secs = String(elapsed % 60).padStart(2, '0');
        setRecordingDuration(`${mins}:${secs}`);
      }, 1000);

      // Symmetrical canvas visualizer wave initialization
      visualizeAudio(stream);

    } catch (err) {
      alert('Cannot access microphone. Ensure permissions are allowed.');
    }
  };

  function stopRecording(e) {
    if (e) e.preventDefault();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    clearInterval(recordingTimerRef.current);
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    cancelAnimationFrame(drawVisualRef.current);
    
    // Clear visualizer canvas
    if (visualizerCanvasRef.current) {
      const ctx = visualizerCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, visualizerCanvasRef.current.width, visualizerCanvasRef.current.height);
    }
    setIsRecording(false);
  }

  const visualizeAudio = (stream) => {
    if (!visualizerCanvasRef.current) return;
    const canvas = visualizerCanvasRef.current;
    const ctx = canvas.getContext('2d');

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    audioCtxRef.current = audioCtx;
    const analyser = audioCtx.createAnalyser();
    analyserRef.current = analyser;

    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      drawVisualRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width / bufferLength) * 1.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
        ctx.fillStyle = `rgba(59, 130, 246, ${barHeight / canvas.height + 0.3})`;
        ctx.fillRect(x, (canvas.height - barHeight) / 2, barWidth - 2, barHeight);
        x += barWidth;
      }
    };

    draw();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title) {
      alert('Capsule Title is strictly required.');
      return;
    }
    if (!unlockDate) {
      alert('Unlock Date is strictly required.');
      return;
    }

    const targetDate = new Date(`${unlockDate}T${unlockTime}:00`);
    if (targetDate <= new Date()) {
      alert('Unlock time must represent a future timestamp.');
      return;
    }

    // Parse comma separated tags
    const tags = tagsStr
      ? tagsStr.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean)
      : [];

    const capsuleData = {
      title,
      description: desc,
      message,
      unlockDate,
      unlockTime,
      category,
      mood,
      color,
      icon,
      visibility,
      isFavorite,
      tags,
      coverImage: coverBase64,
      images: galleryBase64,
      audio: recordedAudioBase64,
      file: fileAttachment,
      location
    };

    onSeal(capsuleData);
    clearForm();
  };

  // Drag and Drop helpers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
  };

  return (
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`} role="dialog" aria-modal="true">
      <div className="modal-container">
        
        <div className="modal-header">
          <h2 className="modal-title">📦 Create & Seal Digital Capsule</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Capsule Title *</label>
                <input
                  type="text"
                  className="input-field"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="E.g. Letters to my future self..."
                  required
                  maxLength={80}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="personal">Personal Keep</option>
                  <option value="future-self">Letters to Future Self</option>
                  <option value="predictions">Future Predictions</option>
                  <option value="bucket-list">Bucket List Logs</option>
                  <option value="secret">Confidential Secrets</option>
                  <option value="other">Other Memories</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Brief Description</label>
              <input
                type="text"
                className="input-field"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="A single sentence summary..."
                maxLength={150}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Rich Long Memo Note</label>
              <textarea
                className="input-field"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write anything you wish to preserve. Text will be fully encrypted until threshold unlock."
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Unlock Date *</label>
                <input
                  type="date"
                  className="input-field"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Unlock Time</label>
                <input
                  type="time"
                  className="input-field"
                  value={unlockTime}
                  onChange={(e) => setUnlockTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Sealing Mood</label>
                <select className="input-field" value={mood} onChange={(e) => setMood(e.target.value)}>
                  <option value="excited">excited 🥳</option>
                  <option value="peaceful">peaceful 🧘</option>
                  <option value="nostalgic">nostalgic 🕰️</option>
                  <option value="hopeful">hopeful 🌈</option>
                  <option value="anxious">anxious 😰</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Accent Card Color</label>
                <input
                  type="color"
                  className="input-field"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  style={{ height: '42px', padding: 0, cursor: 'pointer' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Icon / Emoji Representation</label>
                <input
                  type="text"
                  className="input-field"
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  maxLength={4}
                  style={{ textAlign: 'center' }}
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Visibility</label>
                <select className="input-field" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="private">Private Lock</option>
                  <option value="public">Public Lock</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Tags (comma separated)</label>
                <input
                  type="text"
                  className="input-field"
                  value={tagsStr}
                  onChange={(e) => setTagsStr(e.target.value)}
                  placeholder="e.g. 2026, college, wishes"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Location (Optional)</label>
                <input
                  type="text"
                  className="input-field"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. London, UK"
                />
              </div>
            </div>

            <div className="form-group" style={{ flexDirection: 'row', gap: 'var(--spacing-3)', alignItems: 'center', margin: 'var(--spacing-4) 0' }}>
              <input
                type="checkbox"
                id="react-fav-check"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="react-fav-check" className="form-label" style={{ marginBottom: 0, cursor: 'pointer', userSelect: 'none' }}>
                Pin to Favorites collection
              </label>
            </div>

            {/* Cover Image Dragzone */}
            <div className="form-group">
              <label className="form-label">Capsule Cover Banner</label>
              <div
                className="upload-dropzone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={async (e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('dragover');
                  const file = e.dataTransfer.files[0];
                  if (file) handleCoverSelect(file);
                }}
                onClick={() => coverInputRef.current.click()}
              >
                <div className="upload-icon">🖼️</div>
                <p className="upload-status-text" style={coverName ? { color: 'var(--accent-color)' } : {}}>
                  {coverName || 'Drag & drop cover banner image here, or click to browse'}
                </p>
                <input
                  type="file"
                  ref={coverInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) handleCoverSelect(file);
                  }}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* Multiple Gallery Images Dragzone */}
            <div className="form-group">
              <label className="form-label">Memory Photo Grid (Multiple)</label>
              <div
                className="upload-dropzone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={async (e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('dragover');
                  const files = Array.from(e.dataTransfer.files);
                  if (files.length > 0) handleGallerySelect(files);
                }}
                onClick={() => galleryInputRef.current.click()}
              >
                <div className="upload-icon">📷</div>
                <p className="upload-status-text" style={galleryBase64.length > 0 ? { color: 'var(--accent-color)' } : {}}>
                  {galleryBase64.length > 0
                    ? `${galleryBase64.length} image(s) processed`
                    : 'Drag & drop multiple gallery images here'}
                </p>
                <input
                  type="file"
                  ref={galleryInputRef}
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files);
                    if (files.length > 0) handleGallerySelect(files);
                  }}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* Audio Voice Recording Block */}
            <div className="form-group">
              <label className="form-label">Audio Voice Record Attachment</label>
              <div className="glass-card" style={{ padding: 'var(--spacing-4)', background: 'var(--bg-glass-card)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', flex: 1 }}>
                  {!isRecording ? (
                    <button className="btn btn-secondary btn-icon" onClick={startRecording} title="Start Microphone Recording">🎙️</button>
                  ) : (
                    <button className="btn btn-secondary btn-icon" onClick={stopRecording} style={{ background: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.4)', color: '#ef4444' }} title="Stop Recording">🛑</button>
                  )}
                  <div style={{ flex: 1, height: '36px', overflow: 'hidden', borderRadius: 'var(--radius-sm)', background: 'var(--bg-glass-input)' }}>
                    <canvas ref={visualizerCanvasRef} style={{ width: '100%', height: '100%' }}></canvas>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>{recordingDuration}</span>
                  {recordedAudioBase64 && (
                    <span style={{ color: '#10b981', fontSize: 'var(--text-xs)', fontWeight: 800 }}>✓ Cached</span>
                  )}
                </div>
              </div>
            </div>

            {/* File Attachment Dragzone */}
            <div className="form-group">
              <label className="form-label">Documents File Attachment (PDF, Zip, Doc up to 1.5MB)</label>
              <div
                className="upload-dropzone"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={async (e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('dragover');
                  const file = e.dataTransfer.files[0];
                  if (file) handleFileSelect(file);
                }}
                onClick={() => fileInputRef.current.click()}
              >
                <div className="upload-icon">📎</div>
                <p className="upload-status-text" style={fileName ? { color: 'var(--accent-color)' } : {}}>
                  {fileName
                    ? `${fileName} (${formatBytes(fileAttachment?.size)})`
                    : 'Drag & drop file attachments (PDF, Zip, Doc up to 1.5MB)'}
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) handleFileSelect(file);
                  }}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel Builder</button>
            <button type="submit" className="btn btn-primary">Seal Capsule 🔐</button>
          </div>
        </form>

      </div>
    </div>
  );
}
