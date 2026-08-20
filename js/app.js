/* =========================================================
 * 我的打卡 - 界面与交互逻辑（温暖橙 · 深浅自动切换 · 线条图标）
 * ========================================================= */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const main = $('#main');

  /* ---------- 每日一句 ---------- */
  const QUOTES = [
    '今天也要加油鸭！',
    '自律给我自由。',
    '完成比完美更重要。',
    '坚持一下，你会感谢现在的自己。',
    '每天进步一点点。',
    '你现在的努力，是未来的底气。',
    '别急，你想要的都在路上。',
    '先完成，再完美。',
    '身体是革命的本钱。',
    '千里之行，始于足下。',
    '积少成多，聚沙成塔。',
    '把握今天，就是把握未来。',
    '生活明朗，万物可爱。',
    '越努力，越幸运。',
    '现在偷的懒，都是以后流的汗。',
    '汗水不会辜负你。',
    '早睡早起，元气满满。',
    '专注当下，未来自会到来。',
    '行动是治愈恐惧的良药。',
    '不要等待机会，而要创造机会。',
    '今天的努力，是明天的基石。',
    '简单的事情重复做，你就是专家。',
    '慢慢来，比较快。',
    '人生没有白走的路，每一步都算数。',
    '只有十分努力，才能看起来毫不费力。',
    '目标明确，脚步坚定。',
    '成功的路上并不拥挤，因为坚持的人不多。',
    '自律的尽头，是自由。',
    '把每一天当作新的开始。',
    '好的习惯，是一生的财富。',
    '日拱一卒，功不唐捐。',
    '微小的改变，也能带来巨大的不同。',
    '别忘了，你还有梦想。',
    '再坚持一下，光明就在前方。',
    '快乐地努力，认真地生活。',
    '你比自己想象中更强大。',
    '种一棵树最好的时间是十年前，其次是现在。',
    '今天流下的汗，是明天的珍珠。',
    '凡事预则立，不预则废。',
    '热爱可抵岁月漫长。',
    '不积跬步，无以至千里。',
    '认真过好每一天，就是最好的修行。',
    '加油！新的一天开始了。',
    '每一个不曾起舞的日子，都是对生命的辜负。',
    '此刻打盹，你将做梦；此刻行动，你将圆梦。',
    '稳住，我们能赢。'
  ];

  /* ---------- 工具函数 ---------- */
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  const pad = n => String(n).padStart(2, '0');
  const I = name => '<i class="ic" aria-hidden="true">' + ((window.Icon && window.Icon[name]) || '') + '</i>';
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr() { return fmtDate(new Date()); }
  function parseDate(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return fmtDate(d); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function startOfWeek(s) { const d = parseDate(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return fmtDate(d); }
  function dayOfYear(s) { const d = parseDate(s); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
  function fmtCN(s) { const d = parseDate(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + WEEK[d.getDay()]; }
  function fmtDateLine(s) { const d = parseDate(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + WEEK[d.getDay()]; }
  function fmtTime(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtDT(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + fmtTime(iso); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
  function fmtNum(n) { return String(Math.round(n * 100) / 100); }
  function editableDate(s) { return s <= todayStr() && s >= addDays(todayStr(), -3); }
  function errMsg(e) { return e && e.message ? e.message : String(e); }
  function authErr(e) {
    const m = (e && e.message) || '';
    if (/invalid login|invalid password|invalid email/i.test(m)) return '邮箱或密码不正确';
    if (/already/i.test(m)) return '这个邮箱已经注册过了';
    if (/password should be at least/i.test(m)) return '密码至少需要 6 位';
    if (/valid email/i.test(m)) return '请输入正确的邮箱';
    if (/rate limit/i.test(m)) return '操作太频繁，请稍后再试';
    if (/confirm/i.test(m)) return '邮箱还未验证：请到邮箱点确认链接（或按使用说明关闭邮箱验证）';
    return m;
  }
  function deadlineText(deadline) {
    if (!deadline) return '没有截止日期';
    const diff = diffDays(todayStr(), deadline);
    if (diff === 0) return '⏰ 今天截止';
    if (diff < 0) return '⚠️ 已逾期 ' + (-diff) + ' 天';
    return '🕒 还剩 ' + diff + ' 天（截止 ' + deadline.slice(5).replace('-', '/') + '）';
  }

  /* ---------- 状态 ---------- */
  const state = { tab: 'home', date: todayStr(), user: null, monthCursor: new Date(), statTab: 'overview' };

  /* ---------- 弹窗 / 提示 ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }
  function openModal(html) {
    $('#modalRoot').innerHTML = '<div class="modal-mask">' + html + '</div>';
    $('#modalRoot').querySelector('.modal-mask').addEventListener('click', ev => {
      if (ev.target.classList.contains('modal-mask')) closeModal();
    });
    $$('#modalRoot [data-close]').forEach(b => { b.onclick = closeModal; });
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; }
  function confirmModal(title, html) {
    return new Promise(resolve => {
      openModal('<div class="modal"><h3>' + esc(title) + '</h3><p>' + html + '</p>' +
        '<div class="modal-btns"><button class="btn" data-cancel>取消</button><button class="btn danger" data-ok>确定</button></div></div>');
      $('#modalRoot').querySelector('[data-cancel]').onclick = () => { closeModal(); resolve(false); };
      $('#modalRoot').querySelector('[data-ok]').onclick = () => { closeModal(); resolve(true); };
    });
  }

  /* ---------- 启动 ---------- */
  async function init() {
    $$('[data-icon]').forEach(el => { el.innerHTML = (window.Icon && window.Icon[el.dataset.icon]) || ''; });
    $$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
    if (Store.getMode() === 'cloud' && Store.isCloudReady()) {
      const res = await Store.initCloud();
      if (!res.ok) toast(res.msg);
      state.user = await Store.getUser().catch(() => null);
      Store.onAuth(u => { state.user = u; updateModeBadge(); renderCurrent(); });
    }
    updateModeBadge();
    renderCurrent();
  }

  function showTab(tab) {
    state.tab = tab;
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    renderCurrent();
  }

  function updateModeBadge() {
    const badges = [$('#modeBadge'), $('#sideModeBadge')].filter(Boolean);
    let text, cls;
    if (Store.getMode() === 'cloud') {
      text = Store.isCloudReady() ? (state.user ? '云端' : '云端 · 未登录') : '云端 · 未配置';
      cls = 'badge cloud';
    } else {
      text = '体验模式';
      cls = 'badge local';
    }
    badges.forEach(b => { b.textContent = text; b.className = cls; });
  }

  async function renderCurrent() {
    updateModeBadge();
    try {
      if (Store.getMode() === 'cloud') {
        if (!Store.isCloudReady()) {
          if (state.tab !== 'settings') { renderSetupPrompt(); return; }
        }
        if (!state.user && state.tab !== 'settings') { renderLogin(); return; }
      }
      if (state.tab === 'home') await renderHome();
      else if (state.tab === 'goals') await renderGoals();
      else if (state.tab === 'stats') await renderStats();
      else renderSettings();
    } catch (e) {
      main.innerHTML = '<div class="card"><p class="danger-text">出错了：' + esc(errMsg(e)) +
        '</p><br><button class="btn primary" onclick="location.reload()">刷新页面</button></div>';
    }
  }

  /* ---------- 主页 ---------- */
  async function renderHome() {
    const date = state.date;
    const ed = editableDate(date);
    const [goals, records, custom, temps] = await Promise.all([
      Store.getFixedGoals(), Store.getRecords(date), Store.getCustomTasks(date), Store.getTempTasks()
    ]);
    const totals = {};
    records.forEach(r => { totals[r.goal_id] = (totals[r.goal_id] || 0) + r.amount; });

    const chips = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(todayStr(), -i);
      const e = editableDate(d);
      chips.push('<button class="chip ' + (d === date ? 'active' : '') + (e ? '' : ' ro') + '" data-date="' + d + '">' +
        '周' + WEEK[parseDate(d).getDay()] + '<small>' + d.slice(5).replace('-', '/') + (e ? '' : ' 🔒') + '</small></button>');
    }

    const h = new Date().getHours();
    const timePart = h < 5 ? '夜深了' : h < 11 ? '早安' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    const quote = QUOTES[dayOfYear(date) % QUOTES.length];

    const goalCards = goals.map(g => {
      const t = g.target || 0;
      const cur = totals[g.id] || 0;
      const pct = t > 0 ? Math.min(100, Math.round(cur / t * 100)) : 0;
      const entries = records.filter(r => r.goal_id === g.id);
      const entriesHtml = entries.map(r =>
        '<div class="entry"><span>+' + fmtNum(r.amount) + esc(g.unit) +
        (r.note ? ' · ' + esc(r.note) : '') + ' <em>' + fmtTime(r.created_at) + '</em></span>' +
        (ed ? '<button class="icon-btn danger" data-del-rec="' + r.id + '" title="删除这条">' + I('x') + '</button>' : '') +
        '</div>').join('');
      return '<div class="goal">' +
        '<div class="goal-head"><span class="goal-name">' + esc(g.name) + '</span>' +
        '<span class="goal-amt">' + (ed ? '<button class="btn sm primary" data-add-rec="' + g.id + '">' + I('plus') + ' 记录</button>' : '') + '</span></div>' +
        (t > 0 ? '<div class="bar"><div class="fill" style="width:' + pct + '%"></div></div>' : '') +
        '<div class="goal-meta">今日 ' + fmtNum(cur) + esc(g.unit) +
        (t > 0 ? ' / 目标 ' + fmtNum(t) + esc(g.unit) + '（' + pct + '%）' : '') + '</div>' +
        (entriesHtml ? '<div class="entries">' + entriesHtml + '</div>' : '') +
        '</div>';
    }).join('');

    const customHtml = custom.map(c =>
      '<div class="task ' + (c.done ? 'done' : '') + '">' +
      '<button class="check ' + (c.done ? 'on' : '') + '" data-toggle-custom="' + c.id + '">' + (c.done ? I('check') : '') + '</button>' +
      '<span class="task-title">' + esc(c.title) + '</span>' +
      (ed ? '<button class="icon-btn" data-del-custom="' + c.id + '">' + I('x') + '</button>' : '') +
      '</div>').join('');

    const sortedTemps = temps.slice().sort((a, b) =>
      Number(a.done) - Number(b.done) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    const tempHtml = sortedTemps.map(t =>
      '<div class="task ' + (t.done ? 'done' : '') + '">' +
      '<button class="check ' + (t.done ? 'on' : '') + '" data-toggle-temp="' + t.id + '">' + (t.done ? I('check') : '') + '</button>' +
      '<span class="task-title">' + esc(t.title) + '</span>' +
      '<em class="muted">' + fmtDT(t.created_at) + '</em>' +
      '<button class="icon-btn" data-del-temp="' + t.id + '">' + I('x') + '</button>' +
      '</div>').join('');

    let summaryHtml = '';
    if (typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 900px)').matches) {
      summaryHtml = await buildSummary();
    }

    main.innerHTML =
      '<div class="greet"><span class="ic">' + I('sun') + '</span>' +
      '<span><span class="greet-text">' + esc(timePart) + '，' + esc(quote) + '</span>' +
      '<span class="greet-date">' + esc(fmtDateLine(date)) + '</span></span></div>' +
      '<div class="daynav">' + chips.join('') + '</div>' +
      (ed ? '' : '<div class="card hint">🔒 这一天已超过补卡期限（可补今天及之前 3 天），只能查看。</div>') +
      '<div class="cols">' +
      '<div class="card">' +
      '<div class="sec-title">今天要做什么</div>' +
      '<div class="sub-sec">' + I('list') + ' 自填目标</div>' +
      (ed ? '<div class="addrow"><input id="customInput" maxlength="100" placeholder="写下今天要做的事，回车添加"><button class="btn primary" id="customAdd">' + I('plus') + '</button></div>' : '') +
      (custom.length ? '<div class="task-list">' + customHtml + '</div>' : '<div class="empty">今天还没有自填目标</div>') +
      '<div class="divider"></div>' +
      '<div class="sub-sec">' + I('zap') + ' 临时任务</div>' +
      (ed ? '<div class="addrow"><input id="tempInput" maxlength="100" placeholder="随手记一件事，回车添加"><button class="btn primary" id="tempAdd">' + I('plus') + '</button></div>' : '') +
      (temps.length ? '<div class="task-list">' + tempHtml + '</div>' : '<div class="empty">没有临时任务</div>') +
      '</div>' +
      '<div class="card">' +
      '<div class="sec-head"><span class="sec-title">每日固定目标</span>' +
      '<button class="btn sm ghost" data-manage-goals>' + I('edit') + ' 管理</button></div>' +
      (goals.length ? goalCards : '<div class="empty">还没有固定目标<br><button class="btn primary" data-manage-goals>去添加</button></div>') +
      '</div>' +
      '</div>' +
      summaryHtml;

    const ci = $('#customInput');
    if (ci) ci.addEventListener('keydown', ev => { if (ev.key === 'Enter') addCustom(); });
    const ca = $('#customAdd');
    if (ca) ca.onclick = addCustom;
    const ti = $('#tempInput');
    if (ti) ti.addEventListener('keydown', ev => { if (ev.key === 'Enter') addTemp(); });
    const ta = $('#tempAdd');
    if (ta) ta.onclick = addTemp;
  }

  async function buildSummary() {
    const today = todayStr();
    const start = addDays(today, -90);
    const [records, custom, fixedGoals, longGoals] = await Promise.all([
      Store.getRecordsBetween(start, today),
      Store.getCustomBetween(start, today),
      Store.getFixedGoals(),
      Store.getLongGoals()
    ]);
    const act = new Set();
    records.forEach(r => act.add(r.date));
    custom.forEach(c => { if (c.done) act.add(c.date); });
    let streak = 0;
    let d = today;
    if (!act.has(d)) d = addDays(d, -1);
    while (act.has(d)) { streak++; d = addDays(d, -1); }
    const monthCount = [...act].filter(x => x.startsWith(today.slice(0, 7))).length;
    const mon = startOfWeek(today);
    const weekRecords = await Store.getRecordsBetween(mon, today);
    const sumsByDay = {};
    weekRecords.forEach(r => {
      sumsByDay[r.date] = sumsByDay[r.date] || {};
      sumsByDay[r.date][r.goal_id] = (sumsByDay[r.date][r.goal_id] || 0) + r.amount;
    });
    let tw = 0, ta = 0;
    for (let i = 0; i < 7; i++) {
      const day = addDays(mon, i);
      if (day > today) break;
      const sums = sumsByDay[day] || {};
      fixedGoals.forEach(g => {
        const t = g.target || 0;
        if (t > 0) { tw += t; ta += Math.min(t, sums[g.id] || 0); }
      });
    }
    const weekRate = tw > 0 ? Math.round(ta / tw * 100) : null;
    return '<div class="card only-desktop"><div class="sec-title">今日小结</div>' +
      '<div class="stat-grid" style="margin-bottom:0">' +
      '<div class="stat"><b>' + streak + '</b><span>连续坚持(天)</span></div>' +
      '<div class="stat"><b>' + monthCount + '</b><span>本月打卡(天)</span></div>' +
      '<div class="stat"><b>' + (weekRate == null ? '-' : weekRate + '%') + '</b><span>本周完成率</span></div>' +
      '<div class="stat"><b>' + longGoals.filter(g => !g.done).length + '</b><span>进行中目标</span></div>' +
      '</div></div>';
  }

  function optimisticTaskList(card, index) {
    const slots = card.querySelectorAll('.task-list, .empty');
    let slot = slots[index];
    if (slot && slot.classList.contains('task-list')) return slot;
    const list = document.createElement('div');
    list.className = 'task-list';
    if (slot && slot.parentNode) slot.replaceWith(list);
    return list;
  }

  async function addCustom() {
    const inp = $('#customInput');
    if (!inp) return;
    const v = inp.value.trim();
    if (!v) return;
    inp.value = '';
    const list = optimisticTaskList(inp.closest('.card'), 0);
    list.insertAdjacentHTML('beforeend',
      '<div class="task"><button class="check"></button><span class="task-title">' + esc(v) + '</span></div>');
    try {
      await Store.addCustomTask({ date: state.date, title: v });
      toast('已添加');
      await renderCurrent();
    } catch (e) { toast(errMsg(e)); await renderCurrent(); }
  }

  async function addTemp() {
    const inp = $('#tempInput');
    if (!inp) return;
    const v = inp.value.trim();
    if (!v) return;
    inp.value = '';
    const list = optimisticTaskList(inp.closest('.card'), 1);
    list.insertAdjacentHTML('beforeend',
      '<div class="task"><button class="check"></button><span class="task-title">' + esc(v) + '</span><em class="muted">刚刚</em></div>');
    try {
      await Store.addTempTask({ title: v });
      toast('已添加');
      await renderCurrent();
    } catch (e) { toast(errMsg(e)); await renderCurrent(); }
  }

  function updateGoalCardOptimistic(goalId, amt, note, g) {
    const btn = main.querySelector('[data-add-rec="' + goalId + '"]');
    const card = btn && btn.closest('.goal');
    if (!card) return;
    const meta = card.querySelector('.goal-meta');
    const m = meta ? meta.textContent.match(/今日\s*([\d.]+)/) : null;
    const cur = m ? Number(m[1]) : 0;
    const unit = g.unit || '';
    const target = g.target || 0;
    const newCur = cur + amt;
    const pct = target > 0 ? Math.min(100, Math.round(newCur / target * 100)) : 0;
    if (meta) meta.textContent = '今日 ' + fmtNum(newCur) + unit +
      (target > 0 ? ' / 目标 ' + fmtNum(target) + unit + '（' + pct + '%）' : '');
    const fill = card.querySelector('.fill');
    if (fill) fill.style.width = pct + '%';
    const entry = '<div class="entry"><span>+' + fmtNum(amt) + esc(unit) +
      (note ? ' · ' + esc(note) : '') + ' <em>刚刚</em></span></div>';
    const entries = card.querySelector('.entries');
    if (entries) entries.insertAdjacentHTML('beforeend', entry);
    else card.insertAdjacentHTML('beforeend', '<div class="entries">' + entry + '</div>');
  }

  async function openRecordModal(goalId) {
    const goals = await Store.getFixedGoals();
    const g = goals.find(x => x.id === goalId);
    if (!g) return;
    openModal('<div class="modal"><h3>记录：' + esc(g.name) + '</h3>' +
      '<label>本次数量' + (g.unit ? '（单位：' + esc(g.unit) + '）' : '') + '</label>' +
      '<input type="number" id="recAmount" value="1" min="0" step="0.1" inputmode="decimal">' +
      '<label>备注（可选）</label>' +
      '<input type="text" id="recNote" maxlength="50" placeholder="例如：上午一杯">' +
      '<div class="modal-btns"><button class="btn" data-close>取消</button><button class="btn primary" id="recSave">保存</button></div></div>');
    $('#recSave').onclick = async () => {
      const amt = num($('#recAmount').value);
      if (amt <= 0) { toast('请输入大于 0 的数量'); return; }
      const note = $('#recNote').value.trim();
      closeModal();
      updateGoalCardOptimistic(g.id, amt, note, g);
      try {
        await Store.addRecord({ goal_id: g.id, date: state.date, amount: amt, note });
        toast('打卡成功 ✓');
        await renderCurrent();
      } catch (e) { toast(errMsg(e)); await renderCurrent(); }
    };
  }

  async function openManageGoals() {
    const goals = await Store.getFixedGoals();
    const rows = goals.map(g =>
      '<div class="mgoal" data-gid="' + g.id + '">' +
      '<input class="mg-name" value="' + esc(g.name) + '" placeholder="名称">' +
      '<input class="mg-unit" value="' + esc(g.unit) + '" placeholder="单位">' +
      '<input class="mg-target" type="number" min="0" step="0.1" value="' + esc(g.target) + '">' +
      '<button class="btn sm danger" data-del-goal="' + g.id + '">删除</button>' +
      '</div>').join('');
    openModal('<div class="modal"><h3>管理固定目标</h3>' +
      '<p class="muted">名称 / 单位 / 每日目标值（留空表示不设目标值）</p>' +
      '<div class="mgoals">' + (rows || '<div class="empty">还没有固定目标</div>') + '</div>' +
      '<div class="addrow"><input id="mgName" placeholder="新目标名称，如 喝水">' +
      '<input id="mgUnit" class="w-sm" placeholder="单位，如 杯">' +
      '<input id="mgTarget" class="w-sm" type="number" min="0" step="0.1" placeholder="每日目标值">' +
      '<button class="btn primary" id="mgAdd">添加</button></div>' +
      '<div class="modal-btns"><button class="btn" data-close>完成</button></div></div>');

    $$('.mgoal').forEach(row => {
      const gid = row.dataset.gid;
      const save = () => Store.updateFixedGoal(gid, {
        name: row.querySelector('.mg-name').value.trim() || '未命名',
        unit: row.querySelector('.mg-unit').value.trim(),
        target: num(row.querySelector('.mg-target').value)
      }).catch(e => toast(errMsg(e)));
      row.querySelectorAll('input').forEach(inp => inp.addEventListener('change', save));
    });
    $$('[data-del-goal]').forEach(b => {
      b.onclick = async () => {
        const ok = await confirmModal('删除固定目标', '会同时删除它的所有打卡记录，确定吗？');
        if (!ok) return;
        try {
          await Store.deleteFixedGoal(b.dataset.delGoal);
          toast('已删除');
          await openManageGoals();
          await renderCurrent();
        } catch (e) { toast(errMsg(e)); }
      };
    });
    $('#mgAdd').onclick = async () => {
      const name = $('#mgName').value.trim();
      if (!name) { toast('请填写目标名称'); return; }
      const unit = $('#mgUnit').value.trim();
      const target = num($('#mgTarget').value);
      $('#mgName').value = '';
      $('#mgUnit').value = '';
      $('#mgTarget').value = '';
      const wrap = document.querySelector('.mgoals');
      if (wrap) {
        const empty = wrap.querySelector('.empty');
        if (empty) empty.remove();
        wrap.insertAdjacentHTML('beforeend',
          '<div class="mgoal" data-gid="tmp">' +
          '<input class="mg-name" value="' + esc(name) + '" placeholder="名称">' +
          '<input class="mg-unit" value="' + esc(unit) + '" placeholder="单位">' +
          '<input class="mg-target" type="number" min="0" step="0.1" value="' + esc(target ? String(target) : '') + '">' +
          '<button class="btn sm danger">删除</button></div>');
      }
      try {
        await Store.addFixedGoal({ name, unit, target });
        toast('已添加');
        await openManageGoals();
        await renderCurrent();
      } catch (e) { toast(errMsg(e)); await openManageGoals(); await renderCurrent(); }
    };
  }

  /* ---------- 目标页（长期目标） ---------- */
  async function renderGoals() {
    const goals = await Store.getLongGoals();
    const cards = [];
    for (const g of goals) {
      const prog = await Store.getLongProgress(g.id);
      const cur = prog.reduce((s, p) => s + p.amount, 0);
      const t = g.target || 0;
      const pct = t > 0 ? Math.min(100, Math.round(cur / t * 100)) : 0;
      const progressHtml = prog.slice().reverse().map(p =>
        '<div class="entry"><span>+' + fmtNum(p.amount) + esc(g.unit) +
        (p.note ? ' · ' + esc(p.note) : '') + ' <em>' + fmtDT(p.created_at) + '</em></span>' +
        '<button class="icon-btn danger" data-del-progress="' + p.id + '">' + I('x') + '</button></div>').join('');
      cards.push('<div class="card goal">' +
        '<div class="goal-head"><span class="goal-name">' + esc(g.title) + '</span>' +
        (g.done ? '<span class="badge-done">🎉 已完成</span>' : '<span class="goal-amt">' + pct + '%</span>') + '</div>' +
        '<div class="bar"><div class="fill" style="width:' + pct + '%"></div></div>' +
        '<div class="goal-meta">已 ' + fmtNum(cur) + esc(g.unit) + ' / 目标 ' + fmtNum(t) + esc(g.unit) + '</div>' +
        '<div class="goal-meta">' + deadlineText(g.deadline) + '</div>' +
        '<div class="row wrap">' +
        '<button class="btn sm primary" data-add-progress="' + g.id + '">' + I('plus') + ' 记录进展</button>' +
        '<button class="btn sm ghost" data-toggle-progress="' + g.id + '">明细</button>' +
        '<button class="btn sm ghost" data-edit-long="' + g.id + '">' + I('edit') + ' 编辑</button>' +
        '<button class="btn sm ghost danger-text" data-del-long="' + g.id + '">删除</button>' +
        '</div>' +
        '<div class="entries hidden" data-proglist="' + g.id + '">' +
        (progressHtml || '<div class="empty">还没有进展记录</div>') + '</div>' +
        '</div>');
    }
    main.innerHTML =
      '<div class="page-head"><h2>目标</h2><button class="btn primary" id="newLong">' + I('plus') + ' 新建</button></div>' +
      (cards.join('') || '<div class="card empty">还没有长期目标<br>点右上角「新建」开始吧</div>');
  }

  async function openLongForm(id) {
    let g = null;
    if (id) {
      const goals = await Store.getLongGoals();
      g = goals.find(x => x.id === id);
    }
    openModal('<div class="modal"><h3>' + (g ? '编辑长期目标' : '新建长期目标') + '</h3>' +
      '<label>目标名称</label><input id="lgTitle" value="' + (g ? esc(g.title) : '') + '" placeholder="如：3个月减10斤">' +
      '<label>目标值</label><input id="lgTarget" type="number" min="0" step="0.1" value="' + (g ? esc(g.target) : '') + '" placeholder="如：10">' +
      '<label>单位（可选）</label><input id="lgUnit" value="' + (g ? esc(g.unit) : '') + '" placeholder="如：斤、本、次">' +
      '<label>截止日期</label><input id="lgDeadline" type="date" value="' + (g ? esc(g.deadline) : '') + '">' +
      '<div class="modal-btns"><button class="btn" data-close>取消</button><button class="btn primary" id="lgSave">保存</button></div></div>');
    $('#lgSave').onclick = async () => {
      const title = $('#lgTitle').value.trim();
      const target = num($('#lgTarget').value);
      if (!title) { toast('请填写目标名称'); return; }
      if (target <= 0) { toast('请填写大于 0 的目标值'); return; }
      try {
        const patch = { title, target, unit: $('#lgUnit').value.trim(), deadline: $('#lgDeadline').value };
        if (g) await Store.updateLongGoal(g.id, patch);
        else await Store.addLongGoal(patch);
        closeModal();
        toast('已保存');
        await renderCurrent();
      } catch (e) { toast(errMsg(e)); }
    };
  }

  async function openProgressModal(goalId) {
    const goals = await Store.getLongGoals();
    const g = goals.find(x => x.id === goalId);
    if (!g) return;
    openModal('<div class="modal"><h3>记录进展：' + esc(g.title) + '</h3>' +
      '<label>本次进展量' + (g.unit ? '（单位：' + esc(g.unit) + '）' : '') + '</label>' +
      '<input type="number" id="pgAmount" value="1" min="0" step="0.1" inputmode="decimal">' +
      '<label>备注（可选）</label>' +
      '<input type="text" id="pgNote" maxlength="50" placeholder="例如：跑步 5 公里">' +
      '<div class="modal-btns"><button class="btn" data-close>取消</button><button class="btn primary" id="pgSave">保存</button></div></div>');
    $('#pgSave').onclick = async () => {
      const amt = num($('#pgAmount').value);
      if (amt <= 0) { toast('请输入大于 0 的进展量'); return; }
      try {
        await Store.addLongProgress({ goal_id: g.id, amount: amt, note: $('#pgNote').value.trim() });
        closeModal();
        toast('已记录 ✓');
        await renderCurrent();
      } catch (e) { toast(errMsg(e)); }
    };
  }

  /* ---------- 统计页 ---------- */
  async function renderStats() {
    const today = todayStr();
    const start = addDays(today, -90);
    const [records, custom, fixedGoals, longGoals] = await Promise.all([
      Store.getRecordsBetween(start, today),
      Store.getCustomBetween(start, today),
      Store.getFixedGoals(),
      Store.getLongGoals()
    ]);

    const act = new Set();
    records.forEach(r => act.add(r.date));
    custom.forEach(c => { if (c.done) act.add(c.date); });

    let streak = 0;
    let d = today;
    if (!act.has(d)) d = addDays(d, -1);
    while (act.has(d)) { streak++; d = addDays(d, -1); }
    const monthCount = [...act].filter(x => x.startsWith(today.slice(0, 7))).length;

    const mon = startOfWeek(today);
    const weekRecords = await Store.getRecordsBetween(mon, today);
    const sumsByDay = {};
    weekRecords.forEach(r => {
      sumsByDay[r.date] = sumsByDay[r.date] || {};
      sumsByDay[r.date][r.goal_id] = (sumsByDay[r.date][r.goal_id] || 0) + r.amount;
    });
    let tw = 0, ta = 0;
    for (let i = 0; i < 7; i++) {
      const day = addDays(mon, i);
      if (day > today) break;
      const sums = sumsByDay[day] || {};
      fixedGoals.forEach(g => {
        const t = g.target || 0;
        if (t > 0) { tw += t; ta += Math.min(t, sums[g.id] || 0); }
      });
    }
    const weekRate = tw > 0 ? Math.round(ta / tw * 100) : null;

    const l7 = await Store.getRecordsBetween(addDays(today, -6), today);
    const l7map = {};
    l7.forEach(r => {
      l7map[r.date] = l7map[r.date] || {};
      l7map[r.date][r.goal_id] = (l7map[r.date][r.goal_id] || 0) + r.amount;
    });
    const bars = [];
    for (let i = 6; i >= 0; i--) {
      const day = addDays(today, -i);
      const sums = l7map[day] || {};
      let tw2 = 0, ta2 = 0;
      fixedGoals.forEach(g => {
        const t = g.target || 0;
        if (t > 0) { tw2 += t; ta2 += Math.min(t, sums[g.id] || 0); }
      });
      const pct = tw2 > 0 ? Math.min(100, Math.round(ta2 / tw2 * 100)) : 0;
      bars.push({ day, pct });
    }

    const mc = state.monthCursor;
    const mStart = fmtDate(new Date(mc.getFullYear(), mc.getMonth(), 1));
    const mEnd = fmtDate(new Date(mc.getFullYear(), mc.getMonth() + 1, 0));
    const [mRec, mCus] = await Promise.all([
      Store.getRecordsBetween(mStart, mEnd),
      Store.getCustomBetween(mStart, mEnd)
    ]);
    const mAct = new Set();
    const mSum = {};
    mRec.forEach(r => {
      mAct.add(r.date);
      mSum[r.date] = mSum[r.date] || {};
      mSum[r.date][r.goal_id] = (mSum[r.date][r.goal_id] || 0) + r.amount;
    });
    mCus.forEach(c => { if (c.done) mAct.add(c.date); });
    const firstDow = (parseDate(mStart).getDay() + 6) % 7;
    const daysInMonth = parseDate(mEnd).getDate();
    let cells = '<div class="cal-head">' + ['一', '二', '三', '四', '五', '六', '日'].map(w => '<span>' + w + '</span>').join('') + '</div><div class="cal-grid">';
    for (let i = 0; i < firstDow; i++) cells += '<span></span>';
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = mc.getFullYear() + '-' + pad(mc.getMonth() + 1) + '-' + pad(day);
      let cls = '';
      if (ds > today) cls = 'future';
      else {
        const sums = mSum[ds] || {};
        const allReached = fixedGoals.length > 0 && fixedGoals.every(g => {
          const t = g.target || 0;
          return t > 0 ? (sums[g.id] || 0) >= t : false;
        });
        if (allReached) cls = 'done';
        else if (mAct.has(ds)) cls = 'partial';
      }
      cells += '<span class="day ' + cls + '">' + day + '</span>';
    }
    cells += '</div>';

    const lgRows = [];
    for (const g of longGoals) {
      const prog = await Store.getLongProgress(g.id);
      const cur = prog.reduce((s, p) => s + p.amount, 0);
      const t = g.target || 0;
      const pct = t > 0 ? Math.min(100, Math.round(cur / t * 100)) : 0;
      lgRows.push('<div class="goal" style="margin-bottom:10px">' +
        '<div class="goal-head"><span class="goal-name">' + esc(g.title) + '</span><span class="goal-amt">' + pct + '%</span></div>' +
        '<div class="bar"><div class="fill" style="width:' + pct + '%"></div></div>' +
        '<div class="goal-meta">已 ' + fmtNum(cur) + esc(g.unit) + ' / 目标 ' + fmtNum(t) + esc(g.unit) + '</div></div>');
    }

    const [todayCustom, todayTemps] = await Promise.all([
      Store.getCustomTasks(today),
      Store.getTempTasks()
    ]);
    const todayFixedDone = fixedGoals.filter(g => {
      const t = g.target || 0;
      const sums = sumsByDay[today] || {};
      return t > 0 ? (sums[g.id] || 0) >= t : false;
    }).length;
    const todayCustomDone = todayCustom.filter(c => c.done).length;
    const todayTempDone = todayTemps.filter(t => t.done).length;

    const tabs = [
      ['overview', '概览'],
      ['calendar', '日历'],
      ['chart', '图表']
    ].map(x => '<button class="subtab ' + (state.statTab === x[0] ? 'active' : '') + '" data-stat-tab="' + x[0] + '">' + x[1] + '</button>').join('');

    const overviewHtml =
      '<div class="stat-grid">' +
      '<div class="stat"><b>' + streak + '</b><span>连续坚持(天)</span></div>' +
      '<div class="stat"><b>' + monthCount + '</b><span>本月打卡(天)</span></div>' +
      '<div class="stat"><b>' + (weekRate == null ? '-' : weekRate + '%') + '</b><span>本周完成率</span></div>' +
      '<div class="stat"><b>' + longGoals.filter(g => !g.done).length + '</b><span>进行中目标</span></div>' +
      '</div>' +
      '<div class="card"><div class="sec-title">今日完成</div>' +
      '<div class="row wrap">' +
      '<span class="badge" style="background:var(--primary-soft);color:var(--primary-d)">固定目标 ' + todayFixedDone + '/' + fixedGoals.length + '</span>' +
      '<span class="badge" style="background:var(--primary-soft);color:var(--primary-d)">自填目标 ' + todayCustomDone + '/' + todayCustom.length + '</span>' +
      '<span class="badge" style="background:var(--primary-soft);color:var(--primary-d)">临时任务 ' + todayTempDone + '/' + todayTemps.length + '</span>' +
      '</div></div>' +
      (lgRows.length ? '<div class="card"><div class="sec-title">长期目标进度</div>' + lgRows.join('') + '</div>' : '');

    const calendarHtml =
      '<div class="card"><div class="sec-head"><span class="sec-title">打卡日历</span>' +
      '<span class="row"><button class="btn sm ghost" data-mprev>' + I('chevronL') + '</button>' +
      '<button class="btn sm ghost" data-mnow>' + (mc.getFullYear() + '年' + (mc.getMonth() + 1) + '月') + '</button>' +
      '<button class="btn sm ghost" data-mnext>' + I('chevronR') + '</button></span></div>' +
      '<div class="legend"><span><i style="background:var(--primary)"></i>全部达标</span>' +
      '<span><i style="background:#fde7c4"></i>有打卡</span>' +
      '<span><i style="background:var(--card2)"></i>无记录</span></div>' +
      cells + '</div>';

    const chartHtml =
      '<div class="card"><div class="sec-title">近 7 天固定目标完成率</div>' +
      (fixedGoals.length ? '<div class="barchart">' + bars.map(b =>
        '<div class="bar-col"><div class="bar-track"><div class="bar-fill" style="height:' + b.pct + '%"></div></div>' +
        '<span class="bar-val">' + b.pct + '%</span>' +
        '<span class="bar-label">' + b.day.slice(5).replace('-', '/') + '</span></div>').join('') +
      '</div>' : '<p class="muted">还没有固定目标，添加后这里会显示近 7 天的完成率。</p>') +
      '</div>';

    main.innerHTML =
      '<div class="page-head"><h2>统计</h2></div>' +
      '<div class="subtab-row">' + tabs + '</div>' +
      (state.statTab === 'overview' ? overviewHtml : state.statTab === 'calendar' ? calendarHtml : chartHtml);
  }

  /* ---------- 设置页 ---------- */
  function renderSettings() {
    const mode = Store.getMode();
    const cfg = Store.getConfig() || { url: '', key: '' };
    const cloud = Store.isCloudReady();
    main.innerHTML =
      '<div class="page-head"><h2>设置</h2></div>' +
      '<div class="card"><div class="sec-title">数据存储模式</div>' +
      '<p class="muted">体验模式：数据只保存在当前浏览器，换设备会丢失。<br>云端模式：数据存在云端，手机和电脑随时同步。</p>' +
      '<div class="seg">' +
      '<button class="seg-btn ' + (mode === 'local' ? 'active' : '') + '" data-mode="local">体验模式</button>' +
      '<button class="seg-btn ' + (mode === 'cloud' ? 'active' : '') + '" data-mode="cloud">云端模式</button>' +
      '</div></div>' +
      '<div class="card ' + (mode === 'cloud' ? '' : 'hidden') + '"><div class="sec-title">云端设置</div>' +
      '<label>项目地址（Supabase Project URL）</label>' +
      '<input id="cfgUrl" placeholder="https://xxxxxxxx.supabase.co" value="' + esc(cfg.url || '') + '">' +
      '<label>匿名密钥（anon / publishable key）</label>' +
      '<textarea id="cfgKey" rows="3" placeholder="eyJ... 或 sb_publishable_...">' + esc(cfg.key || '') + '</textarea>' +
      '<div class="row wrap"><button class="btn primary" id="saveCfg">保存配置</button><button class="btn ghost" id="testCfg">测试连接</button></div>' +
      '<p class="muted" id="cfgMsg">' + (cloud ? '已保存，可点「测试连接」验证。' : '还未保存，按「使用说明.md」填好后保存。') + '</p>' +
      '</div>' +
      '<div class="card ' + (mode === 'cloud' ? '' : 'hidden') + '"><div class="sec-title">我的账号</div>' +
      (state.user
        ? '<p>已登录：<b>' + esc(state.user.email || '') + '</b></p><br><button class="btn ghost" id="logout">' + I('logout') + ' 退出登录</button>'
        : '<p class="muted">云端模式需要先注册/登录，才能在手机和电脑间同步数据。</p><br><button class="btn primary block" id="goAuth">注册 / 登录</button>') +
      '</div>' +
      '<div class="card"><div class="sec-title">数据管理</div>' +
      '<div class="row wrap">' +
      '<button class="btn ghost" id="btnExport">' + I('download') + ' 导出备份</button>' +
      '<button class="btn ghost" id="btnImport">' + I('upload') + ' 导入备份</button>' +
      '<button class="btn ghost danger-text" id="btnClear">' + I('trash') + ' 清空数据</button>' +
      '</div>' +
      '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
      '<p class="muted">建议定期导出备份；导入会覆盖当前模式下的所有数据。</p>' +
      '</div>' +
      '<div class="card"><div class="sec-title">关于</div>' +
      '<p class="muted">我的打卡 v2.0<br>使用说明见应用目录下的「使用说明.md」。</p></div>';

    $$('#main [data-mode]').forEach(b => {
      b.onclick = async () => {
        Store.setMode(b.dataset.mode);
        state.user = null;
        updateModeBadge();
        if (b.dataset.mode === 'cloud' && Store.isCloudReady()) {
          const res = await Store.initCloud();
          if (res.ok) state.user = await Store.getUser().catch(() => null);
          else toast(res.msg);
        }
        await renderCurrent();
      };
    });

    const saveCfg = async () => {
      const url = $('#cfgUrl').value.trim();
      const key = $('#cfgKey').value.trim();
      if (!url || !key) { toast('请填写项目地址和密钥'); return; }
      Store.setConfig({ url, key });
      const msg = $('#cfgMsg');
      msg.textContent = '正在连接…';
      const res = await Store.initCloud();
      if (res.ok) {
        state.user = await Store.getUser().catch(() => null);
        msg.textContent = state.user ? '连接成功，已登录。' : '连接成功，请注册/登录。';
        toast('配置成功');
        updateModeBadge();
        await renderCurrent();
      } else {
        msg.textContent = res.msg;
        toast(res.msg);
      }
    };
    const sc = $('#saveCfg');
    if (sc) sc.onclick = saveCfg;
    const tc = $('#testCfg');
    if (tc) tc.onclick = async () => {
      const url = $('#cfgUrl').value.trim();
      const key = $('#cfgKey').value.trim();
      if (!url || !key) { toast('请先填写项目地址和密钥'); return; }
      Store.setConfig({ url, key });
      const msg = $('#cfgMsg');
      msg.textContent = '正在测试…';
      const res = await Store.initCloud();
      if (!res.ok) { msg.textContent = res.msg; return; }
      const t = await Store.testConnection();
      msg.textContent = t.msg;
      toast(t.msg);
    };
    const lo = $('#logout');
    if (lo) lo.onclick = async () => {
      try {
        await Store.signOut();
        state.user = null;
        toast('已退出登录');
        await renderCurrent();
      } catch (e) { toast(errMsg(e)); }
    };
    const ga = $('#goAuth');
    if (ga) ga.onclick = () => showTab('home');
    $('#btnExport').onclick = doExport;
    $('#btnImport').onclick = () => $('#importFile').click();
    const fi = $('#importFile');
    if (fi) fi.onchange = () => { if (fi.files && fi.files[0]) doImport(fi.files[0]); fi.value = ''; };
    $('#btnClear').onclick = doClear;
  }

  async function doExport() {
    try {
      const data = await Store.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '我的打卡备份-' + todayStr() + '.json';
      a.click();
      URL.revokeObjectURL(a.href);
      toast('已导出备份');
    } catch (e) { toast(errMsg(e)); }
  }

  async function doImport(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object') throw new Error('文件格式不正确');
      const ok = await confirmModal('导入备份', '导入会<b>覆盖当前所有数据</b>，确定继续吗？');
      if (!ok) return;
      await Store.importAll(data);
      toast('导入成功');
      await renderCurrent();
    } catch (e) { toast(errMsg(e)); }
  }

  async function doClear() {
    const ok1 = await confirmModal('清空数据', '将删除当前模式下的<b>全部数据</b>，且无法恢复。确定吗？');
    if (!ok1) return;
    const ok2 = await confirmModal('再次确认', '真的要清空所有数据吗？建议先导出备份。');
    if (!ok2) return;
    try {
      await Store.clearAll();
      toast('已清空');
      await renderCurrent();
    } catch (e) { toast(errMsg(e)); }
  }

  /* ---------- 登录 / 配置提示 ---------- */
  function renderLogin() {
    main.innerHTML = '<div class="card login-card">' +
      '<div class="brand-lg">' + I('target') + ' 我的打卡</div>' +
      '<p class="muted center">云端模式需要登录后使用，手机和电脑登录同一个账号即可同步。</p>' +
      '<div class="seg" id="authSeg">' +
      '<button class="seg-btn active" data-auth="login">登录</button>' +
      '<button class="seg-btn" data-auth="register">注册</button>' +
      '</div>' +
      '<label>邮箱</label><input id="authEmail" type="email" placeholder="you@example.com" autocomplete="email">' +
      '<label>密码</label><input id="authPwd" type="password" placeholder="至少 6 位" autocomplete="current-password">' +
      '<p class="danger-text" id="authMsg"></p>' +
      '<button class="btn primary block" id="authSubmit">登录</button>' +
      '<p class="muted center" style="margin-top:10px">没有账号？点上面的「注册」。<br>注册后如果提示去邮箱验证，请按「使用说明.md」操作。</p>' +
      '<button class="btn ghost block" id="goCfgLogin">' + I('settings') + ' 重新配置云端设置</button>' +
      '<button class="btn ghost block" id="backLocal">← 先回体验模式</button>' +
      '</div>';
    let authMode = 'login';
    $$('#authSeg .seg-btn').forEach(b => {
      b.onclick = () => {
        authMode = b.dataset.auth;
        $$('#authSeg .seg-btn').forEach(x => x.classList.toggle('active', x === b));
        $('#authSubmit').textContent = authMode === 'login' ? '登录' : '注册';
        $('#authPwd').autocomplete = authMode === 'login' ? 'current-password' : 'new-password';
      };
    });
    $('#authSubmit').onclick = async () => {
      const email = $('#authEmail').value.trim();
      const pwd = $('#authPwd').value;
      const msg = $('#authMsg');
      if (!email || !pwd) { msg.textContent = '请填写邮箱和密码'; return; }
      msg.textContent = '';
      const btn = $('#authSubmit');
      btn.disabled = true;
      btn.textContent = '请稍候…';
      try {
        if (authMode === 'login') {
          const data = await Store.signIn(email, pwd);
          if (data && data.user) {
            state.user = data.user;
            toast('登录成功 🎉');
            await renderCurrent();
          }
        } else {
          const data = await Store.signUp(email, pwd);
          if (data && data.user && data.session) {
            state.user = data.user;
            toast('注册成功 🎉');
            await renderCurrent();
          } else {
            msg.textContent = '注册成功！请去邮箱点击确认链接后登录（或按使用说明关闭邮箱验证）。';
          }
        }
      } catch (e) { msg.textContent = authErr(e); }
      btn.disabled = false;
      btn.textContent = authMode === 'login' ? '登录' : '注册';
    };
    $('#backLocal').onclick = () => {
      Store.setMode('local');
      state.user = null;
      updateModeBadge();
      renderCurrent();
    };
    $('#goCfgLogin').onclick = () => {
      state.tab = 'settings';
      renderCurrent();
    };
  }

  function renderSetupPrompt() {
    main.innerHTML = '<div class="card login-card">' +
      '<div class="brand-lg">' + I('settings') + ' 云端模式还没配置好</div>' +
      '<p class="muted">需要先填写 Supabase 项目地址和密钥。按「使用说明.md」第 2 步操作，几分钟就能完成。</p>' +
      '<button class="btn primary block" id="goCfg">去设置</button>' +
      '<button class="btn ghost block" id="backLocal2">← 先回体验模式</button>' +
      '</div>';
    $('#goCfg').onclick = () => { state.tab = 'settings'; renderCurrent(); };
    $('#backLocal2').onclick = () => {
      Store.setMode('local');
      state.user = null;
      updateModeBadge();
      renderCurrent();
    };
  }

  /* ---------- 全局点击（事件委托） ---------- */
  main.addEventListener('click', async ev => {
    const chip = ev.target.closest('[data-date]');
    if (chip) { state.date = chip.dataset.date; await renderCurrent(); return; }

    const manage = ev.target.closest('[data-manage-goals]');
    if (manage) { await openManageGoals(); return; }

    const addRec = ev.target.closest('[data-add-rec]');
    if (addRec) { await openRecordModal(addRec.dataset.addRec); return; }

    const delRec = ev.target.closest('[data-del-rec]');
    if (delRec) {
      try { await Store.deleteRecord(delRec.dataset.delRec); toast('已删除'); await renderCurrent(); }
      catch (e) { toast(errMsg(e)); }
      return;
    }

    const toggleCustom = ev.target.closest('[data-toggle-custom]');
    if (toggleCustom) {
      const row = toggleCustom.closest('.task');
      const turningOn = row ? !row.classList.contains('done') : true;
      if (row) {
        row.classList.toggle('done', turningOn);
        toggleCustom.classList.toggle('on', turningOn);
        toggleCustom.innerHTML = turningOn ? I('check') : '';
      }
      try { await Store.toggleCustomTask(toggleCustom.dataset.toggleCustom, turningOn); await renderCurrent(); }
      catch (e) {
        if (row) {
          row.classList.toggle('done', !turningOn);
          toggleCustom.classList.toggle('on', !turningOn);
          toggleCustom.innerHTML = !turningOn ? I('check') : '';
        }
        toast(errMsg(e));
      }
      return;
    }

    const delCustom = ev.target.closest('[data-del-custom]');
    if (delCustom) {
      const ok = await confirmModal('删除自填目标', '确定删除这条吗？');
      if (!ok) return;
      try { await Store.deleteCustomTask(delCustom.dataset.delCustom); toast('已删除'); await renderCurrent(); }
      catch (e) { toast(errMsg(e)); }
      return;
    }

    const toggleTemp = ev.target.closest('[data-toggle-temp]');
    if (toggleTemp) {
      const row = toggleTemp.closest('.task');
      const turningOn = row ? !row.classList.contains('done') : true;
      if (row) {
        row.classList.toggle('done', turningOn);
        toggleTemp.classList.toggle('on', turningOn);
        toggleTemp.innerHTML = turningOn ? I('check') : '';
      }
      try { await Store.toggleTempTask(toggleTemp.dataset.toggleTemp, turningOn); await renderCurrent(); }
      catch (e) {
        if (row) {
          row.classList.toggle('done', !turningOn);
          toggleTemp.classList.toggle('on', !turningOn);
          toggleTemp.innerHTML = !turningOn ? I('check') : '';
        }
        toast(errMsg(e));
      }
      return;
    }

    const delTemp = ev.target.closest('[data-del-temp]');
    if (delTemp) {
      try { await Store.deleteTempTask(delTemp.dataset.delTemp); toast('已删除'); await renderCurrent(); }
      catch (e) { toast(errMsg(e)); }
      return;
    }

    const newLong = ev.target.closest('#newLong');
    if (newLong) { await openLongForm(); return; }

    const addProgress = ev.target.closest('[data-add-progress]');
    if (addProgress) { await openProgressModal(addProgress.dataset.addProgress); return; }

    const toggleProg = ev.target.closest('[data-toggle-progress]');
    if (toggleProg) {
      const list = main.querySelector('[data-proglist="' + toggleProg.dataset.toggleProgress + '"]');
      if (list) list.classList.toggle('hidden');
      return;
    }

    const editLong = ev.target.closest('[data-edit-long]');
    if (editLong) { await openLongForm(editLong.dataset.editLong); return; }

    const delLong = ev.target.closest('[data-del-long]');
    if (delLong) {
      const ok = await confirmModal('删除长期目标', '会同时删除它的所有进展记录，确定吗？');
      if (!ok) return;
      try { await Store.deleteLongGoal(delLong.dataset.delLong); toast('已删除'); await renderCurrent(); }
      catch (e) { toast(errMsg(e)); }
      return;
    }

    const delProgress = ev.target.closest('[data-del-progress]');
    if (delProgress) {
      try { await Store.deleteLongProgress(delProgress.dataset.delProgress); toast('已删除'); await renderCurrent(); }
      catch (e) { toast(errMsg(e)); }
      return;
    }

    const statTab = ev.target.closest('[data-stat-tab]');
    if (statTab) { state.statTab = statTab.dataset.statTab; await renderCurrent(); return; }

    const mprev = ev.target.closest('[data-mprev]');
    if (mprev) {
      state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() - 1, 1);
      await renderCurrent();
      return;
    }
    const mnext = ev.target.closest('[data-mnext]');
    if (mnext) {
      state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() + 1, 1);
      await renderCurrent();
      return;
    }
    const mnow = ev.target.closest('[data-mnow]');
    if (mnow) {
      state.monthCursor = new Date();
      await renderCurrent();
      return;
    }
  });

  init();
})();
