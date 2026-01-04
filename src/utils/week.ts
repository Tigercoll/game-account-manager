// 周计算：以“北京时间 周一 07:00”为一周切换点
// 说明：我们以 UTC 时间计算，但把时间先换算到 UTC+8(北京时间) 再做周逻辑，避免用户本地时区影响。

const BJ_OFFSET_MINUTES = 8 * 60;

export function getNow(): Date {
  return new Date();
}

function toBeijingParts(date: Date) {
  // 把 date 转成“北京时间”的时间戳（以 UTC 表示）
  const utcMs = date.getTime();
  // date.getTime() 已经是 UTC 毫秒。
  // 这里直接在 UTC 毫秒上加 8 小时即可得到“北京时间对应的墙钟时间”。
  const bjMs = utcMs + BJ_OFFSET_MINUTES * 60_000;
  const bj = new Date(bjMs);
  return bj;
}

/**
 * 返回周ID，规则：北京时间周一 07:00 起算为新的一周。
 * 形式：YYYY-Www（ISO周风格，但起点改为周一07:00）
 */
export function getWeekId(date: Date): string {
  const bj = toBeijingParts(date);

  // 把“周一07:00之前”的时间归到上一周：等价于把时间减去 7 小时
  const adj = new Date(bj.getTime() - 7 * 60 * 60_000);

  // ISO week number 计算（以周一为第一天）
  const d = new Date(Date.UTC(adj.getUTCFullYear(), adj.getUTCMonth(), adj.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // 周一=1...周日=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // 定位到本周周四
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const year = d.getUTCFullYear();
  const ww = String(weekNo).padStart(2, '0');
  return `${year}-W${ww}`;
}
/**
 * 获取周一和周五重置模式的标识ID
 * 返回格式：YYYY-Www-1 或 YYYY-Www-5 (1=周一, 5=周五)
 */
export function getMondayFridayId(date: Date): string {
  const bj = toBeijingParts(date);
  // 把"当天07:00之前"的时间归到前一天
  const adj = new Date(bj.getTime() - 7 * 60 * 60_000);
  const dayNum = adj.getUTCDay() || 7; // 周一=1...周日=7
  
  // 基础周ID
  const baseWeekId = getWeekId(date);
  
  // 根据星期几返回对应的ID
  if (dayNum >= 1 && dayNum < 5) {
    // 周一到周四算周一这一期
    return `${baseWeekId}-1`;
  } else {
    // 周五到周日算周五这一期
    return `${baseWeekId}-5`;
  }
}

/**
 * 获取7天循环模式的标识ID
 * 返回格式：基于lastResetTime计算距离天数
 */
export function get7DaysId(lastResetTime: number, currentTime: number): string {
  const daysPassed = Math.floor((currentTime - lastResetTime) / (24 * 60 * 60_000));
  const cycleNum = Math.floor(daysPassed / 7);
  return `7D-${cycleNum}`;
}

/**
 * 检查是否需要重置（7天模式）
 */
export function shouldReset7Days(lastResetTime: number, currentTime: number): boolean {
  const daysPassed = (currentTime - lastResetTime) / (24 * 60 * 60_000);
  return daysPassed >= 7;
}