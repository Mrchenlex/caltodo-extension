/**
 * CalTodo - 通知提醒模块
 */
const NotificationManager = (() => {
  /**
   * 初始化
   */
  function init() {
    // 请求通知权限
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  /**
   * 为待办设置提醒
   */
  function scheduleReminder(todo) {
    if (!todo.time || todo.reminder === 'none') return;

    try {
      if (typeof chrome !== 'undefined' && chrome.alarms) {
        // Chrome Extension 环境
        const [hour, minute] = todo.time.split(':').map(Number);
        const todoTime = new Date(todo.date + 'T' + todo.time);
        const reminderMinutes = parseInt(todo.reminder) || 0;
        const reminderTime = new Date(todoTime.getTime() - reminderMinutes * 60000);

        const delay = (reminderTime.getTime() - Date.now()) / 60000;
        if (delay > 0) {
          chrome.alarms.create(`todo-reminder-${todo.id}`, {
            delayInMinutes: delay
          });
        }
      } else {
        // 非扩展环境：用 setTimeout
        const todoTime = new Date(todo.date + 'T' + todo.time);
        const reminderMinutes = parseInt(todo.reminder) || 0;
        const reminderTime = new Date(todoTime.getTime() - reminderMinutes * 60000);
        const delay = reminderTime.getTime() - Date.now();

        if (delay > 0) {
          setTimeout(() => {
            showBrowserNotification(todo);
          }, delay);
        }
      }
    } catch (e) {
      console.warn('设置提醒失败:', e);
    }
  }

  /**
   * 浏览器原生通知
   */
  function showBrowserNotification(todo) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('📅 CalTodo 提醒', {
        body: todo.content,
        icon: 'icons/icon128.png',
        tag: `todo-${todo.id}`
      });
    }
  }

  /**
   * 取消提醒
   */
  function cancelReminder(todoId) {
    try {
      if (typeof chrome !== 'undefined' && chrome.alarms) {
        chrome.alarms.clear(`todo-reminder-${todoId}`);
      }
    } catch (e) {
      console.warn('取消提醒失败:', e);
    }
  }

  return {
    init,
    scheduleReminder,
    cancelReminder
  };
})();
