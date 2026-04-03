/**
 * CalTodo - Google Calendar 同步模块
 */
const GoogleSync = (() => {
  let accessToken = null;
  const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

  /**
   * 初始化
   */
  async function init() {
    const token = await Storage.getGoogleToken();
    if (token) {
      accessToken = token;
      updateSyncUI(true);
    }
  }

  /**
   * 授权连接
   */
  async function authorize() {
    try {
      if (typeof chrome !== 'undefined' && chrome.identity) {
        // Chrome Extension OAuth2
        return new Promise((resolve, reject) => {
          chrome.identity.getAuthToken({ interactive: true }, async (token) => {
            if (chrome.runtime.lastError) {
              addLog('❌ 授权失败: ' + chrome.runtime.lastError.message);
              reject(chrome.runtime.lastError);
              return;
            }
            accessToken = token;
            await Storage.saveGoogleToken(token);
            updateSyncUI(true);
            addLog('✅ 已连接 Google Calendar');
            Utils.showToast('✅ 已连接 Google Calendar', 'success');
            resolve(token);
          });
        });
      } else {
        // 非扩展环境提示
        Utils.showToast('⚠️ 请在 Chrome 扩展环境中使用 Google Calendar 同步', 'error');
        addLog('⚠️ 非 Chrome 扩展环境，无法使用 OAuth2');
      }
    } catch (error) {
      addLog('❌ 授权异常: ' + error.message);
      Utils.showToast('授权失败', 'error');
    }
  }

  /**
   * 断开连接
   */
  async function disconnect() {
    try {
      if (typeof chrome !== 'undefined' && chrome.identity && accessToken) {
        chrome.identity.removeCachedAuthToken({ token: accessToken });
      }
      accessToken = null;
      await Storage.clearGoogleToken();
      updateSyncUI(false);
      addLog('🔌 已断开 Google Calendar 连接');
      Utils.showToast('已断开连接', 'info');
    } catch (error) {
      console.error('断开连接失败:', error);
    }
  }

  /**
   * 同步待办到 Google Calendar
   */
  async function syncToGoogle() {
    if (!accessToken) {
      Utils.showToast('请先授权连接 Google Calendar', 'error');
      return;
    }

    addLog('🔄 开始同步...');
    const todos = TodoManager.getAllTodos();
    let synced = 0;
    let errors = 0;

    for (const todo of todos) {
      if (todo.googleEventId) continue; // 已同步过

      try {
        const event = todoToEvent(todo);
        const response = await fetch(`${CALENDAR_API}/calendars/primary/events`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        });

        if (response.ok) {
          const data = await response.json();
          await Storage.updateTodo(todo.id, { googleEventId: data.id });
          synced++;
        } else if (response.status === 401) {
          addLog('⚠️ Token 过期，请重新授权');
          await disconnect();
          return;
        } else {
          errors++;
        }
      } catch (error) {
        errors++;
        console.error('同步失败:', error);
      }
    }

    addLog(`✅ 同步完成: ${synced} 个成功, ${errors} 个失败`);
    Utils.showToast(`同步完成: ${synced} 个事件已同步`, 'success');
    await TodoManager.reload();
  }

  /**
   * 从 Google Calendar 拉取事件
   */
  async function syncFromGoogle() {
    if (!accessToken) return;

    addLog('⬇️ 正在从 Google Calendar 拉取...');

    try {
      const now = new Date();
      const timeMin = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const timeMax = new Date(now.getFullYear(), now.getMonth() + 2, 0).toISOString();

      const response = await fetch(
        `${CALENDAR_API}/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`,
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (response.ok) {
        const data = await response.json();
        const events = data.items || [];
        let imported = 0;

        const existingTodos = TodoManager.getAllTodos();
        const existingGoogleIds = new Set(existingTodos.filter(t => t.googleEventId).map(t => t.googleEventId));

        for (const event of events) {
          if (existingGoogleIds.has(event.id)) continue;
          if (!event.summary) continue;

          const todo = eventToTodo(event);
          await TodoManager.addTodo(todo);
          imported++;
        }

        addLog(`⬇️ 拉取完成: ${imported} 个新事件`);
      }
    } catch (error) {
      addLog('❌ 拉取失败: ' + error.message);
    }
  }

  /**
   * 执行完整的双向同步
   */
  async function fullSync() {
    await syncToGoogle();
    await syncFromGoogle();
  }

  /**
   * 待办转 Google Calendar Event
   */
  function todoToEvent(todo) {
    const event = {
      summary: todo.content,
      description: `CalTodo | 优先级: ${Utils.getPriorityLabel(todo.priority)} | 标签: ${(todo.tags || []).join(', ')}`
    };

    if (todo.time) {
      const startDateTime = `${todo.date}T${todo.time}:00`;
      const endHour = parseInt(todo.time.split(':')[0]) + 1;
      const endDateTime = `${todo.date}T${String(endHour).padStart(2, '0')}:${todo.time.split(':')[1]}:00`;
      event.start = { dateTime: startDateTime, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      event.end = { dateTime: endDateTime, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
    } else {
      event.start = { date: todo.date };
      event.end = { date: todo.date };
    }

    if (todo.reminder !== 'none') {
      event.reminders = {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: parseInt(todo.reminder) || 0 }]
      };
    }

    return event;
  }

  /**
   * Google Calendar Event 转待办
   */
  function eventToTodo(event) {
    let date = '';
    let time = '';

    if (event.start.dateTime) {
      const dt = new Date(event.start.dateTime);
      date = Utils.formatDate(dt);
      time = Utils.formatTime(dt);
    } else if (event.start.date) {
      date = event.start.date;
    }

    return {
      content: event.summary || '无标题事件',
      date: date,
      time: time,
      priority: 'medium',
      tags: ['Google'],
      reminder: 'none',
      googleEventId: event.id
    };
  }

  /**
   * 更新同步 UI
   */
  function updateSyncUI(connected) {
    const status = document.getElementById('syncStatus');
    const authBtn = document.getElementById('btnGoogleAuth');
    const syncBtn = document.getElementById('btnSyncNow');
    const disconnectBtn = document.getElementById('btnDisconnect');

    if (connected) {
      status.innerHTML = '<p>✅ 已连接 Google Calendar</p>';
      status.classList.add('connected');
      authBtn.style.display = 'none';
      syncBtn.style.display = 'inline-block';
      disconnectBtn.style.display = 'inline-block';
    } else {
      status.innerHTML = '<p>未连接 Google Calendar</p>';
      status.classList.remove('connected');
      authBtn.style.display = 'inline-block';
      syncBtn.style.display = 'none';
      disconnectBtn.style.display = 'none';
    }
  }

  /**
   * 添加同步日志
   */
  function addLog(message) {
    const log = document.getElementById('syncLog');
    const time = new Date().toLocaleTimeString();
    log.innerHTML += `<div class="sync-log-entry">[${time}] ${message}</div>`;
    log.scrollTop = log.scrollHeight;
  }

  return {
    init,
    authorize,
    disconnect,
    fullSync
  };
})();
