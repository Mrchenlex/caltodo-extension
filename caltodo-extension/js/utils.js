/**
 * CalTodo - 工具函数模块
 */
const Utils = (() => {
  /**
   * 生成唯一 ID
   */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  /**
   * 格式化日期为 YYYY-MM-DD
   */
  function formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * 格式化时间为 HH:mm
   */
  function formatTime(date) {
    const d = new Date(date);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /**
   * 格式化日期为中文友好格式
   */
  function formatDateCN(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const today = formatDate(now);
    const tomorrow = formatDate(new Date(now.getTime() + 86400000));
    const yesterday = formatDate(new Date(now.getTime() - 86400000));

    if (dateStr === today) return '今天';
    if (dateStr === tomorrow) return '明天';
    if (dateStr === yesterday) return '昨天';

    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekDay = weekDays[date.getDay()];

    // 本年
    if (date.getFullYear() === now.getFullYear()) {
      return `${month}月${day}日 周${weekDay}`;
    }
    return `${date.getFullYear()}年${month}月${day}日`;
  }

  /**
   * 获取某月的天数
   */
  function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  /**
   * 获取某月第一天是星期几 (0=周日)
   */
  function getFirstDayOfMonth(year, month) {
    return new Date(year, month, 1).getDay();
  }

  /**
   * 判断是否同一天
   */
  function isSameDay(date1, date2) {
    return formatDate(date1) === formatDate(date2);
  }

  /**
   * 获取一周的起始日期（周一开始）
   */
  function getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  /**
   * 防抖
   */
  function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * 显示 toast 消息
   */
  function showToast(message, type = 'info', duration = 2500) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(16px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  /**
   * 获取优先级文字
   */
  function getPriorityLabel(priority) {
    const map = { low: '低', medium: '中', high: '高', urgent: '紧急' };
    return map[priority] || '中';
  }

  /**
   * 简单的日期加减
   */
  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  return {
    generateId,
    formatDate,
    formatTime,
    formatDateCN,
    getDaysInMonth,
    getFirstDayOfMonth,
    isSameDay,
    getWeekStart,
    debounce,
    showToast,
    getPriorityLabel,
    addDays
  };
})();
