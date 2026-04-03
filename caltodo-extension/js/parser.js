/**
 * CalTodo - 智能文本解析引擎
 * 支持中文自然语言解析：日期、时间、优先级、标签
 */
const Parser = (() => {
  /**
   * 主解析函数
   * @param {string} text - 用户输入文本
   * @returns {object} 解析结果
   */
  function parse(text) {
    const result = {
      content: text.trim(),
      date: Utils.formatDate(new Date()), // 默认今天
      time: '',
      priority: 'medium',
      tags: [],
      reminder: 'none'
    };

    let cleanText = text.trim();

    // 1. 提取标签 #xxx
    const tagMatches = cleanText.match(/#([\u4e00-\u9fa5a-zA-Z0-9_]+)/g);
    if (tagMatches) {
      result.tags = tagMatches.map(t => t.slice(1));
      cleanText = cleanText.replace(/#[\u4e00-\u9fa5a-zA-Z0-9_]+/g, '').trim();
    }

    // 2. 提取优先级
    const priorityResult = parsePriority(cleanText);
    result.priority = priorityResult.priority;
    cleanText = priorityResult.text;

    // 3. 提取日期
    const dateResult = parseDate(cleanText);
    if (dateResult.date) {
      result.date = dateResult.date;
    }
    cleanText = dateResult.text;

    // 4. 提取时间
    const timeResult = parseTime(cleanText);
    if (timeResult.time) {
      result.time = timeResult.time;
    }
    cleanText = timeResult.text;

    // 5. 提取提醒
    const reminderResult = parseReminder(cleanText);
    result.reminder = reminderResult.reminder;
    cleanText = reminderResult.text;

    // 6. 清理最终内容
    result.content = cleanText.replace(/\s+/g, ' ').trim();

    return result;
  }

  /**
   * 解析日期
   */
  function parseDate(text) {
    const now = new Date();
    let date = null;
    let newText = text;

    // 今天
    if (/今天|今日|today/i.test(text)) {
      date = Utils.formatDate(now);
      newText = text.replace(/今天|今日|today/gi, '').trim();
    }
    // 明天
    else if (/明天|明日|tomorrow/i.test(text)) {
      date = Utils.formatDate(Utils.addDays(now, 1));
      newText = text.replace(/明天|明日|tomorrow/gi, '').trim();
    }
    // 后天
    else if (/后天|後天/i.test(text)) {
      date = Utils.formatDate(Utils.addDays(now, 2));
      newText = text.replace(/后天|後天/gi, '').trim();
    }
    // 大后天
    else if (/大后天|大後天/.test(text)) {
      date = Utils.formatDate(Utils.addDays(now, 3));
      newText = text.replace(/大后天|大後天/g, '').trim();
    }
    // 下周X
    else if (/下(周|礼拜|星期)([一二三四五六日天])/.test(text)) {
      const match = text.match(/下(周|礼拜|星期)([一二三四五六日天])/);
      const dayMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0 };
      const targetDay = dayMap[match[2]];
      const currentDay = now.getDay();
      let diff = targetDay - currentDay;
      if (diff <= 0) diff += 7;
      diff += 7; // 下周
      date = Utils.formatDate(Utils.addDays(now, diff));
      newText = text.replace(/下(周|礼拜|星期)[一二三四五六日天]/g, '').trim();
    }
    // 周X / 这周X
    else if (/(这?)(周|礼拜|星期)([一二三四五六日天])/.test(text)) {
      const match = text.match(/(这?)(周|礼拜|星期)([一二三四五六日天])/);
      const dayMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0 };
      const targetDay = dayMap[match[3]];
      const currentDay = now.getDay();
      let diff = targetDay - currentDay;
      if (diff < 0) diff += 7;
      if (diff === 0) diff = 0; // 就是今天
      date = Utils.formatDate(Utils.addDays(now, diff));
      newText = text.replace(/(这?)(周|礼拜|星期)[一二三四五六日天]/g, '').trim();
    }
    // X月X日
    else if (/(\d{1,2})月(\d{1,2})[日号]?/.test(text)) {
      const match = text.match(/(\d{1,2})月(\d{1,2})[日号]?/);
      const month = parseInt(match[1]) - 1;
      const day = parseInt(match[2]);
      const targetDate = new Date(now.getFullYear(), month, day);
      if (targetDate < now) {
        targetDate.setFullYear(targetDate.getFullYear() + 1);
      }
      date = Utils.formatDate(targetDate);
      newText = text.replace(/\d{1,2}月\d{1,2}[日号]?/g, '').trim();
    }
    // YYYY-MM-DD 或 YYYY/MM/DD
    else if (/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.test(text)) {
      const match = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      date = `${match[1]}-${String(match[2]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
      newText = text.replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, '').trim();
    }
    // X天后
    else if (/(\d+)\s*天后/.test(text)) {
      const match = text.match(/(\d+)\s*天后/);
      date = Utils.formatDate(Utils.addDays(now, parseInt(match[1])));
      newText = text.replace(/\d+\s*天后/g, '').trim();
    }

    return { date, text: newText };
  }

  /**
   * 解析时间
   */
  function parseTime(text) {
    let time = '';
    let newText = text;

    // 上午/下午 X点(X分)
    const cnTimeMatch = text.match(/(上午|下午|早上|晚上|中午|傍晚)\s*(\d{1,2})[点时:：](\d{1,2})?[分]?/);
    if (cnTimeMatch) {
      let hour = parseInt(cnTimeMatch[2]);
      const minute = cnTimeMatch[3] ? parseInt(cnTimeMatch[3]) : 0;
      const period = cnTimeMatch[1];
      
      if (['下午', '晚上', '傍晚'].includes(period) && hour < 12) {
        hour += 12;
      }
      if (period === '中午' && hour === 12) {
        // 保持12
      }
      if (['上午', '早上'].includes(period) && hour === 12) {
        hour = 0;
      }

      time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      newText = text.replace(/(上午|下午|早上|晚上|中午|傍晚)\s*\d{1,2}[点时:：]\d{0,2}[分]?/, '').trim();
    }
    // X点(X分)
    else if (/(\d{1,2})[点时](\d{1,2})?[分]?/.test(text) && !/\d{1,2}月/.test(text)) {
      const match = text.match(/(\d{1,2})[点时](\d{1,2})?[分]?/);
      const hour = parseInt(match[1]);
      const minute = match[2] ? parseInt(match[2]) : 0;
      if (hour >= 0 && hour <= 23) {
        time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        newText = text.replace(/\d{1,2}[点时]\d{0,2}[分]?/, '').trim();
      }
    }
    // HH:MM 格式
    else if (/(\d{1,2}):(\d{2})/.test(text)) {
      const match = text.match(/(\d{1,2}):(\d{2})/);
      const hour = parseInt(match[1]);
      const minute = parseInt(match[2]);
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        newText = text.replace(/\d{1,2}:\d{2}/, '').trim();
      }
    }

    return { time, text: newText };
  }

  /**
   * 解析优先级
   */
  function parsePriority(text) {
    let priority = 'medium';
    let newText = text;

    if (/!紧急|!urgent|!!!/i.test(text)) {
      priority = 'urgent';
      newText = text.replace(/!紧急|!urgent|!!!/gi, '').trim();
    } else if (/!高|!high|!!/i.test(text)) {
      priority = 'high';
      newText = text.replace(/!高|!high|!!/gi, '').trim();
    } else if (/!中|!medium/i.test(text)) {
      priority = 'medium';
      newText = text.replace(/!中|!medium/gi, '').trim();
    } else if (/!低|!low/i.test(text)) {
      priority = 'low';
      newText = text.replace(/!低|!low/gi, '').trim();
    } else if (/紧急|加急|火速/.test(text)) {
      priority = 'urgent';
    } else if (/重要|优先/.test(text)) {
      priority = 'high';
    }

    return { priority, text: newText };
  }

  /**
   * 解析提醒设置
   */
  function parseReminder(text) {
    let reminder = 'none';
    let newText = text;

    if (/提醒我|提前提醒|设置提醒/.test(text)) {
      if (/提前(\d+)分钟/.test(text)) {
        const match = text.match(/提前(\d+)分钟/);
        reminder = match[1];
      } else if (/提前(\d+)小时/.test(text)) {
        const match = text.match(/提前(\d+)小时/);
        reminder = String(parseInt(match[1]) * 60);
      } else {
        reminder = '15'; // 默认提前15分钟
      }
      newText = text.replace(/提醒我|提前提醒|设置提醒|提前\d+分钟|提前\d+小时/g, '').trim();
    }

    return { reminder, text: newText };
  }

  return { parse };
})();
