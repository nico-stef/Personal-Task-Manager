// =====================================================================
// Personal Task Manager — Frontend Logic
// =====================================================================

console.log("Frontend script loaded and ready.");

// =====================================================================
// DOM Element References
// =====================================================================

// Auth view elements
const authView = document.getElementById('auth-view');
const taskView = document.getElementById('task-view');
const userInfo = document.getElementById('user-info');
const usernameDisplay = document.getElementById('username-display');
const logoutBtn = document.getElementById('logout-btn');

// Auth forms
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginTab = document.getElementById('login-tab');
const registerTab = document.getElementById('register-tab');
const authMessage = document.getElementById('auth-message');

// Login form inputs
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');

// Register form inputs
const registerUsername = document.getElementById('register-username');
const registerPassword = document.getElementById('register-password');
const registerPasswordConfirm = document.getElementById('register-password-confirm');

// Task form elements
const taskForm = document.getElementById('task-form');
const taskTitle = document.getElementById('task-title');
const taskDescription = document.getElementById('task-description');
const taskMessage = document.getElementById('task-message');

// Task list elements
const taskList = document.getElementById('task-list');
const noTasksMsg = document.getElementById('no-tasks-msg');
const taskStats = document.getElementById('task-stats');
const totalCount = document.getElementById('total-count');
const completedCount = document.getElementById('completed-count');
const activeCount = document.getElementById('active-count');

// =====================================================================
// Utility Functions
// =====================================================================

/**
 * Show a message in the specified alert element.
 * @param {HTMLElement} element - The alert element to display the message in
 * @param {string} message - The message text
 * @param {string} type - Bootstrap alert type ('success', 'danger', 'warning', 'info')
 */
function showMessage(element, message, type) {
    element.className = `alert alert-${type}`;
    element.textContent = message;
    element.classList.remove('d-none');

    // Auto-hide success messages after 4 seconds
    if (type === 'success') {
        setTimeout(() => {
            element.classList.add('d-none');
        }, 4000);
    }
}

/**
 * Hide a message alert element.
 */
function hideMessage(element) {
    element.classList.add('d-none');
}

/**
 * Format a date string for display.
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// =====================================================================
// Auth Tab Switching
// =====================================================================

loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    loginForm.classList.remove('d-none');
    registerForm.classList.add('d-none');
    hideMessage(authMessage);
});

registerTab.addEventListener('click', () => {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    registerForm.classList.remove('d-none');
    loginForm.classList.add('d-none');
    hideMessage(authMessage);
});

// =====================================================================
// View Toggle Functions
// =====================================================================

/**
 * Show the task dashboard and hide the auth forms.
 */
function showTaskView(username) {
    authView.classList.add('d-none');
    taskView.classList.remove('d-none');
    userInfo.classList.remove('d-none');
    usernameDisplay.textContent = `Welcome, ${username}`;
    loadTasks();
}

/**
 * Show the auth forms and hide the task dashboard.
 */
function showAuthView() {
    authView.classList.remove('d-none');
    taskView.classList.add('d-none');
    userInfo.classList.add('d-none');
    usernameDisplay.textContent = '';

    // Clear forms
    loginForm.reset();
    registerForm.reset();
    taskForm.reset();
    hideMessage(authMessage);
    hideMessage(taskMessage);
}

// =====================================================================
// Authentication Functions
// =====================================================================

/**
 * Check if user is currently authenticated (on page load).
 */
async function checkAuth() {
    try {
        const response = await fetch('/api/me');
        if (response.ok) {
            const data = await response.json();
            showTaskView(data.username);
        } else {
            showAuthView();
        }
    } catch (err) {
        console.error('Auth check failed:', err);
        showAuthView();
    }
}

/**
 * Handle login form submission.
 */
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage(authMessage);

    const username = loginUsername.value.trim();
    const password = loginPassword.value;

    // Client-side validation
    if (!username) {
        showMessage(authMessage, 'Please enter your username.', 'danger');
        loginUsername.focus();
        return;
    }
    if (!password) {
        showMessage(authMessage, 'Please enter your password.', 'danger');
        loginPassword.focus();
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            showTaskView(data.username);
        } else {
            showMessage(authMessage, data.error || 'Login failed. Please try again.', 'danger');
        }
    } catch (err) {
        console.error('Login error:', err);
        showMessage(authMessage, 'Network error. Please check your connection.', 'danger');
    }
});

/**
 * Handle register form submission.
 */
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage(authMessage);

    const username = registerUsername.value.trim();
    const password = registerPassword.value;
    const confirmPassword = registerPasswordConfirm.value;

    // Client-side validation
    if (!username) {
        showMessage(authMessage, 'Please choose a username.', 'danger');
        registerUsername.focus();
        return;
    }
    if (!password) {
        showMessage(authMessage, 'Please choose a password.', 'danger');
        registerPassword.focus();
        return;
    }
    if (password.length < 8) {
        showMessage(authMessage, 'Password must be at least 8 characters long.', 'danger');
        registerPassword.focus();
        return;
    }
    if (password !== confirmPassword) {
        showMessage(authMessage, 'Passwords do not match.', 'danger');
        registerPasswordConfirm.focus();
        return;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(authMessage, data.message || 'Account created! You can now log in.', 'success');
            // Switch to login tab
            registerForm.reset();
            loginTab.click();
            // Prefill the username in login form
            loginUsername.value = username;
            loginPassword.focus();
        } else {
            showMessage(authMessage, data.error || 'Registration failed. Please try again.', 'danger');
        }
    } catch (err) {
        console.error('Registration error:', err);
        showMessage(authMessage, 'Network error. Please check your connection.', 'danger');
    }
});

/**
 * Handle logout button click.
 */
logoutBtn.addEventListener('click', async () => {
    try {
        await fetch('/api/logout', { method: 'POST' });
    } catch (err) {
        console.error('Logout error:', err);
    }
    showAuthView();
});

// =====================================================================
// Task CRUD Functions
// =====================================================================

/**
 * Load all tasks for the current user and render them.
 */
async function loadTasks() {
    try {
        const response = await fetch('/api/tasks');

        if (response.status === 401) {
            showAuthView();
            return;
        }

        if (!response.ok) {
            showMessage(taskMessage, 'Failed to load tasks.', 'danger');
            return;
        }

        const tasks = await response.json();
        renderTasks(tasks);
    } catch (err) {
        console.error('Error loading tasks:', err);
        showMessage(taskMessage, 'Network error. Could not load tasks.', 'danger');
    }
}

/**
 * Handle add task form submission.
 */
taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage(taskMessage);

    const title = taskTitle.value.trim();
    const description = taskDescription.value.trim();

    // Client-side validation
    if (!title) {
        showMessage(taskMessage, 'Please enter a task title.', 'danger');
        taskTitle.focus();
        return;
    }
    if (!description) {
        showMessage(taskMessage, 'Please enter a task description.', 'danger');
        taskDescription.focus();
        return;
    }

    try {
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description })
        });

        if (response.status === 401) {
            showAuthView();
            return;
        }

        const data = await response.json();

        if (response.ok) {
            taskForm.reset();
            showMessage(taskMessage, 'Task added successfully!', 'success');
            loadTasks();
        } else {
            showMessage(taskMessage, data.error || 'Failed to create task.', 'danger');
        }
    } catch (err) {
        console.error('Error adding task:', err);
        showMessage(taskMessage, 'Network error. Could not add task.', 'danger');
    }
});

/**
 * Toggle the completed status of a task.
 */
async function toggleComplete(taskId, currentStatus) {
    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: !currentStatus })
        });

        if (response.status === 401) {
            showAuthView();
            return;
        }

        if (response.ok) {
            loadTasks();
        } else {
            const data = await response.json();
            showMessage(taskMessage, data.error || 'Failed to update task.', 'danger');
        }
    } catch (err) {
        console.error('Error toggling task:', err);
        showMessage(taskMessage, 'Network error. Could not update task.', 'danger');
    }
}

/**
 * Delete a task by ID.
 */
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'DELETE'
        });

        if (response.status === 401) {
            showAuthView();
            return;
        }

        if (response.ok) {
            showMessage(taskMessage, 'Task deleted.', 'success');
            loadTasks();
        } else {
            const data = await response.json();
            showMessage(taskMessage, data.error || 'Failed to delete task.', 'danger');
        }
    } catch (err) {
        console.error('Error deleting task:', err);
        showMessage(taskMessage, 'Network error. Could not delete task.', 'danger');
    }
}

/**
 * Enter edit mode for a task.
 */
function startEdit(taskId, currentTitle, currentDescription) {
    const taskElement = document.getElementById(`task-${taskId}`);
    if (!taskElement) return;

    const contentDiv = taskElement.querySelector('.task-content');
    const actionsDiv = taskElement.querySelector('.task-actions');

    // Replace content with editable inputs
    contentDiv.innerHTML = `
        <input type="text" class="edit-input" id="edit-title-${taskId}" value="${escapeHtml(currentTitle)}">
        <textarea class="edit-textarea" id="edit-desc-${taskId}">${escapeHtml(currentDescription)}</textarea>
    `;

    // Replace action buttons with save/cancel
    actionsDiv.innerHTML = `
        <button class="btn btn-success btn-sm" onclick="saveEdit('${taskId}')">Save</button>
        <button class="btn btn-secondary btn-sm" onclick="cancelEdit()">Cancel</button>
    `;

    // Focus on title input
    document.getElementById(`edit-title-${taskId}`).focus();
}

/**
 * Save an edited task.
 */
async function saveEdit(taskId) {
    const titleInput = document.getElementById(`edit-title-${taskId}`);
    const descInput = document.getElementById(`edit-desc-${taskId}`);

    if (!titleInput || !descInput) return;

    const title = titleInput.value.trim();
    const description = descInput.value.trim();

    // Validation
    if (!title) {
        showMessage(taskMessage, 'Task title cannot be empty.', 'danger');
        titleInput.focus();
        return;
    }
    if (!description) {
        showMessage(taskMessage, 'Task description cannot be empty.', 'danger');
        descInput.focus();
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description })
        });

        if (response.status === 401) {
            showAuthView();
            return;
        }

        if (response.ok) {
            showMessage(taskMessage, 'Task updated successfully!', 'success');
            loadTasks();
        } else {
            const data = await response.json();
            showMessage(taskMessage, data.error || 'Failed to update task.', 'danger');
        }
    } catch (err) {
        console.error('Error saving task:', err);
        showMessage(taskMessage, 'Network error. Could not update task.', 'danger');
    }
}

/**
 * Cancel editing and reload tasks.
 */
function cancelEdit() {
    loadTasks();
}

/**
 * Escape HTML special characters to prevent XSS.
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// =====================================================================
// Task Rendering
// =====================================================================

/**
 * Render the list of tasks in the DOM.
 */
function renderTasks(tasks) {
    taskList.innerHTML = '';

    if (tasks.length === 0) {
        taskList.innerHTML = '<p class="text-muted text-center py-4">No tasks yet. Add your first task above!</p>';
        taskStats.classList.add('d-none');
        return;
    }

    // Update stats
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;

    totalCount.textContent = `${total} total`;
    completedCount.textContent = `${completed} completed`;
    activeCount.textContent = `${active} active`;
    taskStats.classList.remove('d-none');

    // Sort: active tasks first, then completed; within each group by most recent
    tasks.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(b.createdAt) - new Date(a.createdAt);
    });

    tasks.forEach(task => {
        const taskItem = document.createElement('div');
        taskItem.className = `task-item${task.completed ? ' completed' : ''}`;
        taskItem.id = `task-${task.id}`;

        taskItem.innerHTML = `
            <div class="d-flex justify-content-between align-items-start">
                <div class="task-content flex-grow-1 me-3">
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <input type="checkbox" class="form-check-input mt-0" 
                               ${task.completed ? 'checked' : ''} 
                               onchange="toggleComplete('${task.id}', ${task.completed})"
                               title="${task.completed ? 'Mark as active' : 'Mark as completed'}">
                        <span class="task-title">${escapeHtml(task.title)}</span>
                    </div>
                    <p class="task-description mb-1 ms-4">${escapeHtml(task.description)}</p>
                    <small class="task-date ms-4">${formatDate(task.createdAt)}</small>
                </div>
                <div class="task-actions">
                    <button class="btn btn-outline-primary btn-sm" onclick="startEdit('${task.id}', '${escapeHtml(task.title).replace(/'/g, "\\'")}', '${escapeHtml(task.description).replace(/'/g, "\\'").replace(/\n/g, "\\n")}')" title="Edit task">
                        Edit
                    </button>
                    <button class="btn btn-outline-danger btn-sm" onclick="deleteTask('${task.id}')" title="Delete task">
                        Delete
                    </button>
                </div>
            </div>
        `;

        taskList.appendChild(taskItem);
    });
}

// =====================================================================
// Initialize App
// =====================================================================

// Check authentication state on page load
checkAuth();