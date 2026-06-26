const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'tasks.json');

// Middleware to parse incoming JSON requests
app.use(express.json());

// Serve static frontend files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// =====================================================================
// PARTICIPANTS: Write your API routes for Authentication and CRUD below
// =====================================================================

// Example Route (You can delete this)
app.get('/api/health', (req, res) => {
    res.json({ status: 'Server is running normally.' });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop.');
});