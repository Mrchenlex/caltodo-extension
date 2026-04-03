/**
 * CalTodo - 统计分析模块
 * 使用 Canvas 绘制图表（无外部依赖）
 */
const StatsManager = (() => {
  /**
   * 打开统计面板
   */
  function open() {
    document.getElementById('statsModal').style.display = 'flex';
    renderStats();
  }

  /**
   * 关闭统计面板
   */
  function close() {
    document.getElementById('statsModal').style.display = 'none';
  }

  /**
   * 渲染统计
   */
  function renderStats() {
    const todos = TodoManager.getAllTodos();
    renderSummary(todos);
    renderCompletionChart(todos);
    renderCategoryChart(todos);
    renderTrendChart(todos);
  }

  /**
   * 渲染概览卡片
   */
  function renderSummary(todos) {
    const today = Utils.formatDate(new Date());
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const todayTodos = todos.filter(t => t.date === today).length;
    const overdue = todos.filter(t => t.date < today && !t.completed).length;

    document.getElementById('statsSummary').innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${total}</div>
        <div class="stat-label">总待办</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-success)">${completed}</div>
        <div class="stat-label">已完成</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-secondary)">${todayTodos}</div>
        <div class="stat-label">今日待办</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-danger)">${overdue}</div>
        <div class="stat-label">已过期</div>
      </div>
    `;
  }

  /**
   * 渲染完成率环形图
   */
  function renderCompletionChart(todos) {
    const canvas = document.getElementById('chartCompletion');
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const center = size / 2;
    const radius = 80;
    const lineWidth = 20;

    ctx.clearRect(0, 0, size, size);

    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const rate = total > 0 ? completed / total : 0;

    // 背景圆
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--bg-tertiary').trim() || '#f0f2f5';
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    // 进度圆
    if (rate > 0) {
      ctx.beginPath();
      ctx.arc(center, center, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rate);
      ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--accent-success').trim() || '#10b981';
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 中间文字
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-primary').trim() || '#1a1a2e';
    ctx.font = 'bold 32px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(rate * 100)}%`, center, center - 8);

    ctx.font = '13px -apple-system, sans-serif';
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-tertiary').trim() || '#8a8aaa';
    ctx.fillText(`${completed}/${total}`, center, center + 20);
  }

  /**
   * 渲染分类分布饼图
   */
  function renderCategoryChart(todos) {
    const canvas = document.getElementById('chartCategory');
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const center = size / 2;
    const radius = 80;

    ctx.clearRect(0, 0, size, size);

    // 按标签统计
    const tagCounts = {};
    todos.forEach(t => {
      const tags = t.tags && t.tags.length > 0 ? t.tags : ['未分类'];
      tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const entries = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const total = entries.reduce((sum, [, count]) => sum + count, 0);

    if (total === 0) {
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-tertiary').trim() || '#8a8aaa';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('暂无数据', center, center);
      return;
    }

    const colors = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
    let startAngle = -Math.PI / 2;

    entries.forEach(([tag, count], i) => {
      const sliceAngle = (count / total) * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();

      // 标签
      const midAngle = startAngle + sliceAngle / 2;
      const labelX = center + Math.cos(midAngle) * (radius + 20);
      const labelY = center + Math.sin(midAngle) * (radius + 20);
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-secondary').trim() || '#4a4a6a';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.textAlign = midAngle > Math.PI / 2 && midAngle < Math.PI * 1.5 ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${tag} (${count})`, labelX, labelY);

      startAngle += sliceAngle;
    });
  }

  /**
   * 渲染近7日趋势折线图
   */
  function renderTrendChart(todos) {
    const canvas = document.getElementById('chartTrend');
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const days = 7;
    const padding = { top: 20, right: 30, bottom: 40, left: 40 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // 生成近7日数据
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = Utils.formatDate(Utils.addDays(new Date(), -i));
      const dayTodos = todos.filter(t => t.date === date);
      data.push({
        date: date,
        label: Utils.formatDateCN(date),
        total: dayTodos.length,
        completed: dayTodos.filter(t => t.completed).length
      });
    }

    const maxVal = Math.max(...data.map(d => d.total), 5);

    // 绘制网格
    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--border-light').trim() || '#f0f2f5';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      // Y轴标签
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-tertiary').trim() || '#8a8aaa';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 8, y);
    }

    // 绘制数据线 - 总数
    drawLine(ctx, data, 'total', maxVal, padding, chartW, chartH, '#6366f1', days);
    // 绘制数据线 - 已完成
    drawLine(ctx, data, 'completed', maxVal, padding, chartW, chartH, '#10b981', days);

    // X轴标签
    data.forEach((d, i) => {
      const x = padding.left + (chartW / (days - 1)) * i;
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-tertiary').trim() || '#8a8aaa';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.label, x, height - padding.bottom + 8);
    });

    // 图例
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(width - 120, 8, 10, 10);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-secondary').trim() || '#4a4a6a';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('总数', width - 106, 17);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(width - 60, 8, 10, 10);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-secondary').trim() || '#4a4a6a';
    ctx.fillText('完成', width - 46, 17);
  }

  /**
   * 绘制折线
   */
  function drawLine(ctx, data, key, maxVal, padding, chartW, chartH, color, days) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';

    data.forEach((d, i) => {
      const x = padding.left + (chartW / (days - 1)) * i;
      const y = padding.top + chartH - (d[key] / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 数据点
    data.forEach((d, i) => {
      const x = padding.left + (chartW / (days - 1)) * i;
      const y = padding.top + chartH - (d[key] / maxVal) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  return { open, close };
})();
