const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(__dirname, 'data');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// In-memory session store: { token: userId }
const sessions = {};

// Middleware to parse incoming JSON requests
app.use(express.json());

// Serve static frontend files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// =====================================================================
// Helper functions for reading and writing JSON data files
// =====================================================================

/**
 * Read and parse a JSON file. Returns an empty array if file
 * doesn't exist or contains invalid JSON.
 */
function readJSON(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, '[]', 'utf8');
            return [];
        }
        const data = fs.readFileSync(filePath, 'utf8');
        if (!data || data.trim() === '') {
            return [];
        }
        return JSON.parse(data);
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err.message);
        return [];
    }
}

/**
 * Write data as formatted JSON to a file.
 */
function writeJSON(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// =====================================================================
// Cookie parsing helper
// =====================================================================

/**
 * Parse cookies from the Cookie header string.
 */
function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(';').forEach(cookie => {
        const parts = cookie.split('=');
        const name = parts[0].trim();
        const value = parts.slice(1).join('=').trim();
        if (name) cookies[name] = value;
    });
    return cookies;
}

// =====================================================================
// Authentication Middleware
// =====================================================================

/**
 * Middleware that checks for a valid session token in the cookies.
 * If valid, attaches req.userId. Otherwise returns 401.
 */
function authMiddleware(req, res, next) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies['session_token'];

    if (!token || !sessions[token]) {
        return res.status(401).json({ error: 'You must be logged in to perform this action.' });
    }

    req.userId = sessions[token];
    next();
}

// =====================================================================
// AUTH ROUTES
// =====================================================================

/**
 * POST /api/register
 * Register a new user with username and password.
 * Password must be at least 8 characters long.
 */
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validate input
        if (!username || !username.trim()) {
            return res.status(400).json({ error: 'Username is required.' });
        }
        if (!password) {
            return res.status(400).json({ error: 'Password is required.' });
        }
        if (password.length < 8) {
            return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        }

        const users = readJSON(USERS_FILE);

        // Check if username already exists
        const existingUser = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
        if (existingUser) {
            return res.status(409).json({ error: 'Username already exists. Please choose a different one.' });
        }

        // Hash password and create user
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = {
            id: uuidv4(),
            username: username.trim(),
            password: hashedPassword
        };

        users.push(newUser);
        writeJSON(USERS_FILE, users);

        res.status(201).json({ message: 'Account created successfully! You can now log in.' });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'An unexpected error occurred during registration.' });
    }
});

/**
 * POST /api/login
 * Authenticate a user and create a session.
 */
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validate input
        if (!username || !username.trim()) {
            return res.status(400).json({ error: 'Username is required.' });
        }
        if (!password) {
            return res.status(400).json({ error: 'Password is required.' });
        }

        const users = readJSON(USERS_FILE);

        // Find user by username (case-insensitive)
        const user = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
        if (!user) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        // Compare password with stored hash
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        // Create session token
        const token = uuidv4();
        sessions[token] = user.id;

        // Set cookie
        res.setHeader('Set-Cookie', `session_token=${token}; HttpOnly; Path=/; SameSite=Strict`);

        res.json({ message: 'Login successful!', username: user.username });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'An unexpected error occurred during login.' });
    }
});

/**
 * POST /api/logout
 * Destroy the current session and clear the cookie.
 */
app.post('/api/logout', (req, res) => {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies['session_token'];

        if (token && sessions[token]) {
            delete sessions[token];
        }

        // Clear cookie
        res.setHeader('Set-Cookie', 'session_token=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict');
        res.json({ message: 'Logged out successfully.' });
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).json({ error: 'An unexpected error occurred during logout.' });
    }
});

/**
 * GET /api/me
 * Check if the current session is valid and return user info.
 */
app.get('/api/me', (req, res) => {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies['session_token'];

        if (!token || !sessions[token]) {
            return res.status(401).json({ error: 'Not authenticated.' });
        }

        const users = readJSON(USERS_FILE);
        const user = users.find(u => u.id === sessions[token]);

        if (!user) {
            delete sessions[token];
            return res.status(401).json({ error: 'User not found.' });
        }

        res.json({ username: user.username, id: user.id });
    } catch (err) {
        console.error('Auth check error:', err);
        res.status(500).json({ error: 'An unexpected error occurred.' });
    }
});

// =====================================================================
// TASK CRUD ROUTES (all protected by authMiddleware)
// =====================================================================

/**
 * GET /api/tasks
 * Get all tasks belonging to the logged-in user.
 */
app.get('/api/tasks', authMiddleware, (req, res) => {
    try {
        const tasks = readJSON(TASKS_FILE);
        const userTasks = tasks.filter(t => t.userId === req.userId);
        res.json(userTasks);
    } catch (err) {
        console.error('Error fetching tasks:', err);
        res.status(500).json({ error: 'Failed to load tasks.' });
    }
});

/**
 * POST /api/tasks
 * Create a new task. Requires title and description.
 */
app.post('/api/tasks', authMiddleware, (req, res) => {
    try {
        const { title, description } = req.body;

        // Validate input
        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Task title is required.' });
        }
        if (!description || !description.trim()) {
            return res.status(400).json({ error: 'Task description is required.' });
        }

        const tasks = readJSON(TASKS_FILE);

        const newTask = {
            id: uuidv4(),
            userId: req.userId,
            title: title.trim(),
            description: description.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.push(newTask);
        writeJSON(TASKS_FILE, tasks);

        res.status(201).json(newTask);
    } catch (err) {
        console.error('Error creating task:', err);
        res.status(500).json({ error: 'Failed to create task.' });
    }
});

/**
 * PUT /api/tasks/:id
 * Update an existing task. Only the task owner can update it.
 */
app.put('/api/tasks/:id', authMiddleware, (req, res) => {
    try {
        const taskId = req.params.id;
        const { title, description, completed } = req.body;

        const tasks = readJSON(TASKS_FILE);
        const taskIndex = tasks.findIndex(t => t.id === taskId);

        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        // Ensure the task belongs to the logged-in user
        if (tasks[taskIndex].userId !== req.userId) {
            return res.status(403).json({ error: 'You do not have permission to edit this task.' });
        }

        // Update fields if provided
        if (title !== undefined) {
            if (!title.trim()) {
                return res.status(400).json({ error: 'Task title cannot be empty.' });
            }
            tasks[taskIndex].title = title.trim();
        }
        if (description !== undefined) {
            if (!description.trim()) {
                return res.status(400).json({ error: 'Task description cannot be empty.' });
            }
            tasks[taskIndex].description = description.trim();
        }
        if (completed !== undefined) {
            tasks[taskIndex].completed = Boolean(completed);
        }

        writeJSON(TASKS_FILE, tasks);

        res.json(tasks[taskIndex]);
    } catch (err) {
        console.error('Error updating task:', err);
        res.status(500).json({ error: 'Failed to update task.' });
    }
});

/**
 * DELETE /api/tasks/:id
 * Delete a task. Only the task owner can delete it.
 */
app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
    try {
        const taskId = req.params.id;

        const tasks = readJSON(TASKS_FILE);
        const taskIndex = tasks.findIndex(t => t.id === taskId);

        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        // Ensure the task belongs to the logged-in user
        if (tasks[taskIndex].userId !== req.userId) {
            return res.status(403).json({ error: 'You do not have permission to delete this task.' });
        }

        tasks.splice(taskIndex, 1);
        writeJSON(TASKS_FILE, tasks);

        res.json({ message: 'Task deleted successfully.' });
    } catch (err) {
        console.error('Error deleting task:', err);
        res.status(500).json({ error: 'Failed to delete task.' });
    }
});

// =====================================================================
// Health check route
// =====================================================================

app.get('/api/health', (req, res) => {
    res.json({ status: 'Server is running normally.' });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop.');
});