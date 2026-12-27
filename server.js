require('dotenv').config();
const express = require('express');
const cors = require('cors');
const snowflake = require('snowflake-sdk');

const required = ['ACCOUNT', 'USERNAME', 'PASSWORD', 'WAREHOUSE', 'DATABASE', 'SCHEMA']
  .map((key) => `SNOWFLAKE_${key}`);
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing in .env: ${missing.join(', ')}`);
  process.exit(1);
}

// A pool opens connections when needed and replaces broken ones
const pool = snowflake.createPool({
  account: process.env.SNOWFLAKE_ACCOUNT,
  username: process.env.SNOWFLAKE_USERNAME,
  password: process.env.SNOWFLAKE_PASSWORD,
  warehouse: process.env.SNOWFLAKE_WAREHOUSE,
  database: process.env.SNOWFLAKE_DATABASE,
  schema: process.env.SNOWFLAKE_SCHEMA,
}, { min: 0, max: 5 });

const runQuery = (sqlText, binds = []) =>
  pool.use((connection) => new Promise((resolve, reject) => {
    connection.execute({
      sqlText,
      binds,
      complete: (err, stmt, rows) => (err ? reject(err) : resolve(rows)),
    });
  }));

const app = express();
const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',');
app.use(cors({ origin: origins }));
app.use(express.json());

// Remove sensitive columns before sending rows to the browser
const SENSITIVE = /password|token|secret|salt|hash|pin/i;
const clean = (row) =>
  Object.fromEntries(Object.entries(row).filter(([key]) => !SENSITIVE.test(key)));

app.get('/api/data', async (req, res) => {
  const rows = await runQuery('SELECT * FROM USERS LIMIT 100');
  res.json(rows.map(clean));
});

// Express 5 sends errors from async routes here
app.use((err, req, res, next) => {
  console.error('Request error:', err.message);
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

// Listen on 0.0.0.0 so it works with both localhost and your local IP address
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
});
