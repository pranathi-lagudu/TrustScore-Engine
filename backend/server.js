const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { pool } = require('./config/db');
const { startScheduler } = require('./jobs/scheduler');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ success: true, data: { status: 'ok' } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Database unavailable' });
  }
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/posts', require('./routes/postRoutes'));
app.use('/api/interactions', require('./routes/interactionRoutes'));
app.use('/api/topics', require('./routes/topicRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ success: false, message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  try {
    await pool.query('SELECT 1');
    console.log(`Backend running on port ${PORT}`);
    startScheduler();
  } catch (error) {
    console.error('Failed to connect to MySQL:', error.message);
  }
});
