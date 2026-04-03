/**
 * CalTodo - 日历视图模块
 * 支持月视图和周视图
 */
const CalendarView = (() => {
  let currentYear;
  let currentMonth;
  let selectedDate;
  let currentView = 'month'; // 'month' | 'week'
  let weekStart = null; // 周视图的起始日期

  /**
   * 初始化日历
   */
  function init() {
    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    selectedDate = Utils.formatDate(now);

    bindEvents();
    render();
  }

  /**
   * 绑定事件
   */
  function bindEvents() {
    document.getElementById('btnPrevMonth').addEventListener('click', prev);
    document.getElementById('btnNextMonth').addEventListener('click', next);

    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentView = btn.dataset.view;
        if (currentView === 'week') {
          weekStart = Utils.getWeekStart(new Date(currentYear, currentMonth, 1));
        }
        render();
      });
    });
  }

  /**
   * 上一页
   */
  function prev() {
    if (currentView === 'month') {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
    } else {
      weekStart = Utils.addDays(weekStart, -7);
      currentYear = weekStart.getFullYear();
      currentMonth = weekStart.getMonth();
    }
    render();
  }

  /**
   * 下一页
   */
  function next() {
    if (currentView === 'month') {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
    } else {
      weekStart = Utils.addDays(weekStart, 7);
      currentYear = weekStart.getFullYear();
      currentMonth = weekStart.getMonth();
    }
    render();
  }

  /**
   * 主渲染
   */
  function render() {
    if (currentView === 'month') {
      renderMonthView();
    } else {
      renderWeekView();
    }
    updateTitle();
    renderDayTodos();
  }

  /**
   * 刷新（外部调用）
   */
  function refresh() {
    render();
  }

  /**
   * 更新标题
   */
  function updateTitle() {
    const title = document.getElementById('calendarTitle');
    if (currentView === 'month') {
      title.textContent = `${currentYear}年${currentMonth + 1}月`;
    } else {
      const end = Utils.addDays(weekStart, 6);
      const startStr = `${weekStart.getMonth() + 1}/${weekStart.getDate()}`;
      const endStr = `${end.getMonth() + 1}/${end.getDate()}`;
      title.textContent = `${currentYear}年 ${startStr} - ${endStr}`;
    }
  }

  /**
   * 渲染月视图
   */
  function renderMonthView() {
    const container = document.getElementById('calendarContainer');
    const daysInMonth = Utils.getDaysInMonth(currentYear, currentMonth);
    let firstDay = Utils.getFirstDayOfMonth(currentYear, currentMonth);
    // 周一开始，调整
    firstDay = firstDay === 0 ? 6 : firstDay - 1;

    const today = Utils.formatDate(new Date());
    const todos = TodoManager.getAllTodos();

    const headers = ['一', '二', '三', '四', '五', '六', '日'];
    let html = '<div class="calendar-month">';

    // 表头
    headers.forEach(h => {
      html += `<div class="calendar-header-cell">${h}</div>`;
    });

    // 上月补位
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const prevDays = Utils.getDaysInMonth(prevYear, prevMonth);
    for (let i = firstDay - 1; i >= 0; i--) {
      const day = prevDays - i;
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      html += renderMonthCell(day, dateStr, true, today, todos);
    }

    // 本月
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isWeekend = false; // 由位置决定
      html += renderMonthCell(d, dateStr, false, today, todos);
    }

    // 下月补位
    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
    for (let d = 1; d <= remaining; d++) {
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      html += renderMonthCell(d, dateStr, true, today, todos);
    }

    html += '</div>';
    container.innerHTML = html;

    // 绑定点击事件
    container.querySelectorAll('.calendar-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        selectedDate = cell.dataset.date;
        render();
      });
    });
  }

  /**
   * 渲染月视图单元格
   */
  function renderMonthCell(day, dateStr, isOtherMonth, today, todos) {
    const isToday = dateStr === today;
    const isSelected = dateStr === selectedDate;
    const dayTodos = todos.filter(t => t.date === dateStr);

    // 判断周末
    const dateObj = new Date(dateStr);
    const dayOfWeek = dateObj.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let classes = 'calendar-cell';
    if (isOtherMonth) classes += ' other-month';
    if (isToday) classes += ' today';
    if (isSelected) classes += ' selected';
    if (isWeekend && !isOtherMonth) classes += ' weekend';

    // 待办圆点（最多显示5个）
    let dotsHtml = '';
    if (dayTodos.length > 0) {
      const dots = dayTodos.slice(0, 5).map(t => {
        let dotClass = 'cell-dot';
        if (t.completed) dotClass += ' completed';
        else if (t.priority === 'urgent') dotClass += ' priority-urgent';
        else if (t.priority === 'high') dotClass += ' priority-high';
        return `<span class="${dotClass}"></span>`;
      }).join('');
      dotsHtml = `<div class="cell-dots">${dots}</div>`;
    }

    return `
      <div class="${classes}" data-date="${dateStr}">
        <span class="cell-day">${day}</span>
        ${dotsHtml}
      </div>
    `;
  }

  /**
   * 渲染周视图
   */
  function renderWeekView() {
    const container = document.getElementById('calendarContainer');
    if (!weekStart) {
      weekStart = Utils.getWeekStart(new Date());
    }

    const today = Utils.formatDate(new Date());
    const todos = TodoManager.getAllTodos();
    const weekDays = ['一', '二', '三', '四', '五', '六', '日'];
    const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

    let html = '<div class="calendar-week">';

    // 表头 - 空角 + 7天
    html += '<div class="week-header-cell"></div>';
    for (let d = 0; d < 7; d++) {
      const date = Utils.addDays(weekStart, d);
      const dateStr = Utils.formatDate(date);
      const isToday = dateStr === today;
      html += `
        <div class="week-header-cell ${isToday ? 'today' : ''}" data-date="${dateStr}">
          周${weekDays[d]}
          <span class="week-day-num">${date.getDate()}</span>
        </div>
      `;
    }

    // 时间行
    hours.forEach(hour => {
      html += `<div class="week-time-label">${String(hour).padStart(2, '0')}:00</div>`;
      for (let d = 0; d < 7; d++) {
        const date = Utils.addDays(weekStart, d);
        const dateStr = Utils.formatDate(date);
        const hourTodos = todos.filter(t => {
          if (t.date !== dateStr) return false;
          if (!t.time) return hour === 8; // 无时间的放到8点
          const todoHour = parseInt(t.time.split(':')[0]);
          return todoHour === hour;
        });

        html += `<div class="week-cell" data-date="${dateStr}" data-hour="${hour}">`;
        hourTodos.forEach(t => {
          let chipClass = 'week-todo-chip';
          if (t.completed) chipClass += ' completed';
          if (t.priority === 'high') chipClass += ' priority-high';
          if (t.priority === 'urgent') chipClass += ' priority-urgent';
          html += `<div class="${chipClass}" data-id="${t.id}" title="${t.content}">${t.content}</div>`;
        });
        html += '</div>';
      }
    });

    html += '</div>';
    container.innerHTML = html;

    // 绑定点击
    container.querySelectorAll('.week-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        selectedDate = cell.dataset.date;
        render();
      });
    });

    container.querySelectorAll('.week-todo-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        TodoManager.openEditModal(chip.dataset.id);
      });
    });
  }

  /**
   * 渲染选中日期的待办
   */
  function renderDayTodos() {
    const panel = document.getElementById('dayTodos');
    const title = document.getElementById('dayTodosTitle');
    const list = document.getElementById('dayTodosList');

    if (!selectedDate) {
      panel.style.display = 'none';
      return;
    }

    const dayTodos = TodoManager.getTodosByDate(selectedDate);
    const dateCN = Utils.formatDateCN(selectedDate);

    panel.style.display = 'block';
    title.textContent = `${dateCN} 的待办 (${dayTodos.length})`;

    if (dayTodos.length === 0) {
      list.innerHTML = '<div class="empty-state" style="padding:20px"><div class="empty-icon">🌤️</div><div class="empty-text">这天没有待办</div></div>';
      return;
    }

    // 排序
    const sorted = [...dayTodos].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      return 0;
    });

    list.innerHTML = sorted.map(todo => `
      <div class="day-todo-item">
        <input type="checkbox" class="todo-check" data-id="${todo.id}" ${todo.completed ? 'checked' : ''}>
        <span class="todo-text ${todo.completed ? 'completed' : ''}">${escapeHtml(todo.content)}</span>
        ${todo.time ? `<span class="todo-time">${todo.time}</span>` : ''}
      </div>
    `).join('');

    list.querySelectorAll('.todo-check').forEach(cb => {
      cb.addEventListener('change', () => {
        TodoManager.toggleComplete(cb.dataset.id);
      });
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return {
    init,
    render,
    refresh,
    getSelectedDate: () => selectedDate
  };
})();
