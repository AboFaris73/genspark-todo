// Advanced TODO App - Main Application Logic
class TodoApp {
    constructor() {
        this.currentView = 'list';
        this.currentFilter = {
            search: '',
            category: '',
            priority: '',
            status: ''
        };
        this.sortableInstance = null;
        this.charts = {};
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.setupTheme();
        await this.loadTasks();
        this.updateStatistics();
        this.setupSortable();
    }

    setupEventListeners() {
        // Quick add task
        document.getElementById('quickTaskInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.quickAddTask();
            }
        });
        document.getElementById('quickAddBtn').addEventListener('click', () => this.quickAddTask());

        // Modal controls
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleTaskSubmit(e));
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());

        // View toggle
        document.getElementById('listView').addEventListener('click', () => this.switchView('list'));
        document.getElementById('dashboardView').addEventListener('click', () => this.switchView('dashboard'));

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // Filters
        document.getElementById('searchInput').addEventListener('input', (e) => this.applyFilter('search', e.target.value));
        document.getElementById('categoryFilter').addEventListener('change', (e) => this.applyFilter('category', e.target.value));
        document.getElementById('priorityFilter').addEventListener('change', (e) => this.applyFilter('priority', e.target.value));
        document.getElementById('statusFilter').addEventListener('change', (e) => this.applyFilter('status', e.target.value));

        // Close modal on outside click
        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target.id === 'taskModal') {
                this.closeModal();
            }
        });
    }

    setupTheme() {
        const savedTheme = localStorage.getItem('todo-theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
            document.documentElement.classList.add('dark');
        }
    }

    toggleTheme() {
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('todo-theme', isDark ? 'dark' : 'light');
    }

    switchView(view) {
        this.currentView = view;
        
        // Update UI
        document.getElementById('listView').className = view === 'list' 
            ? 'px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200 bg-indigo-600 text-white'
            : 'px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white';
        
        document.getElementById('dashboardView').className = view === 'dashboard' 
            ? 'px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200 bg-indigo-600 text-white'
            : 'px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white';

        if (view === 'list') {
            document.getElementById('listViewContent').classList.remove('hidden');
            document.getElementById('dashboardViewContent').classList.add('hidden');
        } else {
            document.getElementById('listViewContent').classList.add('hidden');
            document.getElementById('dashboardViewContent').classList.remove('hidden');
            this.updateCharts();
        }
    }

    async quickAddTask() {
        const input = document.getElementById('quickTaskInput');
        const title = input.value.trim();
        
        if (!title) return;

        const task = {
            title,
            description: '',
            category: 'personal',
            priority: 'medium',
            status: 'pending',
            due_date: null,
            completed_at: null,
            order_index: Date.now(),
            tags: []
        };

        await this.saveTask(task);
        input.value = '';
        await this.loadTasks();
        this.updateStatistics();
    }

    openModal(task = null) {
        document.getElementById('taskModal').classList.remove('hidden');
        document.getElementById('taskModal').classList.add('flex');
        
        if (task) {
            document.getElementById('modalTitle').textContent = 'Edit Task';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskPriority').value = task.priority;
            
            if (task.due_date) {
                const dueDate = new Date(task.due_date);
                document.getElementById('taskDueDate').value = dueDate.toISOString().slice(0, 16);
            }
            
            document.getElementById('taskForm').dataset.editId = task.id;
        } else {
            document.getElementById('modalTitle').textContent = 'Add New Task';
            document.getElementById('taskForm').reset();
            delete document.getElementById('taskForm').dataset.editId;
        }
    }

    closeModal() {
        document.getElementById('taskModal').classList.add('hidden');
        document.getElementById('taskModal').classList.remove('flex');
        document.getElementById('taskForm').reset();
        delete document.getElementById('taskForm').dataset.editId;
    }

    async handleTaskSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const task = {
            title: document.getElementById('taskTitle').value.trim(),
            description: document.getElementById('taskDescription').value.trim(),
            category: document.getElementById('taskCategory').value,
            priority: document.getElementById('taskPriority').value,
            status: 'pending',
            due_date: document.getElementById('taskDueDate').value || null,
            completed_at: null,
            order_index: Date.now(),
            tags: []
        };

        const editId = e.target.dataset.editId;
        
        if (editId) {
            await this.updateTask(editId, task);
        } else {
            await this.saveTask(task);
        }

        this.closeModal();
        await this.loadTasks();
        this.updateStatistics();
    }

    async saveTask(task) {
        try {
            const response = await fetch('tables/todos', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(task)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error saving task:', error);
            this.showNotification('Error saving task', 'error');
        }
    }

    async updateTask(id, task) {
        try {
            const response = await fetch(`tables/todos/${id}`, {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(task)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error updating task:', error);
            this.showNotification('Error updating task', 'error');
        }
    }

    async deleteTask(id) {
        try {
            const response = await fetch(`tables/todos/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            await this.loadTasks();
            this.updateStatistics();
            this.showNotification('Task deleted successfully', 'success');
        } catch (error) {
            console.error('Error deleting task:', error);
            this.showNotification('Error deleting task', 'error');
        }
    }

    async toggleTaskStatus(id, currentStatus) {
        const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
        const completedAt = newStatus === 'completed' ? new Date().toISOString() : null;
        
        try {
            const response = await fetch(`tables/todos/${id}`, {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    status: newStatus,
                    completed_at: completedAt
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            await this.loadTasks();
            this.updateStatistics();
        } catch (error) {
            console.error('Error toggling task status:', error);
            this.showNotification('Error updating task status', 'error');
        }
    }

    async loadTasks() {
        try {
            const response = await fetch('tables/todos?sort=order_index&limit=100');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const result = await response.json();
            this.tasks = result.data || [];
            this.renderTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            this.tasks = [];
            this.renderTasks();
        }
    }

    applyFilter(filterType, value) {
        this.currentFilter[filterType] = value;
        this.renderTasks();
    }

    getFilteredTasks() {
        return this.tasks.filter(task => {
            const matchesSearch = !this.currentFilter.search || 
                task.title.toLowerCase().includes(this.currentFilter.search.toLowerCase()) ||
                (task.description && task.description.toLowerCase().includes(this.currentFilter.search.toLowerCase()));
            
            const matchesCategory = !this.currentFilter.category || task.category === this.currentFilter.category;
            const matchesPriority = !this.currentFilter.priority || task.priority === this.currentFilter.priority;
            const matchesStatus = !this.currentFilter.status || this.getTaskStatus(task) === this.currentFilter.status;
            
            return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
        });
    }

    getTaskStatus(task) {
        if (task.status === 'completed') return 'completed';
        if (task.due_date && new Date(task.due_date) < new Date()) return 'overdue';
        return 'pending';
    }

    renderTasks() {
        const container = document.getElementById('tasksContainer');
        const filteredTasks = this.getFilteredTasks();
        
        if (filteredTasks.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-clipboard-list text-4xl text-gray-400 dark:text-gray-500 mb-4"></i>
                    <p class="text-gray-500 dark:text-gray-400">No tasks found</p>
                    <button onclick="todoApp.openModal()" class="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors duration-200">
                        <i class="fas fa-plus mr-2"></i>Add Your First Task
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredTasks.map(task => this.renderTaskItem(task)).join('');
        this.setupSortable();
    }

    renderTaskItem(task) {
        const status = this.getTaskStatus(task);
        const isCompleted = task.status === 'completed';
        const isOverdue = status === 'overdue';
        
        const priorityColors = {
            high: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
            medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
            low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
        };

        const categoryIcons = {
            work: 'fas fa-briefcase',
            personal: 'fas fa-user',
            shopping: 'fas fa-shopping-cart',
            health: 'fas fa-heartbeat',
            learning: 'fas fa-graduation-cap'
        };

        const dueDateDisplay = task.due_date 
            ? `<div class="text-sm ${isOverdue ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}">
                <i class="fas fa-calendar-alt mr-1"></i>
                ${new Date(task.due_date).toLocaleDateString()}
               </div>`
            : '';

        return `
            <div class="task-item bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-3 border border-gray-200 dark:border-gray-600 ${isCompleted ? 'opacity-75' : ''}" data-task-id="${task.id}">
                <div class="flex items-start justify-between">
                    <div class="flex items-start space-x-3 flex-1">
                        <button onclick="todoApp.toggleTaskStatus('${task.id}', '${task.status}')" 
                                class="mt-1 w-5 h-5 rounded border-2 ${isCompleted ? 'bg-green-500 border-green-500' : 'border-gray-300 dark:border-gray-500'} flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200">
                            ${isCompleted ? '<i class="fas fa-check text-white text-xs"></i>' : ''}
                        </button>
                        
                        <div class="flex-1">
                            <div class="flex items-center space-x-2 mb-2">
                                <h3 class="font-medium text-gray-900 dark:text-white ${isCompleted ? 'line-through' : ''}">${task.title}</h3>
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityColors[task.priority]}">
                                    ${task.priority}
                                </span>
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                    <i class="${categoryIcons[task.category]} mr-1"></i>
                                    ${task.category}
                                </span>
                            </div>
                            
                            ${task.description ? `<p class="text-sm text-gray-600 dark:text-gray-300 mb-2 ${isCompleted ? 'line-through' : ''}">${task.description}</p>` : ''}
                            ${dueDateDisplay}
                            
                            ${task.completed_at ? `<div class="text-sm text-green-600 dark:text-green-400 mt-1">
                                <i class="fas fa-check-circle mr-1"></i>
                                Completed on ${new Date(task.completed_at).toLocaleDateString()}
                            </div>` : ''}
                        </div>
                    </div>
                    
                    <div class="flex items-center space-x-2">
                        <button onclick="todoApp.openModal(${JSON.stringify(task).replace(/"/g, '&quot;')})" 
                                class="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-200">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="todoApp.deleteTask('${task.id}')" 
                                class="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors duration-200">
                            <i class="fas fa-trash"></i>
                        </button>
                        <div class="p-2 cursor-move text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                            <i class="fas fa-grip-vertical"></i>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    setupSortable() {
        const container = document.getElementById('tasksContainer');
        if (this.sortableInstance) {
            this.sortableInstance.destroy();
        }
        
        this.sortableInstance = new Sortable(container, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            chosenClass: 'sortable-chosen',
            handle: '.fa-grip-vertical',
            onEnd: (evt) => {
                this.updateTaskOrder();
            }
        });
    }

    async updateTaskOrder() {
        const taskElements = document.querySelectorAll('.task-item');
        const updates = [];
        
        taskElements.forEach((element, index) => {
            const taskId = element.dataset.taskId;
            updates.push(
                fetch(`tables/todos/${taskId}`, {
                    method: 'PATCH',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ order_index: index })
                })
            );
        });
        
        try {
            await Promise.all(updates);
        } catch (error) {
            console.error('Error updating task order:', error);
        }
    }

    updateStatistics() {
        if (!this.tasks) return;
        
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.status === 'completed').length;
        const pending = this.tasks.filter(task => task.status === 'pending').length;
        const overdue = this.tasks.filter(task => this.getTaskStatus(task) === 'overdue').length;
        
        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('pendingTasks').textContent = pending;
        document.getElementById('overdueTasks').textContent = overdue;
    }

    updateCharts() {
        this.updateStatusChart();
        this.updatePriorityChart();
        this.updateCategoryChart();
        this.updateTrendChart();
    }

    updateStatusChart() {
        const ctx = document.getElementById('statusChart').getContext('2d');
        
        if (this.charts.status) {
            this.charts.status.destroy();
        }
        
        const statusCounts = {
            pending: this.tasks.filter(task => this.getTaskStatus(task) === 'pending').length,
            completed: this.tasks.filter(task => task.status === 'completed').length,
            overdue: this.tasks.filter(task => this.getTaskStatus(task) === 'overdue').length
        };
        
        this.charts.status = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Pending', 'Completed', 'Overdue'],
                datasets: [{
                    data: [statusCounts.pending, statusCounts.completed, statusCounts.overdue],
                    backgroundColor: ['#fbbf24', '#10b981', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    updatePriorityChart() {
        const ctx = document.getElementById('priorityChart').getContext('2d');
        
        if (this.charts.priority) {
            this.charts.priority.destroy();
        }
        
        const priorityCounts = {
            high: this.tasks.filter(task => task.priority === 'high').length,
            medium: this.tasks.filter(task => task.priority === 'medium').length,
            low: this.tasks.filter(task => task.priority === 'low').length
        };
        
        this.charts.priority = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['High', 'Medium', 'Low'],
                datasets: [{
                    label: 'Tasks by Priority',
                    data: [priorityCounts.high, priorityCounts.medium, priorityCounts.low],
                    backgroundColor: ['#ef4444', '#fbbf24', '#10b981'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    updateCategoryChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        
        if (this.charts.category) {
            this.charts.category.destroy();
        }
        
        const categoryCounts = {
            work: this.tasks.filter(task => task.category === 'work').length,
            personal: this.tasks.filter(task => task.category === 'personal').length,
            shopping: this.tasks.filter(task => task.category === 'shopping').length,
            health: this.tasks.filter(task => task.category === 'health').length,
            learning: this.tasks.filter(task => task.category === 'learning').length
        };
        
        this.charts.category = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Work', 'Personal', 'Shopping', 'Health', 'Learning'],
                datasets: [{
                    data: Object.values(categoryCounts),
                    backgroundColor: ['#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    updateTrendChart() {
        const ctx = document.getElementById('trendChart').getContext('2d');
        
        if (this.charts.trend) {
            this.charts.trend.destroy();
        }
        
        // Generate completion trend data for the last 7 days
        const today = new Date();
        const labels = [];
        const completedData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            
            const dayStart = new Date(date);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(date);
            dayEnd.setHours(23, 59, 59, 999);
            
            const completedTasks = this.tasks.filter(task => {
                if (!task.completed_at) return false;
                const completedDate = new Date(task.completed_at);
                return completedDate >= dayStart && completedDate <= dayEnd;
            }).length;
            
            completedData.push(completedTasks);
        }
        
        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Completed Tasks',
                    data: completedData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }

    showNotification(message, type = 'info') {
        // Create a simple notification system
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg text-white font-medium transition-all duration-300 transform translate-x-full`;
        
        switch (type) {
            case 'success':
                notification.classList.add('bg-green-500');
                break;
            case 'error':
                notification.classList.add('bg-red-500');
                break;
            default:
                notification.classList.add('bg-blue-500');
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.remove('translate-x-full');
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Initialize the app
let todoApp;
document.addEventListener('DOMContentLoaded', () => {
    todoApp = new TodoApp();
});