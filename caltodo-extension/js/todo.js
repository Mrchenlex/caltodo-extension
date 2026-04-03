/**
 * CalTodo - 待办管理模块
 * 提供待办的 CRUD 操作和渲染
 */
const TodoManager = (() => {
  let currentFilter = 'all';
  let allTodos = [];

  /**
   * 初始化
   */
  async function init() {
    allTodos = await Storage.getTodos();
    bindFilterEvents();
    render();
  }

  /**
   * 绑定筛选事件
   */
  function bindFilterEvents() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
      });
    });
  }

  /**
   * 获取筛选后的待办
   */
  function getFilteredTodos() {
    const today = Utils.formatDate(new Date());
    switch (currentFilter) {
      case 'today':
        return allTodos.filter(t => t.date === today && !t.completed);
      case 'upcoming':
        return allTodos.filter(t => t.date > today && !t.completed);
      case 'completed':
        return allTodos.filter(t => t.completed);
      case 'overdue':
        return allTodos.filter(t => t.date < today && !t.completed);
      default:
        return allTodos;
    }
  }

  /**
   * 添加待办
   */
  async function addTodo(todoData) {
    const todo = {
      id: Utils.generateId(),
      content: todoData.content,
      date: todoData.date || Utils.formatDate(new Date()),
      time: todoData.time || '',
      priority: todoData.priority || 'medium',
      tags: todoData.tags || [],
      completed: false,
      completedAt: null,
      reminder: todoData.reminder || 'none',
      googleEventId: null,
      createdAt: new Date().toISOString()
    };

    allTodos = await Storage.addTodo(todo);

    // 设置提醒
    if (todo.reminder !== 'none' && todo.time) {
      NotificationManager.scheduleReminder(todo);
    }

    render();
    Utils.showToast('✅ 待办已添加', 'success');

    // 通知日历刷新
    if (typeof CalendarView !== 'undefined') {
      CalendarView.refresh();
    }

    return todo;
  }

  /**
   * 切换完成状态
   */
  async function toggleComplete(id) {
    allTodos = await Storage.toggleTodo(id);
    render();
    if (typeof CalendarView !== 'undefined') {
      CalendarView.refresh();
    }
  }

  /**
   * 删除待办
   */
  async function deleteTodo(id) {
    allTodos = await Storage.deleteTodo(id);
    render();
    Utils.showToast('🗑️ 待办已删除', 'info');
    if (typeof CalendarView !== 'undefined') {
      CalendarView.refresh();
    }
  }

  /**
   * 更新待办
   */
  async function updateTodo(id, updates) {
    allTodos = await Storage.updateTodo(id, updates);

    // 更新提醒
    const todo = allTodos.find(t => t.id === id);
    if (todo && todo.reminder !== 'none' && todo.time) {
      NotificationManager.scheduleReminder(todo);
    }

    render();
    Utils.showToast('✏️ 待办已更新', 'success');
    if (typeof CalendarView !== 'undefined') {
      CalendarView.refresh();
    }
  }

  /**
   * 打开编辑弹窗
   */
  function openEditModal(id) {
    const todo = allTodos.find(t => t.id === id);
    if (!todo) return;

    document.getElementById('editId').value = todo.id;
    document.getElementById('editContent').value = todo.content;
    document.getElementById('editDate').value = todo.date;
    document.getElementById('editTime').value = todo.time || '';
    document.getElementById('editTags').value = (todo.tags || []).join(', ');
    document.getElementById('editPriority').value = todo.priority;
    document.getElementById('editReminder').value = todo.reminder || 'none';
    document.getElementById('editModal').style.display = 'flex';
  }

  /**
   * 获取某天的待办
   */
  function getTodosByDate(dateStr) {
    return allTodos.filter(t => t.date === dateStr);
  }

  /**
   * 获取所有待办
   */
  function getAllTodos() {
    return allTodos;
  }

  /**
   * 重新加载
   */
  async function reload() {
    allTodos = await Storage.getTodos();
    render();
  }

  /**
   * 渲染待办列表
   */
  function render() {
    const container = document.getElementById('todoList');
    const filtered = getFilteredTodos();

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${getEmptyIcon()}</div>
          <div class="empty-text">${getEmptyText()}</div>
          <div class="empty-hint">在上方输入框中添加新待办吧</div>
        </div>
      `;
      return;
    }

    // 按日期分组，完成的排到后面
    const sorted = [...filtered].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.time && b.time) return a.time.localeCompare(b.time);
      const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
      return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
    });

    container.innerHTML = sorted.map(todo => renderTodoItem(todo)).join('');

    // 绑定事件
    container.querySelectorAll('.todo-checkbox').forEach(cb => {
      cb.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleComplete(cb.dataset.id);
      });
    });

    container.querySelectorAll('.todo-item').forEach(item => {
      item.addEventListener('click', () => {
        openEditModal(item.dataset.id);
      });
    });

    container.querySelectorAll('.todo-action-btn.delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTodo(btn.dataset.id);
      });
    });
  }

  /**
   * 渲染单个待办项
   */
  function renderTodoItem(todo) {
    const dateCN = Utils.formatDateCN(todo.date);
    const timeStr = todo.time ? ` ${todo.time}` : '';
    const tagsHtml = (todo.tags || []).map(tag =>
      `<span class="todo-tag">#${tag}</span>`
    ).join('');

    return `
      <div class="todo-item priority-${todo.priority} ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
        <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" data-id="${todo.id}">
          ${todo.completed ? '✓' : ''}
        </div>
        <div class="todo-body">
          <div class="todo-content ${todo.completed ? 'completed' : ''}">${escapeHtml(todo.content)}</div>
          <div class="todo-meta">
            <span class="todo-date">📅 ${dateCN}${timeStr}</span>
            ${tagsHtml}
            <span class="todo-priority-badge ${todo.priority}">${Utils.getPriorityLabel(todo.priority)}</span>
            ${todo.reminder !== 'none' ? '<span class="todo-tag">🔔</span>' : ''}
          </div>
        </div>
        <div class="todo-actions">
          <button class="todo-action-btn delete" data-id="${todo.id}" title="删除">🗑️</button>
        </div>
      </div>
    `;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function getEmptyIcon() {
    const icons = { all: '📋', today: '☀️', upcoming: '🔮', completed: '🎉', overdue: '⏰' };
    return icons[currentFilter] || '📋';
  }

  function getEmptyText() {
    const texts = {
      all: '暂无待办事项',
      today: '今日无待办，享受轻松时刻',
      upcoming: '暂无即将到来的待办',
      completed: '还没有完成的待办',
      overdue: '太棒了，没有过期任务！'
    };
    return texts[currentFilter] || '暂无待办事项';
  }

  return {
    init,
    addTodo,
    toggleComplete,
    deleteTodo,
    updateTodo,
    openEditModal,
    getTodosByDate,
    getAllTodos,
    reload,
    render
  };
})();
