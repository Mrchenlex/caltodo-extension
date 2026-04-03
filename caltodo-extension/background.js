/**
 * CalTodo - Background Service Worker
 * 处理闹钟提醒、通知推送
 */

// 统一监听闹钟事件
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name.startsWith('todo-reminder-')) {
    // 待办提醒
    const todoId = alarm.name.replace('todo-reminder-', '');
    const data = await chrome.storage.local.get('caltodo_todos');
    const todos = data.caltodo_todos || [];
    const todo = todos.find(t => t.id === todoId);

    if (todo && !todo.completed) {
      chrome.notifications.create(`notif-${todoId}`, {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: '📅 CalTodo 提醒',
        message: todo.content,
        priority: todo.priority === 'urgent' ? 2 : (todo.priority === 'high' ? 1 : 0)
      });
    }
  } else if (alarm.name === 'daily-check') {
    // 每小时检查过期和即将到期的任务
    const data = await chrome.storage.local.get('caltodo_todos');
    const todos = data.caltodo_todos || [];
    const now = new Date();

    todos.forEach(todo => {
      if (!todo.completed && todo.date) {
        const todoDate = new Date(todo.date + (todo.time ? 'T' + todo.time : 'T23:59'));
        const diffHours = (todoDate - now) / (1000 * 60 * 60);

        // 1小时内到期且未完成的
        if (diffHours > 0 && diffHours <= 1) {
          chrome.notifications.create(`auto-${todo.id}`, {
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: '⏰ 任务即将到期',
            message: `"${todo.content}" 将在 ${Math.round(diffHours * 60)} 分钟后到期`,
            priority: 1
          });
        }
      }
    });
  }
});

// 监听通知按钮点击
chrome.notifications.onButtonClicked.addListener(async (notifId, btnIdx) => {
  if (notifId.startsWith('notif-')) {
    const todoId = notifId.replace('notif-', '');
    const data = await chrome.storage.local.get('caltodo_todos');
    const todos = data.caltodo_todos || [];
    const todoIndex = todos.findIndex(t => t.id === todoId);

    if (todoIndex !== -1) {
      if (btnIdx === 0) {
        // 标记完成
        todos[todoIndex].completed = true;
        todos[todoIndex].completedAt = new Date().toISOString();
        await chrome.storage.local.set({ caltodo_todos: todos });
      } else if (btnIdx === 1) {
        // 稍后提醒（15分钟后）
        chrome.alarms.create(`todo-reminder-${todoId}`, {
          delayInMinutes: 15
        });
      }
    }
    chrome.notifications.clear(notifId);
  }
});

// 监听通知点击（打开新标签页）
chrome.notifications.onClicked.addListener((notifId) => {
  chrome.tabs.create({ url: 'newtab.html' });
  chrome.notifications.clear(notifId);
});

// 安装时初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('CalTodo Extension installed');
  // 设置每小时检查过期任务的闹钟
  chrome.alarms.create('daily-check', {
    periodInMinutes: 60
  });
});
