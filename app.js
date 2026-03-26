'use strict';

// ===== State =====
const state = {
  todos: [],
  filter: 'all', // 'all' | 'active' | 'completed'
  nextId: 1,
};

// ===== Persistence =====
function save() {
  localStorage.setItem('todos', JSON.stringify(state.todos));
  localStorage.setItem('nextId', String(state.nextId));
}

function load() {
  try {
    const todos = localStorage.getItem('todos');
    const nextId = localStorage.getItem('nextId');
    if (todos) state.todos = JSON.parse(todos);
    if (nextId) state.nextId = parseInt(nextId, 10);
  } catch {
    state.todos = [];
    state.nextId = 1;
  }
}

// ===== Actions =====
function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  state.todos.push({ id: state.nextId++, text: trimmed, completed: false });
  save();
  render();
}

function toggleTodo(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    save();
    render();
  }
}

function deleteTodo(id) {
  const idx = state.todos.findIndex(t => t.id === id);
  if (idx !== -1) {
    state.todos.splice(idx, 1);
    save();
    render();
  }
}

function editTodo(id, text) {
  const trimmed = text.trim();
  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;
  if (trimmed) {
    todo.text = trimmed;
    save();
  } else {
    deleteTodo(id);
    return;
  }
  render();
}

function toggleAll() {
  const hasActive = state.todos.some(t => !t.completed);
  state.todos.forEach(t => { t.completed = hasActive; });
  save();
  render();
}

function clearCompleted() {
  state.todos = state.todos.filter(t => !t.completed);
  save();
  render();
}

function setFilter(filter) {
  state.filter = filter;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

// ===== Filtered Todos =====
function filteredTodos() {
  switch (state.filter) {
    case 'active':    return state.todos.filter(t => !t.completed);
    case 'completed': return state.todos.filter(t => t.completed);
    default:          return state.todos;
  }
}

// ===== Render =====
function render() {
  const list = document.getElementById('todoList');
  const footer = document.getElementById('footer');
  const count = document.getElementById('count');
  const toggleAllBtn = document.getElementById('toggleAll');
  const clearBtn = document.getElementById('clearCompleted');

  const visible = filteredTodos();
  const activeCount = state.todos.filter(t => !t.completed).length;
  const completedCount = state.todos.filter(t => t.completed).length;
  const allDone = state.todos.length > 0 && activeCount === 0;

  // Toggle-all button state
  toggleAllBtn.classList.toggle('all-done', allDone);
  toggleAllBtn.style.visibility = state.todos.length === 0 ? 'hidden' : 'visible';

  // Footer
  footer.style.display = state.todos.length === 0 ? 'none' : 'flex';
  count.textContent = `${activeCount}件残り`;
  clearBtn.style.visibility = completedCount > 0 ? 'visible' : 'hidden';

  // Empty state
  if (visible.length === 0) {
    const msg = state.todos.length === 0
      ? '<span class="icon">✅</span><p>タスクはありません</p>'
      : '<span class="icon">🔍</span><p>該当するタスクはありません</p>';
    list.innerHTML = `<li class="empty-state">${msg}</li>`;
    return;
  }

  // Build list
  const fragment = document.createDocumentFragment();
  visible.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.completed ? ' completed' : ''}`;
    li.dataset.id = todo.id;

    // Checkbox
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'todo-check';
    check.checked = todo.completed;
    check.setAttribute('aria-label', `「${todo.text}」を完了にする`);
    check.addEventListener('change', () => toggleTodo(todo.id));

    // Label
    const label = document.createElement('span');
    label.className = 'todo-label';
    label.textContent = todo.text;
    label.addEventListener('dblclick', () => startEdit(li, todo.id));

    // Edit input
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit';
    editInput.value = todo.text;
    editInput.maxLength = 200;
    editInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitEdit(li, todo.id, editInput.value);
      } else if (e.key === 'Escape') {
        cancelEdit(li);
      }
    });
    editInput.addEventListener('blur', () => {
      if (li.classList.contains('editing')) {
        commitEdit(li, todo.id, editInput.value);
      }
    });

    // Delete button
    const del = document.createElement('button');
    del.className = 'todo-delete';
    del.textContent = '×';
    del.setAttribute('aria-label', `「${todo.text}」を削除`);
    del.addEventListener('click', () => deleteTodo(todo.id));

    li.append(check, label, editInput, del);
    fragment.appendChild(li);
  });

  list.innerHTML = '';
  list.appendChild(fragment);
}

// ===== Edit Helpers =====
function startEdit(li, id) {
  li.classList.add('editing');
  const editInput = li.querySelector('.todo-edit');
  editInput.focus();
  // Move cursor to end
  const len = editInput.value.length;
  editInput.setSelectionRange(len, len);
}

function commitEdit(li, id, value) {
  li.classList.remove('editing');
  editTodo(id, value);
}

function cancelEdit(li) {
  li.classList.remove('editing');
  render();
}

// ===== Theme =====
function initTheme() {
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById('themeToggle');
  btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme;
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// ===== Init =====
function init() {
  load();
  initTheme();

  const newTodo = document.getElementById('newTodo');
  const toggleAllBtn = document.getElementById('toggleAll');
  const clearBtn = document.getElementById('clearCompleted');
  const themeToggle = document.getElementById('themeToggle');

  // Add todo on Enter
  newTodo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      addTodo(newTodo.value);
      newTodo.value = '';
    }
  });

  // Toggle all
  toggleAllBtn.addEventListener('click', toggleAll);

  // Clear completed
  clearBtn.addEventListener('click', clearCompleted);

  // Theme toggle
  themeToggle.addEventListener('click', toggleTheme);

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  render();
}

document.addEventListener('DOMContentLoaded', init);
