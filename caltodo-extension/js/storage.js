/**
 * CalTodo - 存储模块
 * 支持 Chrome Storage API 本地存储
 */
const Storage = (() => {
  const KEYS = {
    TODOS: 'caltodo_todos',
    SETTINGS: 'caltodo_settings',
    GOOGLE_TOKEN: 'caltodo_google_token'
  };

  // 默认设置
  const DEFAULT_SETTINGS = {
    theme: 'light',
    defaultView: 'month',
    storageMode: 'local', // 'local' | 'google'
    googleConnected: false
  };

  /**
   * 检测是否在 Chrome Extension 环境
   */
  function isChromeExtension() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  }

  /**
   * 通用获取数据
   */
  async function get(key) {
    if (isChromeExtension()) {
      return new Promise((resolve) => {
        chrome.storage.local.get(key, (result) => {
          resolve(result[key] ?? null);
        });
      });
    } else {
      // Fallback: localStorage
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    }
  }

  /**
   * 通用设置数据
   */
  async function set(key, value) {
    if (isChromeExtension()) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [key]: value }, resolve);
      });
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }

  /**
   * 获取所有待办
   */
  async function getTodos() {
    const todos = await get(KEYS.TODOS);
    return todos || [];
  }

  /**
   * 保存所有待办
   */
  async function saveTodos(todos) {
    await set(KEYS.TODOS, todos);
  }

  /**
   * 添加待办
   */
  async function addTodo(todo) {
    const todos = await getTodos();
    todos.unshift(todo);
    await saveTodos(todos);
    return todos;
  }

  /**
   * 更新待办
   */
  async function updateTodo(id, updates) {
    const todos = await getTodos();
    const index = todos.findIndex(t => t.id === id);
    if (index !== -1) {
      todos[index] = { ...todos[index], ...updates };
      await saveTodos(todos);
    }
    return todos;
  }

  /**
   * 删除待办
   */
  async function deleteTodo(id) {
    let todos = await getTodos();
    todos = todos.filter(t => t.id !== id);
    await saveTodos(todos);
    return todos;
  }

  /**
   * 切换完成状态
   */
  async function toggleTodo(id) {
    const todos = await getTodos();
    const index = todos.findIndex(t => t.id === id);
    if (index !== -1) {
      todos[index].completed = !todos[index].completed;
      todos[index].completedAt = todos[index].completed ? new Date().toISOString() : null;
      await saveTodos(todos);
    }
    return todos;
  }

  /**
   * 获取设置
   */
  async function getSettings() {
    const settings = await get(KEYS.SETTINGS);
    return { ...DEFAULT_SETTINGS, ...settings };
  }

  /**
   * 保存设置
   */
  async function saveSettings(settings) {
    await set(KEYS.SETTINGS, settings);
  }

  /**
   * 获取 Google Token
   */
  async function getGoogleToken() {
    return await get(KEYS.GOOGLE_TOKEN);
  }

  /**
   * 保存 Google Token
   */
  async function saveGoogleToken(token) {
    await set(KEYS.GOOGLE_TOKEN, token);
  }

  /**
   * 清除 Google Token
   */
  async function clearGoogleToken() {
    await set(KEYS.GOOGLE_TOKEN, null);
  }

  return {
    getTodos,
    saveTodos,
    addTodo,
    updateTodo,
    deleteTodo,
    toggleTodo,
    getSettings,
    saveSettings,
    getGoogleToken,
    saveGoogleToken,
    clearGoogleToken
  };
})();
