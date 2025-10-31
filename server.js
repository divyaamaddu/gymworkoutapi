// server.js
require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const REVIEWS_FILE = path.join(DATA_DIR, 'workouts.json');
const PORT = process.env.PORT || 3000;

// Parse API_KEYS env variable into a map: apiKey -> { userId, role }
const rawApiKeys = process.env.API_KEYS || '';
const apiKeyMap = new Map();
if (rawApiKeys) {
  rawApiKeys.split(',').forEach(entry => {
    // entry format: userId:APIKEY:role  (role is optional)
    const parts = entry.split(':');
    const userId = parts[0];
    const key = parts[1];
    const role = parts[2] || 'user';
    if (userId && key) apiKeyMap.set(key, { userId, role });
  });
}

// Ensure data directory & file exist
function ensureDataFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(REVIEWS_FILE)) fs.writeFileSync(REVIEWS_FILE, JSON.stringify([], null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to ensure data file:', err);
    throw err;
  }
}

function readReviews() {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(REVIEWS_FILE, 'utf8');
    try {
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data;
    } catch (err) {
      console.warn('reviews.json corrupted or invalid JSON; resetting to empty list.');
      return [];
    }
  } catch (err) {
    console.error('Error reading reviews:', err);
    return [];
  }
}

function writeReviews(reviews) {
  try {
    const temp = REVIEWS_FILE + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(reviews, null, 2), 'utf8');
    fs.renameSync(temp, REVIEWS_FILE);
  } catch (err) {
    console.error('Error writing reviews:', err);
    throw err;
  }
}

// Auth middleware
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: 'Missing Authorization header' });
  const parts = authHeader.split(' ');
  const token = parts.length === 2 && parts[0].toLowerCase() === 'bearer' ? parts[1] : parts[0];
  const entry = apiKeyMap.get(token);
  if (!entry) return res.status(401).json({ error: 'Invalid API key' });
  req.user = entry; // { userId, role }
  next();
}

// Validate rating 1-5 integer
function validateduration(r) {
  const n = Number(r);
  return Number.isInteger(n) && n >= 30 && n <= 1000;
}

function validateDate(d) {
  const date = new Date(d);
  return !isNaN(date.getTime());    
}


// POST /api/reviews
app.post('/api/workouts', authMiddleware, (req, res) => {
  const { date, exercise, caloriesBurned, duration, notes,} = req.body;
  if (! caloriesBurned|| !exercise ||!exercise) {
    return res.status(400).json({ error: 'bookTitle, author and reviewText are required' });
  }
  if (!validateduration(duration)) return res.status(400).json({ error: 'duration must be only in minutes' });
  if(!validateDate(req.body.date)) return res.status(400).json({ error: 'Invalid date format' });   

  try {
    const reviews = readReviews();
    const duplicate = reviews.find(r => r.exercise === exercise);
    if (duplicate) return res.status(409).json({ error: 'You have already submitted a review for this book' });

    const newReview = {
      id: uuidv4(),
      exercise,
      date,
      duration: Number(duration),
      
      caloriesBurned: Number(caloriesBurned),
        notes: notes || '',

      status: status || 'pending',
      userId: req.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    reviews.push(newReview);
    writeReviews(reviews);

    return res.status(201).json({ message: 'Review created', review: newReview });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/reviews
app.get('/api/workouts', (req, res) => {
  const { author, rating, status, sort } = req.query;
  try {
    let reviews = readReviews();

    if (author) reviews = reviews.filter(r => String(r.author).toLowerCase().includes(String(author).toLowerCase()));
    if (rating) reviews = reviews.filter(r => Number(r.rating) === Number(rating));
    if (status) reviews = reviews.filter(r => String(r.status).toLowerCase() === String(status).toLowerCase());

    if (sort) {
      const [field, dir] = String(sort).split(':');
      const direction = (dir || 'asc').toLowerCase() === 'desc' ? -1 : 1;
      if (field === 'duration' || field === 'caloriesBurned') {
        reviews.sort((a, b) => (a.rating - b.rating) * direction);
      } else if (field === 'date' || field === 'createdAt') {
        reviews.sort((a, b) => (new Date(a.createdAt) - new Date(b.createdAt)) * direction);
      }
    }

    return res.json(reviews);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to read reviews' });
  }
});

// PUT /api/reviews/:id
app.put('/api/workouts/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { reviewText, rating, tags } = req.body;
  if (rating !== undefined && !validateduration(rating)) return res.status(400).json({ error: 'rating must be integer between 1 and 5' });

  try {
    const reviews = readReviews();
    const idx = reviews.findIndex(r => r.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Review not found' });
    const review = reviews[idx];

    if (review.userId !== req.user.userId) return res.status(403).json({ error: 'Not authorized to update this review' });

    if (reviewText !== undefined) review.reviewText = reviewText;
    if (duration !== undefined) review.rating = Number(duration);
    if (tags !== undefined) review.tags = Array.isArray(tags) ? tags : [tags];
    review.updatedAt = new Date().toISOString();

    reviews[idx] = review;
    writeReviews(reviews);

    return res.json({ message: 'Review updated', review });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/workouts/:id
app.delete('/api/reviews/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  try {
    const reviews = readReviews();
    const idx = reviews.findIndex(r => r.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Review not found' });
    const review = reviews[idx];

    if (review.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this review' });
    }

    reviews.splice(idx, 1);
    writeReviews(reviews);

    return res.json({ message: 'Review deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/', (req, res) => res.send('Advanced Book Review API (sync fs) is running'));

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
