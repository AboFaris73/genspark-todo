const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'todos.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..'))); // Serve static files from parent directory

// Data management functions
function loadTodos() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(data);
        }
        return [];
    } catch (error) {
        console.error('Error loading todos:', error);
        return [];
    }
}

function saveTodos(todos) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2));
    } catch (error) {
        console.error('Error saving todos:', error);
        throw error;
    }
}

// API Routes

// GET /tables/todos - List all tasks
app.get('/tables/todos', (req, res) => {
    try {
        let todos = loadTodos();

        // Handle query parameters
        const { sort, limit, search } = req.query;

        // Apply search filter
        if (search) {
            todos = todos.filter(todo =>
                todo.title.toLowerCase().includes(search.toLowerCase()) ||
                (todo.description && todo.description.toLowerCase().includes(search.toLowerCase()))
            );
        }

        // Apply sorting
        if (sort === 'order_index') {
            todos.sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
        }

        // Apply limit
        if (limit) {
            todos = todos.slice(0, parseInt(limit));
        }

        res.json({
            data: todos,
            total: todos.length
        });
    } catch (error) {
        console.error('Error fetching todos:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /tables/todos/:id - Get single task
app.get('/tables/todos/:id', (req, res) => {
    try {
        const todos = loadTodos();
        const todo = todos.find(t => t.id === req.params.id);

        if (!todo) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json(todo);
    } catch (error) {
        console.error('Error fetching todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /tables/todos - Create new task
app.post('/tables/todos', (req, res) => {
    try {
        const todos = loadTodos();
        const newTodo = {
            id: uuidv4(),
            ...req.body,
            gs_project_id: 'todo-app',
            gs_table_name: 'todos',
            created_at: Date.now(),
            updated_at: Date.now()
        };

        todos.push(newTodo);
        saveTodos(todos);

        res.status(201).json(newTodo);
    } catch (error) {
        console.error('Error creating todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /tables/todos/:id - Update entire task
app.put('/tables/todos/:id', (req, res) => {
    try {
        const todos = loadTodos();
        const index = todos.findIndex(t => t.id === req.params.id);

        if (index === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const updatedTodo = {
            ...todos[index],
            ...req.body,
            id: req.params.id, // Ensure ID doesn't change
            updated_at: Date.now()
        };

        todos[index] = updatedTodo;
        saveTodos(todos);

        res.json(updatedTodo);
    } catch (error) {
        console.error('Error updating todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /tables/todos/:id - Partial update
app.patch('/tables/todos/:id', (req, res) => {
    try {
        const todos = loadTodos();
        const index = todos.findIndex(t => t.id === req.params.id);

        if (index === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const updatedTodo = {
            ...todos[index],
            ...req.body,
            id: req.params.id, // Ensure ID doesn't change
            updated_at: Date.now()
        };

        todos[index] = updatedTodo;
        saveTodos(todos);

        res.json(updatedTodo);
    } catch (error) {
        console.error('Error updating todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /tables/todos/:id - Delete task
app.delete('/tables/todos/:id', (req, res) => {
    try {
        const todos = loadTodos();
        const index = todos.findIndex(t => t.id === req.params.id);

        if (index === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }

        todos.splice(index, 1);
        saveTodos(todos);

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Data stored in: ${DATA_FILE}`);
});

module.exports = app;
