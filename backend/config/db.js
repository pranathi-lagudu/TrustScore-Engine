const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const roundToFour = (value) => Number(Number(value || 0).toFixed(4));
const clamp01 = (value) => Math.min(1, Math.max(0, value));

module.exports = {
  pool,
  roundToFour,
  clamp01,
};
