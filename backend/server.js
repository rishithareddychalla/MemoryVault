/* backend/server.js */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { connectDB } = require('./config/db');
const Capsule = require('./models/Capsule');
const Activity = require('./models/Activity');
const Achievement = require('./models/Achievement');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // Allow all origins for easy hackathon testing/deployments
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

// Body parsing middleware (Large size caps to allow Base64 media notes)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

/**
 * Capsule State Calculation Helper (Runs on Backend for security!)
 */
function getCapsuleState(capsule) {
  if (capsule.isDeleted) return 'deleted';
  if (capsule.isArchived) return 'archived';

  const unlockDate = new Date(`${capsule.unlockDate}T${capsule.unlockTime || '00:00'}:00`);
  const now = new Date();
  
  if (unlockDate <= now) {
    if (capsule.expirationDate) {
      const expDate = new Date(`${capsule.expirationDate}T23:59:59`);
      if (expDate < now) return 'expired';
    }
    return 'unlocked';
  }

  // Under 24 hours (86,400,000 milliseconds)
  if (unlockDate - now <= 24 * 60 * 60 * 1000) {
    return 'unlocking-soon';
  }

  return 'locked';
}

/**
 * Enforce backend security: Strips secret data fields if the capsule is still locked
 */
function secureCapsule(capsule) {
  const state = getCapsuleState(capsule);
  const data = capsule.toJSON();
  
  if (state === 'locked' || state === 'unlocking-soon') {
    data.message = '';
    data.images = [];
    data.audio = null;
    data.file = null;
    data.isLocked = true; // Flag for frontend utility
  } else {
    data.isLocked = false;
  }
  
  data.state = state;
  return data;
}

// Logging helper utility
async function logActivity(type, capsuleId, title) {
  try {
    const id = 'act_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);
    await Activity.create({ id, type, capsuleId, title });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}

/**
 * API ENDPOINTS
 */

// 1. GET /api/capsules - Fetch filtered/sorted capsules list
app.get('/api/capsules', async (req, res) => {
  try {
    const { state = 'all', category = 'all', visibility = 'all', search = '', sortBy = 'newest' } = req.query;
    
    // Fetch all capsules from database
    let dbCapsules = await Capsule.findAll();
    let list = dbCapsules;

    // Apply Soft-deletion/Archiving states filters
    if (state === 'trash') {
      list = list.filter(c => c.isDeleted);
    } else {
      list = list.filter(c => !c.isDeleted);

      if (state === 'archived') {
        list = list.filter(c => c.isArchived);
      } else {
        list = list.filter(c => !c.isArchived);

        if (state === 'locked') {
          list = list.filter(c => {
            const s = getCapsuleState(c);
            return s === 'locked' || s === 'unlocking-soon';
          });
        } else if (state === 'unlocked') {
          list = list.filter(c => getCapsuleState(c) === 'unlocked');
        } else if (state === 'soon') {
          list = list.filter(c => getCapsuleState(c) === 'unlocking-soon');
        } else if (state === 'favorites') {
          list = list.filter(c => c.isFavorite);
        }
      }
    }

    // Category Filter
    if (category !== 'all') {
      list = list.filter(c => c.category === category);
    }

    // Visibility Filter
    if (visibility !== 'all') {
      list = list.filter(c => c.visibility === visibility);
    }

    // Search query matching
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(c => {
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchDesc = c.description.toLowerCase().includes(q);
        const matchCategory = c.category.toLowerCase().includes(q);
        const matchTags = (c.tags || []).some(tag => tag.toLowerCase().includes(q));
        
        const isPast = getCapsuleState(c) === 'unlocked';
        if (isPast) {
          const matchMessage = c.message.toLowerCase().includes(q);
          return matchTitle || matchDesc || matchCategory || matchTags || matchMessage;
        }
        return matchTitle || matchDesc || matchCategory || matchTags;
      });
    }

    // Sort capsules
    list.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'unlock-date':
          return new Date(`${a.unlockDate}T${a.unlockTime || '00:00'}`) - new Date(`${b.unlockDate}T${b.unlockTime || '00:00'}`);
        case 'created-date':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'alphabetical':
          return a.title.localeCompare(b.title);
        case 'favorites':
          return (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0);
        case 'newest':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    // Enforce lock security filter mapping
    const securedList = list.map(secureCapsule);
    res.json(securedList);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch capsules.' });
  }
});

// 2. GET /api/capsules/:id - Get single capsule details securely
app.get('/api/capsules/:id', async (req, res) => {
  try {
    const capsule = await Capsule.findByPk(req.params.id);
    if (!capsule) {
      return res.status(404).json({ error: 'Capsule not found.' });
    }

    // Apply security strip filter
    const secured = secureCapsule(capsule);
    res.json(secured);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch capsule detail.' });
  }
});

// 3. POST /api/capsules - Seal new capsule record
app.post('/api/capsules', async (req, res) => {
  try {
    const { title, description, message, unlockDate, unlockTime, expirationDate, category, color, icon, visibility, isFavorite, tags, mood, coverImage, images, audio, file, location } = req.body;

    if (!title || !unlockDate) {
      return res.status(400).json({ error: 'Title and unlockDate are required fields.' });
    }

    // Enforce future date validation
    const unlockTimeVal = unlockTime || '00:00';
    const targetDate = new Date(`${unlockDate}T${unlockTimeVal}:00`);
    if (targetDate <= new Date()) {
      return res.status(400).json({ error: 'Unlock time must occur in the future.' });
    }

    const id = 'cv_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);

    const newCapsule = await Capsule.create({
      id,
      title,
      description: description || '',
      message: message || '',
      unlockDate,
      unlockTime: unlockTimeVal,
      expirationDate: expirationDate || null,
      category: category || 'other',
      color: color || '#3b82f6',
      icon: icon || '📦',
      visibility: visibility || 'private',
      isFavorite: !!isFavorite,
      tags: tags || [],
      mood: mood || 'peaceful',
      coverImage: coverImage || null,
      images: images || [],
      audio: audio || null,
      file: file || null,
      location: location || ''
    });

    await logActivity('create', id, title);
    res.status(201).json(secureCapsule(newCapsule));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to seal capsule. Database size might be exceeded.' });
  }
});

// 4. PUT /api/capsules/:id - Modify capsule state flags (fav, archive, trash toggle)
app.put('/api/capsules/:id', async (req, res) => {
  try {
    const capsule = await Capsule.findByPk(req.params.id);
    if (!capsule) {
      return res.status(404).json({ error: 'Capsule not found.' });
    }

    const { isFavorite, isArchived, isDeleted } = req.body;

    // Detect shifts to log activities
    if (isDeleted !== undefined && isDeleted !== capsule.isDeleted) {
      await logActivity(isDeleted ? 'delete' : 'restore', capsule.id, capsule.title);
      capsule.isDeleted = isDeleted;
    }
    if (isArchived !== undefined && isArchived !== capsule.isArchived) {
      await logActivity(isArchived ? 'archive' : 'restore', capsule.id, capsule.title);
      capsule.isArchived = isArchived;
    }
    if (isFavorite !== undefined && isFavorite !== capsule.isFavorite) {
      await logActivity('favorite', capsule.id, capsule.title);
      capsule.isFavorite = isFavorite;
    }

    // Allow metadata modifications only if capsule is unlocked (for lock safety integrity)
    const isLocked = getCapsuleState(capsule) === 'locked' || getCapsuleState(capsule) === 'unlocking-soon';
    if (!isLocked) {
      const { title, description, message, tags, mood, location } = req.body;
      if (title) capsule.title = title;
      if (description !== undefined) capsule.description = description;
      if (message !== undefined) capsule.message = message;
      if (tags !== undefined) capsule.tags = tags;
      if (mood !== undefined) capsule.mood = mood;
      if (location !== undefined) capsule.location = location;
    }

    await capsule.save();
    res.json(secureCapsule(capsule));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update capsule.' });
  }
});

// 5. DELETE /api/capsules/:id - Permanently purge records
app.delete('/api/capsules/:id', async (req, res) => {
  try {
    const capsule = await Capsule.findByPk(req.params.id);
    if (!capsule) {
      return res.status(404).json({ error: 'Capsule not found.' });
    }

    await capsule.destroy();
    res.json({ success: true, message: 'Capsule permanently purged.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete capsule.' });
  }
});

// 6. GET /api/stats - Dashboard analytics calculations
app.get('/api/stats', async (req, res) => {
  try {
    const capsules = await Capsule.findAll();
    const nonDeleted = capsules.filter(c => !c.isDeleted);
    
    let locked = 0;
    let unlocked = 0;
    let favorites = 0;
    let archived = 0;
    let unlocksToday = 0;
    let upcomingUnlocks = 0;

    const todayStr = new Date().toISOString().split('T')[0];

    nonDeleted.forEach(c => {
      const state = getCapsuleState(c);
      
      if (c.isArchived) {
        archived++;
      } else {
        if (state === 'locked' || state === 'unlocking-soon') {
          locked++;
          upcomingUnlocks++;
        } else if (state === 'unlocked') {
          unlocked++;
        }
        
        if (c.unlockDate === todayStr) {
          unlocksToday++;
        }
      }
      
      if (c.isFavorite) {
        favorites++;
      }
    });

    res.json({
      total: nonDeleted.length,
      locked,
      unlocked,
      favorites,
      archived,
      unlocksToday,
      upcomingUnlocks,
      deleted: capsules.filter(c => c.isDeleted).length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compile statistics.' });
  }
});

// 7. GET /api/activities - Fetch activity logs trail
app.get('/api/activities', async (req, res) => {
  try {
    const list = await Activity.findAll({
      limit: 30,
      order: [['timestamp', 'DESC']]
    });
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch logs.' });
  }
});

// POST /api/activities/clear - Clear logs history
app.post('/api/activities/clear', async (req, res) => {
  try {
    await Activity.destroy({ where: {}, truncate: true });
    res.json({ success: true, message: 'Logs purged.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to clear logs.' });
  }
});

// 8. GET /api/achievements - Fetch unlocked badges list
app.get('/api/achievements', async (req, res) => {
  try {
    const list = await Achievement.findAll();
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch achievements.' });
  }
});

// POST /api/achievements/unlock - Record unlocked badge
app.post('/api/achievements/unlock', async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: 'Achievement ID is required.' });

    const exists = await Achievement.findByPk(id);
    if (!exists) {
      await Achievement.create({ id });
      await logActivity('achievement', id, id);
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save achievement.' });
  }
});

// 9. BACKUP EXPORT & IMPORT ENDPOINTS
app.get('/api/backup/export', async (req, res) => {
  try {
    const capsules = await Capsule.findAll();
    const achievements = await Achievement.findAll();
    const activity = await Activity.findAll();
    
    // Default settings response placeholder
    const settings = { theme: 'auto', accentColor: '#3b82f6', notifyUnlocked: true };

    res.json({
      app: 'ChronoVault',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      capsules,
      settings,
      achievements,
      activity
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compile database export.' });
  }
});

app.post('/api/backup/import', async (req, res) => {
  try {
    const { capsules = [], achievements = [] } = req.body;
    
    let addedCount = 0;
    let mergedCount = 0;

    for (const cap of capsules) {
      if (!cap.id || !cap.title || !cap.unlockDate) continue;

      const exists = await Capsule.findByPk(cap.id);
      if (exists) {
        await exists.update(cap);
        mergedCount++;
      } else {
        await Capsule.create(cap);
        addedCount++;
      }
    }

    for (const ach of achievements) {
      if (!ach.id) continue;
      const exists = await Achievement.findByPk(ach.id);
      if (!exists) {
        await Achievement.create({ id: ach.id, unlockedAt: ach.unlockedAt });
      }
    }

    await logActivity('import', null, `Imported ${addedCount + mergedCount} records`);
    res.json({ addedCount, mergedCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Import parsing failed. Database sizes exceeded.' });
  }
});

// 10. POST /api/storage/wipe - Reset database tables
app.post('/api/storage/wipe', async (req, res) => {
  try {
    await Capsule.destroy({ where: {}, truncate: true });
    await Activity.destroy({ where: {}, truncate: true });
    await Achievement.destroy({ where: {}, truncate: true });
    res.json({ success: true, message: 'Purged database clean.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reset database.' });
  }
});

// Default server health route
app.get('/', (req, res) => {
  res.send('⏳ ChronoVault API Server is running.');
});

// Start listening
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
});
