/**
 * CalTodo - 主应用入口
 * 初始化所有模块，绑定全局事件
 */
;(async function App() {
  'use strict';

  // ========== 初始化 ==========
  const settings = await Storage.getSettings();
  const btnTheme = document.getElementById('btnThemeToggle');

  applyTheme(settings.theme);

  await TodoManager.init();
  CalendarView.init();
  NotificationManager.init();
  GoogleSync.init();

  updateTodayLabel();

  // ========== 智能输入框 ==========
  const todoInput = document.getElementById('todoInput');
  const parsePreview = document.getElementById('parsePreview');
  const btnAdd = document.getElementById('btnAdd');
  const btnConfirmAdd = document.getElementById('btnConfirmAdd');
  const btnCancelAdd = document.getElementById('btnCancelAdd');

  let currentParsed = null;

  // 输入时实时解析预览
  todoInput.addEventListener('input', Utils.debounce(() => {
    const text = todoInput.value.trim();
    if (!text) {
      parsePreview.style.display = 'none';
      currentParsed = null;
      return;
    }
    currentParsed = Parser.parse(text);
    showParsePreview(currentParsed);
  }, 300));

  // 回车添加
  todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddTodo();
    }
  });

  // 按钮添加
  btnAdd.addEventListener('click', handleAddTodo);

  // 确认添加
  btnConfirmAdd.addEventListener('click', () => {
    const todoData = getPreviewData();
    if (todoData.content) {
      TodoManager.addTodo(todoData);
      resetInput();
    }
  });

  // 取消
  btnCancelAdd.addEventListener('click', resetInput);

  function handleAddTodo() {
    const text = todoInput.value.trim();
    if (!text) return;

    if (!currentParsed) {
      currentParsed = Parser.parse(text);
    }
    showParsePreview(currentParsed);
  }

  function showParsePreview(parsed) {
    document.getElementById('previewDate').value = parsed.date;
    document.getElementById('previewTime').value = parsed.time;
    document.getElementById('previewContent').value = parsed.content;
    document.getElementById('previewTags').value = (parsed.tags || []).join(', ');
    document.getElementById('previewPriority').value = parsed.priority;
    document.getElementById('previewReminder').value = parsed.reminder || 'none';
    parsePreview.style.display = 'block';
  }

  function getPreviewData() {
    return {
      content: document.getElementById('previewContent').value.trim(),
      date: document.getElementById('previewDate').value,
      time: document.getElementById('previewTime').value,
      tags: document.getElementById('previewTags').value
        .split(/[,，]/)
        .map(t => t.trim())
        .filter(Boolean),
      priority: document.getElementById('previewPriority').value,
      reminder: document.getElementById('previewReminder').value
    };
  }

  function resetInput() {
    todoInput.value = '';
    parsePreview.style.display = 'none';
    currentParsed = null;
    todoInput.focus();
  }

  // ========== 编辑弹窗 ==========
  document.getElementById('btnCloseEdit').addEventListener('click', closeEditModal);
  document.getElementById('btnCancelEdit').addEventListener('click', closeEditModal);

  document.getElementById('btnSaveEdit').addEventListener('click', () => {
    const id = document.getElementById('editId').value;
    const updates = {
      content: document.getElementById('editContent').value.trim(),
      date: document.getElementById('editDate').value,
      time: document.getElementById('editTime').value,
      tags: document.getElementById('editTags').value
        .split(/[,，]/)
        .map(t => t.trim())
        .filter(Boolean),
      priority: document.getElementById('editPriority').value,
      reminder: document.getElementById('editReminder').value
    };
    if (updates.content) {
      TodoManager.updateTodo(id, updates);
      closeEditModal();
    }
  });

  document.getElementById('btnDeleteTodo').addEventListener('click', () => {
    const id = document.getElementById('editId').value;
    if (confirm('确认删除此待办？')) {
      TodoManager.deleteTodo(id);
      closeEditModal();
    }
  });

  function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
  }

  // ========== 统计面板 ==========
  document.getElementById('btnStats').addEventListener('click', StatsManager.open);
  document.getElementById('btnCloseStats').addEventListener('click', StatsManager.close);

  // ========== Google Calendar 同步 ==========
  document.getElementById('btnSync').addEventListener('click', () => {
    document.getElementById('syncModal').style.display = 'flex';
  });
  document.getElementById('btnCloseSync').addEventListener('click', () => {
    document.getElementById('syncModal').style.display = 'none';
  });
  document.getElementById('btnGoogleAuth').addEventListener('click', GoogleSync.authorize);
  document.getElementById('btnSyncNow').addEventListener('click', GoogleSync.fullSync);
  document.getElementById('btnDisconnect').addEventListener('click', GoogleSync.disconnect);

  // ========== 主题切换 ==========
  btnTheme.addEventListener('click', async () => {
    const current = await Storage.getSettings();
    const newTheme = current.theme === 'light' ? 'dark' : 'light';
    await Storage.saveSettings({ ...current, theme: newTheme });
    applyTheme(newTheme);
  });

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    btnTheme.textContent = theme === 'light' ? '🌙' : '☀️';
  }

  // ========== 点击模态框外部关闭 ==========
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.style.display = 'none';
      }
    });
  });

  // ========== 今日日期标签 ==========
  function updateTodayLabel() {
    const now = new Date();
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const label = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${weekDays[now.getDay()]}`;
    document.getElementById('todayLabel').textContent = label;
  }

  // 聚焦输入框
  todoInput.focus();

})();
