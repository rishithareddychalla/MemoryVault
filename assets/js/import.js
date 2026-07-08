/* assets/js/import.js */

import { importBackup } from './storage.js';
import { showToast } from './ui.js';
import { $ } from './utils.js';

export function initImport(onImportComplete) {
  const fileInput = $('#import-file-input');
  const dropZone = $('#import-dropzone');
  
  if (!fileInput) return;

  // File Selector Input Change
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      processImportFile(file, onImportComplete);
    }
  });

  // Drag and drop events
  if (dropZone) {
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) {
        processImportFile(file, onImportComplete);
      }
    });

    dropZone.addEventListener('click', () => {
      fileInput.click();
    });
  }
}

function processImportFile(file, onComplete) {
  if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
    showToast('Please select a valid .json file.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const backupData = JSON.parse(event.target.result);
      const results = importBackup(backupData);
      
      showToast(`Import Success: Added ${results.addedCount}, Merged ${results.mergedCount} capsule(s)`, 'success');
      
      if (onComplete) {
        onComplete();
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Corrupted backup file.', 'error');
    }
  };
  reader.onerror = () => {
    showToast('Failed to read the file.', 'error');
  };
  reader.readAsText(file);
}
