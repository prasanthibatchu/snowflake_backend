require('dotenv').config();
const express = require('express');
const cors = require('cors');
const snowflake = require('snowflake-sdk');

const app = express();
app.use(cors()); // Allows React on localhost or your local IP to call this API
app.use(express.json());

// Configure Snowflake connection using .env variables
const connection = snowflake.createConnection({
  account: process.env.SNOWFLAKE_ACCOUNT,
  username: process.env.SNOWFLAKE_USERNAME,
  password: process.env.SNOWFLAKE_PASSWORD,
  warehouse: process.env.SNOWFLAKE_WAREHOUSE,
  database: process.env.SNOWFLAKE_DATABASE,
  schema: process.env.SNOWFLAKE_SCHEMA
});

// Connect to Snowflake when the server starts
connection.connect((err, conn) => {
  if (err) {
    console.error('❌ Unable to connect to Snowflake: ' + err.message);
  } else {
    console.log('✅ Successfully connected to Snowflake! Connection ID: ' + conn.getId());
  }
});

// API endpoint to fetch data from your USERS table
app.get('/api/data', (req, res) => {
  connection.execute({
    sqlText: 'SELECT * FROM USERS;',
    complete: (err, stmt, rows) => {
      if (err) {
        console.error('Query error:', err.message);
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  });
});

// Listen on 0.0.0.0 so it works with both localhost and your local IP address
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
});
