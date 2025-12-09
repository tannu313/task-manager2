// --- Global Data Structures and Constants ---
const USERS_STORAGE_KEY = 'task_manager_users';
const CURRENT_USER_STORAGE_KEY = 'task_manager_currentUser';
const TASKS_STORAGE_KEY_PREFIX = 'task_manager_tasks_';

let currentUser = null; // Holds the currently logged-in user object
let tasks = []; // Holds the tasks for the current user

// --- DOM Elements ---
const authScreen = document.getElementById('auth-screen');
const mainScreen = document.getElementById('main-screen');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authMessage = document.getElementById('auth-message');
const welcomeMessage = document.getElementById('welcome-message');
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const pendingTaskList = document.getElementById('pending-tasks-list');
const completedTaskList = document.getElementById('completed-tasks-list');
const pendingCount = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');
const themeToggleBtn = document.getElementById('theme-toggle-btn');


// --- Storage Functions ---

/**
 * Loads all users from localStorage.
 * @returns {Array} List of all registered user objects.
 */
function getUsers() {
    const usersJson = localStorage.getItem(USERS_STORAGE_KEY);
    return usersJson ? JSON.parse(usersJson) : [];
}

/**
 * Saves the current list of users to localStorage.
 * @param {Array} users - The array of user objects to save.
 */
function saveUsers(users) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

/**
 * Loads tasks for the current user from localStorage.
 */
function loadTasks() {
    if (!currentUser) return;
    const key = TASKS_STORAGE_KEY_PREFIX + currentUser.email;
    const tasksJson = localStorage.getItem(key);
    tasks = tasksJson ? JSON.parse(tasksJson) : [];
}

/**
 * Saves the current list of tasks to localStorage for the current user.
 */
function saveTasks() {
    if (!currentUser) return;
    const key = TASKS_STORAGE_KEY_PREFIX + currentUser.email;
    localStorage.setItem(key, JSON.stringify(tasks));
}

// --- Authentication Logic ---

/**
 * Toggles between Login and Registration forms.
 */
function toggleAuthMode() {
    authMessage.textContent = '';
    const isLogin = loginForm.style.display !== 'none';
    loginForm.style.display = isLogin ? 'none' : 'block';
    registerForm.style.display = isLogin ? 'block' : 'none';
}

/**
 * Handles user registration.
 */
document.getElementById('register-form-fields').addEventListener('submit', (e) => {
    e.preventDefault();
    authMessage.textContent = '';

    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    let users = getUsers();

    if (users.find(u => u.email === email)) {
        authMessage.textContent = 'Registration failed: Email already registered.';
        return;
    }

    const newUser = { name, email, password }; // Note: Password stored as plain text per requirement, use hashing in production!
    users.push(newUser);
    saveUsers(users);
    
    // Auto-login after registration
    loginUser(newUser);

    // Clean up
    document.getElementById('register-form-fields').reset();
    authMessage.textContent = 'Registration successful! Logged in.';
});

/**
 * Handles user login.
 */
document.getElementById('login-form-fields').addEventListener('submit', (e) => {
    e.preventDefault();
    authMessage.textContent = '';

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        loginUser(user);
        document.getElementById('login-form-fields').reset();
    } else {
        authMessage.textContent = 'Login failed: Invalid email or password.';
    }
});

/**
 * Sets the current user and transitions to the main task screen.
 * @param {Object} user - The logged-in user object.
 */
function loginUser(user) {
    currentUser = user;
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
    
    welcomeMessage.textContent = `Welcome, ${currentUser.name}!`;
    loadTasks();
    renderTasks();

    authScreen.style.display = 'none';
    mainScreen.style.display = 'flex';
}

/**
 * Clears the current user and returns to the authentication screen.
 */
document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    currentUser = null;
    tasks = [];
    mainScreen.style.display = 'none';
    authScreen.style.display = 'flex';
    authMessage.textContent = 'Logged out successfully.';
    
    // Ensure auth screen is back on login mode
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
});

// --- Task Manager Logic (CRUD) ---

/**
 * Renders the task list into the appropriate sections.
 */
function renderTasks() {
    pendingTaskList.innerHTML = '';
    completedTaskList.innerHTML = '';
    
    const pendingTasks = tasks.filter(t => !t.completed).sort((a, b) => a.id - b.id);
    const completedTasks = tasks.filter(t => t.completed).sort((a, b) => a.id - b.id);
    
    pendingCount.textContent = pendingTasks.length;
    completedCount.textContent = completedTasks.length;
    
    // Task Numbering Requirement: The #number indicates the task order *among all tasks*.
    // However, the common interpretation is numbering within the visible list.
    // I'll stick to a globally unique ID for robustness but show a sequential # for the list.
    let pendingNum = 1;
    pendingTasks.forEach(task => {
        pendingTaskList.appendChild(createTaskCard(task, pendingNum++, false));
    });
    
    let completedNum = 1;
    completedTasks.forEach(task => {
        completedTaskList.appendChild(createTaskCard(task, completedNum++, true));
    });
}

/**
 * Creates the HTML element for a single task card.
 * @param {Object} task - The task object.
 * @param {number} number - The sequential number to display (e.g., #1).
 * @param {boolean} isCompleted - Whether the task is completed.
 * @returns {HTMLElement} The task card element.
 */
function createTaskCard(task, number, isCompleted) {
    const card = document.createElement('div');
    card.className = `task-card ${isCompleted ? 'completed-task' : 'pending-task'}`;
    card.dataset.id = task.id;

    let actionsHtml = `
        <button class="edit-btn" onclick="editTask(${task.id})">📝 Edit</button>
    `;

    if (!isCompleted) {
        // Mark as Completed button is ONLY shown in Pending Tasks
        actionsHtml += `
            <button class="complete-btn" onclick="toggleTaskCompletion(${task.id})">✅ Mark as Completed</button>
        `;
    }

    actionsHtml += `
        <button class="delete-btn" onclick="deleteTask(${task.id})">❌ Delete</button>
    `;

    card.innerHTML = `
        <h4>
            <span class="task-id">#${number}</span>
            <span>${task.title}</span>
        </h4>
        <p>${task.description}</p>
        <div class="task-actions">
            ${actionsHtml}
        </div>
    `;

    return card;
}

/**
 * Opens the task modal for adding a new task.
 */
document.getElementById('add-task-btn').addEventListener('click', () => {
    document.getElementById('modal-title').textContent = 'Add New Task';
    taskForm.reset();
    document.getElementById('task-id').value = '';
    taskModal.classList.add('active');
});

/**
 * Opens the task modal for editing an existing task.
 * @param {number} taskId - The ID of the task to edit.
 */
function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    document.getElementById('modal-title').textContent = 'Edit Task';
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-description').value = task.description;
    
    taskModal.classList.add('active');
}

/**
 * Closes the task modal.
 */
function closeModal() {
    taskModal.classList.remove('active');
}

/**
 * Handles the submission of the Add/Edit Task form.
 */
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = document.getElementById('task-id').value ? parseInt(document.getElementById('task-id').value) : null;
    const title = document.getElementById('task-title').value;
    const description = document.getElementById('task-description').value;

    if (id) {
        // Update existing task
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex > -1) {
            tasks[taskIndex].title = title;
            tasks[taskIndex].description = description;
        }
    } else {
        // Create new task
        const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1;
        const newTask = {
            id: newId,
            title,
            description,
            completed: false // New tasks are always pending
        };
        tasks.push(newTask);
    }
    
    saveTasks();
    renderTasks();
    closeModal();
});

/**
 * Toggles a task's completion status and moves it between lists.
 * @param {number} taskId - The ID of the task to toggle.
 */
function toggleTaskCompletion(taskId) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed; // Toggles the state
        saveTasks();
        renderTasks(); // Re-render both lists to move the task
    }
}

/**
 * Deletes a task from the list.
 * @param {number} taskId - The ID of the task to delete.
 */
function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderTasks();
    }
}

// --- Bonus Features ---

/**
 * Toggles between Dark and Light themes.
 */
themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('task_manager_theme', isDark ? 'dark' : 'light');

    // Update icon
    themeToggleBtn.querySelector('.material-icons').textContent = isDark ? 'dark_mode' : 'light_mode';
});

/**
 * Applies the saved theme preference on load.
 */
function applyTheme() {
    const savedTheme = localStorage.getItem('task_manager_theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        themeToggleBtn.querySelector('.material-icons').textContent = 'dark_mode';
    } else {
        themeToggleBtn.querySelector('.material-icons').textContent = 'light_mode';
    }
}

// --- Initialization ---

/**
 * Runs on page load to check login status and apply theme.
 */
function init() {
    applyTheme();

    const storedUserJson = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    if (storedUserJson) {
        const storedUser = JSON.parse(storedUserJson);
        // Quick validation (for security, you might want to re-authenticate)
        if (getUsers().find(u => u.email === storedUser.email)) {
             loginUser(storedUser); // Directly show task manager
        } else {
            // User was in current user but not in main user list (data mismatch), force logout
            localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
            authScreen.style.display = 'flex';
        }
    } else {
        // Show login/registration
        authScreen.style.display = 'flex';
    }
}

init();
