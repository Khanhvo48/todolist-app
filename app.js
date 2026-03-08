let todos         = JSON.parse(localStorage.getItem('todos_v2')) || [];
let currentFilter = 'all';
let currentSort   = 'newest';
let selectedPriority = 'medium'; 


const saveTodos = () => {
  localStorage.setItem('todos_v2', JSON.stringify(todos));
};


const getTodayStr = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm   = String(now.getMonth() + 1).padStart(2, '0');
  const dd   = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const updateDate = () => {
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  document.getElementById('date-badge').textContent =
    new Date().toLocaleDateString('en-US', options).toUpperCase();
};


const getDeadlineStatus = (deadlineStr, done) => {
  if (!deadlineStr || done) return 'none';

  const today    = getTodayStr();
  const tomorrow = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })();

  if (deadlineStr < today)    return 'overdue';
  if (deadlineStr <= tomorrow) return 'soon';
  return 'ok';
};


const formatDeadline = (dateStr) => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};



const addTodo = () => {
  const input    = document.getElementById('todo-input');
  const deadline = document.getElementById('deadline-input').value;
  const text     = input.value.trim();

  if (!text) {
    input.style.borderColor = '#ff5c5c';
    setTimeout(() => input.style.borderColor = '', 600);
    return;
  }

  const newTodo = {
    id:         Date.now(),
    text:       text,
    done:       false,
    priority:   selectedPriority,          
    deadline:   deadline || null,         
    createdAt:  new Date().toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit'
    })
  };

  todos.push(newTodo);
  saveTodos();

  input.value = '';
  document.getElementById('deadline-input').value = '';
  render();
};


const toggleTodo = (id) => {
  const todo = todos.find(t => t.id === id);  
  if (todo) todo.done = !todo.done;
  saveTodos();
  render();
};


const deleteTodo = (id) => {
  todos = todos.filter(t => t.id !== id);     
  saveTodos();
  render();
};


const clearCompleted = () => {
  todos = todos.filter(t => !t.done);
  saveTodos();
  render();
};


const sortTodos = (list) => {
  const copy = [...list];

  if (currentSort === 'newest') {
    return copy.sort((a, b) => b.id - a.id);
  }

  if (currentSort === 'priority') {
    const order = { high: 0, medium: 1, low: 2 };
    return copy.sort((a, b) => order[a.priority] - order[b.priority]);
  }

  if (currentSort === 'deadline') {
    return copy.sort((a, b) => {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;   
      if (!b.deadline) return -1;  
      return a.deadline.localeCompare(b.deadline); 
    });
  }

  return copy;
};


const escapeHtml = (str) =>
  str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');


const render = () => {
  const today = getTodayStr();

  const filtered = todos.filter(t => {
    if (currentFilter === 'active')  return !t.done;
    if (currentFilter === 'done')    return t.done;
    if (currentFilter === 'overdue') return !t.done && t.deadline && t.deadline < today;
    return true;
  });

  const sorted = sortTodos(filtered);

  const totalCount   = todos.length;
  const doneCount    = todos.filter(t => t.done).length;
  const leftCount    = totalCount - doneCount;
  const overdueCount = todos.filter(t => !t.done && t.deadline && t.deadline < today).length;

  document.getElementById('stat-total').textContent   = totalCount;
  document.getElementById('stat-done').textContent    = doneCount;
  document.getElementById('stat-left').textContent    = leftCount;

  const overdueEl = document.getElementById('stat-overdue');
  overdueEl.textContent = overdueCount;
  overdueEl.className = 'stat-num' + (overdueCount > 0 ? ' overdue-warn' : '');

  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  document.getElementById('progress-bar').style.width = pct + '%';

  const list = document.getElementById('todo-list');

  if (sorted.length === 0) {
    const messages = {
      all:     { icon: '🌱', msg: 'No tasks yet. Add one above!' },
      active:  { icon: '🎉', msg: "All done! You're crushing it!" },
      done:    { icon: '⏳', msg: 'Nothing completed yet.' },
      overdue: { icon: '✅', msg: 'No overdue tasks. Great job!' }
    };
    const m = messages[currentFilter];
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">${m.icon}</div>
        ${m.msg}
      </div>`;
    return;
  }

  list.innerHTML = sorted.map(todo => {
    const status     = getDeadlineStatus(todo.deadline, todo.done);
    const isOverdue  = status === 'overdue';
    const isSoon     = status === 'soon';

    const itemClass  = [
      'todo-item',
      todo.done   ? 'done'    : '',
      isOverdue   ? 'overdue' : ''
    ].filter(Boolean).join(' ');

    let deadlineTag = '';
    if (todo.deadline) {
      const deadlineClass = isOverdue ? 'overdue-tag' : (isSoon ? 'soon-tag' : '');
      const icon = isOverdue ? '⚠️' : '📅';
      const label = isOverdue
        ? `Overdue · ${formatDeadline(todo.deadline)}`
        : `${formatDeadline(todo.deadline)}`;
      deadlineTag = `<span class="tag-deadline ${deadlineClass}">${icon} ${label}</span>`;
    }

    return `
      <div class="${itemClass}" data-priority="${todo.priority}">
        <div class="check" onclick="toggleTodo(${todo.id})"></div>
        <div class="todo-body" onclick="toggleTodo(${todo.id})">
          <span class="todo-text">${escapeHtml(todo.text)}</span>
          <div class="todo-tags">
            <span class="tag-priority ${todo.priority}">${todo.priority}</span>
            ${deadlineTag}
          </div>
        </div>
        <button class="btn-delete" onclick="deleteTodo(${todo.id})" title="Delete">✕</button>
      </div>
    `;
  }).join('');
};



document.getElementById('btn-add').addEventListener('click', addTodo);
document.getElementById('todo-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTodo();
});

document.getElementById('btn-clear').addEventListener('click', clearCompleted);

document.querySelectorAll('.priority-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.priority-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPriority = btn.dataset.priority;  
  });
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

document.getElementById('sort-select').addEventListener('change', (e) => {
  currentSort = e.target.value;
  render();
});


updateDate();
render();