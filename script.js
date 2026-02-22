class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.currentEditId = null;
        this.isDarkMode = localStorage.getItem('darkMode') === 'true';
        
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.applyTheme();
        this.renderTasks();
        this.updateStats();
        this.setupDragAndDrop();
    }

    cacheElements() {
        // DOM elements cache
        this.elements = {
            taskInput: document.getElementById('taskInput'),
            taskDescription: document.getElementById('taskDescription'),
            dueDate: document.getElementById('dueDate'),
            searchTask: document.getElementById('searchTask'),
            sortTasks: document.getElementById('sortTasks'),
            taskList: document.getElementById('taskList'),
            emptyState: document.getElementById('emptyState'),
            taskInputCard: document.getElementById('taskInputCard'),
            
            // Buttons
            addTaskBtn: document.getElementById('addTaskBtn'),
            closeInput: document.getElementById('closeInput'),
            saveTask: document.getElementById('saveTask'),
            cancelTask: document.getElementById('cancelTask'),
            clearSearch: document.getElementById('clearSearch'),
            themeToggle: document.getElementById('themeToggle'),
            addFirstTask: document.getElementById('addFirstTask'),
            markAllComplete: document.getElementById('markAllComplete'),
            clearCompleted: document.getElementById('clearCompleted'),
            
            // Modal elements
            editModal: document.getElementById('editModal'),
            editTaskTitle: document.getElementById('editTaskTitle'),
            editTaskDescription: document.getElementById('editTaskDescription'),
            editDueDate: document.getElementById('editDueDate'),
            closeEditModal: document.getElementById('closeEditModal'),
            cancelEdit: document.getElementById('cancelEdit'),
            saveEdit: document.getElementById('saveEdit'),
            
            // Toast
            toast: document.getElementById('toast'),
            toastMessage: document.querySelector('.toast-message'),
            toastIcon: document.querySelector('.toast-icon')
        };
    }

    bindEvents() {
        // Task input events
        this.elements.addTaskBtn.addEventListener('click', () => this.toggleTaskInput(true));
        this.elements.closeInput.addEventListener('click', () => this.toggleTaskInput(false));
        this.elements.cancelTask.addEventListener('click', () => this.toggleTaskInput(false));
        this.elements.saveTask.addEventListener('click', () => this.addTask());
        this.elements.addFirstTask.addEventListener('click', () => this.toggleTaskInput(true));
        
        // Task input enter key
        this.elements.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.addTask();
            }
        });

        // Filter menu events
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const filter = e.currentTarget.dataset.filter;
                this.setFilter(filter);
            });
        });

        // Search and sort events
        this.elements.searchTask.addEventListener('input', (e) => this.renderTasks(e.target.value));
        this.elements.clearSearch.addEventListener('click', () => {
            this.elements.searchTask.value = '';
            this.renderTasks();
        });
        this.elements.sortTasks.addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.renderTasks();
        });

        // Theme toggle
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());

        // Priority buttons
        document.querySelectorAll('.priority-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const container = e.currentTarget.closest('.priority-options');
                container.querySelectorAll('.priority-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // Quick actions
        this.elements.markAllComplete.addEventListener('click', () => this.markAllComplete());
        this.elements.clearCompleted.addEventListener('click', () => this.clearCompleted());

        // Modal events
        this.elements.closeEditModal.addEventListener('click', () => this.closeEditModal());
        this.elements.cancelEdit.addEventListener('click', () => this.closeEditModal());
        this.elements.saveEdit.addEventListener('click', () => this.updateTask());

        // Close modal on outside click
        this.elements.editModal.addEventListener('click', (e) => {
            if (e.target === this.elements.editModal) {
                this.closeEditModal();
            }
        });
    }

    loadTasks() {
        const tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        return tasks.map(task => ({
            ...task,
            dueDate: task.dueDate || null,
            description: task.description || ''
        }));
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    toggleTaskInput(show) {
        const card = this.elements.taskInputCard;
        if (show) {
            card.style.display = 'block';
            setTimeout(() => card.classList.add('show'), 10);
            this.elements.taskInput.focus();
            // Reset form
            this.elements.taskInput.value = '';
            this.elements.taskDescription.value = '';
            this.elements.dueDate.value = '';
            document.querySelectorAll('.priority-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelector('.priority-btn.medium').classList.add('active');
            this.elements.saveTask.innerHTML = '<i class="fas fa-save"></i> Add Task';
            this.elements.saveTask.onclick = () => this.addTask();
        } else {
            card.classList.remove('show');
            setTimeout(() => {
                card.style.display = 'none';
            }, 300);
        }
    }

    getSelectedPriority() {
        const activeBtn = document.querySelector('.priority-btn.active');
        return activeBtn ? activeBtn.dataset.priority : 'medium';
    }

    addTask() {
        const title = this.elements.taskInput.value.trim();
        const description = this.elements.taskDescription.value.trim();
        const dueDate = this.elements.dueDate.value;
        const priority = this.getSelectedPriority();

        if (!title) {
            this.showToast('Task title cannot be empty!', 'error');
            this.elements.taskInput.focus();
            return;
        }

        const task = {
            id: Date.now() + Math.random(),
            title,
            description,
            priority,
            dueDate: dueDate || null,
            completed: false,
            createdAt: new Date().toISOString(),
            order: this.tasks.length
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.toggleTaskInput(false);
        
        this.showToast('Task added successfully!', 'success');
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(task => task.id !== id);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showToast('Task deleted!', 'info');
        }
    }

    toggleTaskStatus(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            
            const status = task.completed ? 'completed' : 'pending';
            this.showToast(`Task marked as ${status}!`, 'success');
        }
    }

    openEditModal(task) {
        this.currentEditId = task.id;
        this.elements.editTaskTitle.value = task.title;
        this.elements.editTaskDescription.value = task.description || '';
        this.elements.editDueDate.value = task.dueDate ? task.dueDate.split('T')[0] : '';
        
        // Set priority
        const priorityOptions = this.elements.editModal.querySelector('.priority-options');
        priorityOptions.querySelectorAll('.priority-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.priority === task.priority) {
                btn.classList.add('active');
            }
        });
        
        this.elements.editModal.classList.add('show');
        this.elements.editTaskTitle.focus();
    }

    closeEditModal() {
        this.elements.editModal.classList.remove('show');
        this.currentEditId = null;
    }

    updateTask() {
        const title = this.elements.editTaskTitle.value.trim();
        const description = this.elements.editTaskDescription.value.trim();
        const dueDate = this.elements.editDueDate.value;
        const priority = this.elements.editModal.querySelector('.priority-btn.active').dataset.priority;

        if (!title) {
            this.showToast('Task title cannot be empty!', 'error');
            return;
        }

        const task = this.tasks.find(t => t.id === this.currentEditId);
        if (task) {
            task.title = title;
            task.description = description;
            task.dueDate = dueDate || null;
            task.priority = priority;
            
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.closeEditModal();
            
            this.showToast('Task updated successfully!', 'success');
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.filter === filter) {
                item.classList.add('active');
            }
        });
        this.renderTasks();
    }

    filterTasks(search = '') {
        let filtered = [...this.tasks];
        
        // Apply search filter
        if (search) {
            const searchLower = search.toLowerCase();
            filtered = filtered.filter(task => 
                task.title.toLowerCase().includes(searchLower) ||
                (task.description && task.description.toLowerCase().includes(searchLower))
            );
        }
        
        // Apply status filter
        switch (this.currentFilter) {
            case 'pending':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            case 'priority':
                filtered = filtered.filter(task => task.priority === 'high' && !task.completed);
                break;
        }
        
        return filtered;
    }

    sortTasks(tasks) {
        const sorted = [...tasks];
        
        sorted.sort((a, b) => {
            switch (this.currentSort) {
                case 'oldest':
                    return new Date(a.createdAt) - new Date(b.createdAt);
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
                case 'dueDate':
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'alphabetical':
                    return a.title.localeCompare(b.title);
                default: // newest
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });
        
        return sorted;
    }

    renderTasks(search = '') {
        const filteredTasks = this.filterTasks(search);
        const sortedTasks = this.sortTasks(filteredTasks);
        
        if (sortedTasks.length === 0) {
            this.elements.emptyState.classList.remove('hidden');
            this.elements.taskList.innerHTML = '';
            
            const message = search ? 
                'No tasks found matching your search. Try different keywords.' :
                'No tasks yet. Add your first task to get started!';
            
            this.elements.emptyState.querySelector('p').textContent = message;
            return;
        }
        
        this.elements.emptyState.classList.add('hidden');
        this.elements.taskList.innerHTML = '';
        
        sortedTasks.forEach((task, index) => {
            const taskElement = this.createTaskElement(task);
            taskElement.style.animationDelay = `${index * 0.05}s`;
            this.elements.taskList.appendChild(taskElement);
        });
    }

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = `task-item ${task.completed ? 'completed' : ''}`;
        div.dataset.priority = task.priority;
        div.dataset.id = task.id;
        div.draggable = true;
        
        // Check if task is overdue
        if (task.dueDate && !task.completed) {
            const dueDate = new Date(task.dueDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            dueDate.setHours(0, 0, 0, 0);
            
            if (dueDate < today) {
                div.classList.add('overdue');
            }
        }
        
        div.innerHTML = `
            <div class="task-checkbox">
                <div class="checkbox ${task.completed ? 'checked' : ''}">
                    <i class="fas fa-check"></i>
                </div>
            </div>
            <div class="task-content">
                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
                <div class="task-meta">
                    <span class="task-date">
                        <i class="far fa-calendar"></i>
                        <span class="task-due">${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}</span>
                    </span>
                    <span class="task-priority">
                        <i class="fas fa-flag"></i>
                        <span class="priority-text">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                    </span>
                    <span class="task-status">
                        <i class="fas ${task.completed ? 'fa-check-circle' : 'fa-clock'}"></i>
                        <span>${task.completed ? 'Completed' : 'Pending'}</span>
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        // Add event listeners
        const checkbox = div.querySelector('.checkbox');
        checkbox.addEventListener('click', () => this.toggleTaskStatus(task.id));
        
        const editBtn = div.querySelector('.edit-btn');
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openEditModal(task);
        });
        
        const deleteBtn = div.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteTask(task.id);
        });
        
        return div;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const priority = this.tasks.filter(t => t.priority === 'high' && !t.completed).length;
        
        // Calculate today's tasks
        const today = new Date().toDateString();
        const todayTasks = this.tasks.filter(task => {
            if (!task.dueDate) return false;
            return new Date(task.dueDate).toDateString() === today;
        }).length;
        
        // Calculate overdue tasks
        const overdueTasks = this.tasks.filter(task => {
            if (!task.dueDate || task.completed) return false;
            const dueDate = new Date(task.dueDate);
            const today = new Date();
            dueDate.setHours(0, 0, 0, 0);
            today.setHours(0, 0, 0, 0);
            return dueDate < today;
        }).length;
        
        // Update counts
        document.getElementById('totalTasks').textContent = total;
        document.getElementById('allCount').textContent = total;
        document.getElementById('pendingCount').textContent = pending;
        document.getElementById('completedCount').textContent = completed;
        document.getElementById('priorityCount').textContent = priority;
        document.getElementById('todayTasks').textContent = todayTasks;
        document.getElementById('overdueTasks').textContent = overdueTasks;
        
        // Update completion rate
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
        const progressFill = document.getElementById('completionRate');
        const completionText = document.getElementById('completionText');
        
        progressFill.style.width = `${completionRate}%`;
        completionText.textContent = `${completionRate}%`;
    }

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        localStorage.setItem('darkMode', this.isDarkMode);
        this.applyTheme();
        
        const icon = this.elements.themeToggle.querySelector('i');
        icon.classList.toggle('fa-moon');
        icon.classList.toggle('fa-sun');
        
        this.showToast(`Switched to ${this.isDarkMode ? 'dark' : 'light'} mode`, 'info');
    }

    applyTheme() {
        if (this.isDarkMode) {
            document.body.classList.add('dark-mode');
            this.elements.themeToggle.querySelector('i').classList.remove('fa-moon');
            this.elements.themeToggle.querySelector('i').classList.add('fa-sun');
        } else {
            document.body.classList.remove('dark-mode');
            this.elements.themeToggle.querySelector('i').classList.remove('fa-sun');
            this.elements.themeToggle.querySelector('i').classList.add('fa-moon');
        }
    }

    showToast(message, type = 'info') {
        const toast = this.elements.toast;
        const toastMessage = this.elements.toastMessage;
        const toastIcon = this.elements.toastIcon;
        
        toastMessage.textContent = message;
        toast.className = 'toast';
        toast.classList.add(type);
        toast.classList.add('show');
        
        // Set icon based on type
        switch (type) {
            case 'success':
                toastIcon.className = 'toast-icon fas fa-check-circle';
                break;
            case 'error':
                toastIcon.className = 'toast-icon fas fa-exclamation-circle';
                break;
            case 'info':
                toastIcon.className = 'toast-icon fas fa-info-circle';
                break;
        }
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    markAllComplete() {
        if (this.tasks.length === 0) {
            this.showToast('No tasks to mark as complete!', 'info');
            return;
        }
        
        if (confirm('Mark all tasks as completed?')) {
            this.tasks.forEach(task => {
                task.completed = true;
            });
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showToast('All tasks marked as complete!', 'success');
        }
    }

    clearCompleted() {
        const completedTasks = this.tasks.filter(t => t.completed);
        
        if (completedTasks.length === 0) {
            this.showToast('No completed tasks to clear!', 'info');
            return;
        }
        
        if (confirm(`Clear ${completedTasks.length} completed task${completedTasks.length > 1 ? 's' : ''}?`)) {
            this.tasks = this.tasks.filter(t => !t.completed);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showToast('Completed tasks cleared!', 'info');
        }
    }

    setupDragAndDrop() {
        let draggedItem = null;
        let dragStartIndex = null;

        this.elements.taskList.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('task-item')) {
                draggedItem = e.target;
                dragStartIndex = Array.from(this.elements.taskList.children).indexOf(draggedItem);
                setTimeout(() => {
                    draggedItem.classList.add('dragging');
                }, 0);
            }
        });

        this.elements.taskList.addEventListener('dragend', (e) => {
            if (draggedItem) {
                draggedItem.classList.remove('dragging');
                draggedItem = null;
                this.elements.taskList.classList.remove('drag-over');
                
                // Update task order in storage
                const taskElements = Array.from(this.elements.taskList.children);
                taskElements.forEach((element, index) => {
                    const taskId = parseInt(element.dataset.id);
                    const task = this.tasks.find(t => t.id === taskId);
                    if (task) {
                        task.order = index;
                    }
                });
                
                this.saveTasks();
                this.showToast('Task order updated!', 'success');
            }
        });

        this.elements.taskList.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (!draggedItem) return;
            
            this.elements.taskList.classList.add('drag-over');
            
            const afterElement = this.getDragAfterElement(this.elements.taskList, e.clientY);
            if (afterElement == null) {
                this.elements.taskList.appendChild(draggedItem);
            } else {
                this.elements.taskList.insertBefore(draggedItem, afterElement);
            }
        });

        this.elements.taskList.addEventListener('dragenter', (e) => {
            e.preventDefault();
        });

        this.elements.taskList.addEventListener('dragleave', (e) => {
            if (!e.relatedTarget || !e.relatedTarget.closest('.task-list')) {
                this.elements.taskList.classList.remove('drag-over');
            }
        });
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
        
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }
}

// Initialize Task Manager
document.addEventListener('DOMContentLoaded', () => {
    new TaskManager();
});

// Prevent form submission on enter
document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'text') {
        e.preventDefault();
    }
});