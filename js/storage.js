/* =========================================================
 * 数据层：两种模式
 *  - local  体验模式：数据保存在当前浏览器 (localStorage)
 *  - cloud  云端模式：数据保存在 Supabase，可跨设备同步
 * ========================================================= */
const Store = (() => {
  'use strict';

  const MODE_KEY = 'daka_mode_v1';
  const CFG_KEY  = 'daka_cloud_cfg_v1';
  const LS_KEY   = 'daka_local_data_v1';
  const SEQ_KEY  = 'daka_local_seq_v1';
  const NIL      = '00000000-0000-0000-0000-000000000000';

  let mode = localStorage.getItem(MODE_KEY) || 'local';
  let cfg = null;
  let supabase = null;
  try { cfg = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); } catch (e) { cfg = null; }

  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

  function getDefaults() {
    const d = window.CLOUD_DEFAULTS;
    if (!d || !d.url || !d.key) return null;
    const url = String(d.url).trim();
    const key = String(d.key).trim();
    if (url.indexOf('https://') !== 0) return null;
    if (key.indexOf('eyJ') !== 0 && key.indexOf('sb_publishable_') !== 0) return null;
    if (url.length < 20 || key.length < 20) return null;
    return { url, key };
  }

  /* ---------- 模式 / 配置 ---------- */
  function getMode() { return mode; }
  function setMode(m) { mode = m; localStorage.setItem(MODE_KEY, m); }
  function getConfig() {
    if (cfg && cfg.url && cfg.key) return cfg;
    return getDefaults();
  }
  function setConfig(c) { cfg = c; localStorage.setItem(CFG_KEY, JSON.stringify(c)); }
  function isCloudReady() {
    const c = getConfig();
    return mode === 'cloud' && !!(c && c.url && c.key);
  }
  function getClient() { return supabase; }

  async function initCloud() {
    if (!isCloudReady()) return { ok: false, msg: '请先在设置中填写云端配置' };
    try {
      const c = getConfig();
      const url = c.url.replace(/\/+$/, '');
      const key = c.key;
      supabase = window.supabase.createClient(url, key);
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return { ok: true, session: data.session };
    } catch (e) {
      return { ok: false, msg: e && e.message ? e.message : '连接失败，请检查配置和网络' };
    }
  }

  async function testConnection() {
    if (!supabase) return { ok: false, msg: '请先保存配置' };
    try {
      const { error } = await supabase.from('daily_fixed_goals').select('id', { head: true, count: 'exact' });
      if (error) {
        const m = error.message || '';
        if (/does not exist|relation/i.test(m)) {
          return { ok: false, msg: '连接成功，但数据库还没建表：请在 Supabase 的 SQL Editor 中运行 supabase_setup.sql' };
        }
        if (/permission|policy/i.test(m)) {
          return { ok: false, msg: '连接成功，但权限未配置：请确认运行过 supabase_setup.sql' };
        }
        return { ok: false, msg: m };
      }
      return { ok: true, msg: '连接成功！' };
    } catch (e) {
      return { ok: false, msg: e && e.message ? e.message : '连接失败' };
    }
  }

  /* ---------- 本地数据基础 ---------- */
  function emptyDB() {
    return { fixedGoals: [], records: [], custom: [], longGoals: [], longProgress: [], tempTasks: [] };
  }
  function loadDB() {
    try {
      const db = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      return db && typeof db === 'object' ? Object.assign(emptyDB(), db) : emptyDB();
    } catch (e) { return emptyDB(); }
  }
  function saveDB(db) { localStorage.setItem(LS_KEY, JSON.stringify(db)); }
  function nextId() {
    const n = (parseInt(localStorage.getItem(SEQ_KEY) || '0', 10) || 0) + 1;
    localStorage.setItem(SEQ_KEY, String(n));
    return 'l' + n;
  }
  function now() { return new Date().toISOString(); }

  /* ---------- 每日固定目标 ---------- */
  async function getFixedGoals() {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_fixed_goals')
        .select('id,name,unit,daily_target,sort_order').order('sort_order').order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, name: r.name, unit: r.unit || '', target: num(r.daily_target), sort: r.sort_order || 0 }));
    }
    const db = loadDB();
    return db.fixedGoals.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
  }

  async function addFixedGoal(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_fixed_goals')
        .insert({ name: p.name, unit: p.unit || '', daily_target: num(p.target) }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, name: r.name, unit: r.unit || '', target: num(r.daily_target), sort: r.sort_order || 0 } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), name: p.name, unit: p.unit || '', target: num(p.target), sort: db.fixedGoals.length };
    db.fixedGoals.push(item);
    saveDB(db);
    return item;
  }

  async function updateFixedGoal(id, patch) {
    if (mode === 'cloud') {
      const cols = {};
      if ('name' in patch) cols.name = patch.name;
      if ('unit' in patch) cols.unit = patch.unit || '';
      if ('target' in patch) cols.daily_target = num(patch.target);
      const { error } = await supabase.from('daily_fixed_goals').update(cols).eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    const it = db.fixedGoals.find(x => x.id === id);
    if (it) Object.assign(it, patch);
    saveDB(db);
  }

  async function deleteFixedGoal(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('daily_fixed_goals').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.fixedGoals = db.fixedGoals.filter(x => x.id !== id);
    db.records = db.records.filter(r => r.goal_id !== id);
    saveDB(db);
  }

  /* ---------- 固定目标打卡记录 ---------- */
  async function getRecords(date) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_fixed_records')
        .select('id,goal_id,date,amount,note,created_at').eq('date', date).order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, goal_id: r.goal_id, date: r.date, amount: num(r.amount), note: r.note || '', created_at: r.created_at }));
    }
    return loadDB().records.filter(r => r.date === date);
  }

  async function getRecordsBetween(start, end) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_fixed_records')
        .select('id,goal_id,date,amount,note,created_at').gte('date', start).lte('date', end).order('date');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, goal_id: r.goal_id, date: r.date, amount: num(r.amount), note: r.note || '', created_at: r.created_at }));
    }
    return loadDB().records.filter(r => r.date >= start && r.date <= end);
  }

  async function addRecord(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_fixed_records')
        .insert({ goal_id: p.goal_id, date: p.date, amount: num(p.amount), note: p.note || '' }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, goal_id: r.goal_id, date: r.date, amount: num(r.amount), note: r.note || '', created_at: r.created_at } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), goal_id: p.goal_id, date: p.date, amount: num(p.amount), note: p.note || '', created_at: now() };
    db.records.push(item);
    saveDB(db);
    return item;
  }

  async function deleteRecord(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('daily_fixed_records').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.records = db.records.filter(r => r.id !== id);
    saveDB(db);
  }

  /* ---------- 当天自填目标 ---------- */
  async function getCustomTasks(date) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_custom_tasks')
        .select('id,date,title,done,sort_order').eq('date', date).order('sort_order').order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, date: r.date, title: r.title, done: !!r.done, sort: r.sort_order || 0 }));
    }
    return loadDB().custom.filter(c => c.date === date);
  }

  async function getCustomBetween(start, end) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_custom_tasks')
        .select('id,date,title,done').gte('date', start).lte('date', end);
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, date: r.date, title: r.title, done: !!r.done }));
    }
    return loadDB().custom.filter(c => c.date >= start && c.date <= end);
  }

  async function addCustomTask(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('daily_custom_tasks')
        .insert({ date: p.date, title: p.title }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, date: r.date, title: r.title, done: !!r.done } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), date: p.date, title: p.title, done: false, sort: db.custom.length, created_at: now() };
    db.custom.push(item);
    saveDB(db);
    return item;
  }

  async function toggleCustomTask(id, done) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('daily_custom_tasks').update({ done: !!done }).eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    const it = db.custom.find(c => c.id === id);
    if (it) it.done = !!done;
    saveDB(db);
  }

  async function deleteCustomTask(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('daily_custom_tasks').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.custom = db.custom.filter(c => c.id !== id);
    saveDB(db);
  }

  /* ---------- 长期目标 ---------- */
  async function getLongGoals() {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('long_term_goals')
        .select('id,title,target_value,unit,deadline,sort_order,done').order('sort_order').order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, title: r.title, target: num(r.target_value), unit: r.unit || '', deadline: r.deadline || '', sort: r.sort_order || 0, done: !!r.done }));
    }
    return loadDB().longGoals.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
  }

  async function addLongGoal(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('long_term_goals')
        .insert({ title: p.title, target_value: num(p.target), unit: p.unit || '', deadline: p.deadline || null }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, title: r.title, target: num(r.target_value), unit: r.unit || '', deadline: r.deadline || '' } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), title: p.title, target: num(p.target), unit: p.unit || '', deadline: p.deadline || '', sort: db.longGoals.length, done: false, created_at: now() };
    db.longGoals.push(item);
    saveDB(db);
    return item;
  }

  async function updateLongGoal(id, patch) {
    if (mode === 'cloud') {
      const cols = {};
      if ('title' in patch) cols.title = patch.title;
      if ('target' in patch) cols.target_value = num(patch.target);
      if ('unit' in patch) cols.unit = patch.unit || '';
      if ('deadline' in patch) cols.deadline = patch.deadline || null;
      if ('done' in patch) cols.done = !!patch.done;
      const { error } = await supabase.from('long_term_goals').update(cols).eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    const it = db.longGoals.find(x => x.id === id);
    if (it) Object.assign(it, patch);
    saveDB(db);
  }

  async function deleteLongGoal(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('long_term_goals').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.longGoals = db.longGoals.filter(x => x.id !== id);
    db.longProgress = db.longProgress.filter(p => p.goal_id !== id);
    saveDB(db);
  }

  async function getLongProgress(goalId) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('long_term_progress')
        .select('id,goal_id,amount,note,created_at').eq('goal_id', goalId).order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, goal_id: r.goal_id, amount: num(r.amount), note: r.note || '', created_at: r.created_at }));
    }
    return loadDB().longProgress.filter(p => p.goal_id === goalId);
  }

  async function addLongProgress(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('long_term_progress')
        .insert({ goal_id: p.goal_id, amount: num(p.amount), note: p.note || '' }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, goal_id: r.goal_id, amount: num(r.amount), note: r.note || '', created_at: r.created_at } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), goal_id: p.goal_id, amount: num(p.amount), note: p.note || '', created_at: now() };
    db.longProgress.push(item);
    saveDB(db);
    return item;
  }

  async function deleteLongProgress(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('long_term_progress').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.longProgress = db.longProgress.filter(p => p.id !== id);
    saveDB(db);
  }

  /* ---------- 临时任务 ---------- */
  async function getTempTasks() {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('temp_tasks')
        .select('id,title,done,created_at').order('created_at');
      if (error) throw error;
      return (data || []).map(r => ({ id: r.id, title: r.title, done: !!r.done, created_at: r.created_at }));
    }
    return loadDB().tempTasks.slice();
  }

  async function addTempTask(p) {
    if (mode === 'cloud') {
      const { data, error } = await supabase.from('temp_tasks')
        .insert({ title: p.title }).select();
      if (error) throw error;
      const r = data && data[0];
      return r ? { id: r.id, title: r.title, done: !!r.done, created_at: r.created_at } : null;
    }
    const db = loadDB();
    const item = { id: nextId(), title: p.title, done: false, created_at: now() };
    db.tempTasks.push(item);
    saveDB(db);
    return item;
  }

  async function toggleTempTask(id, done) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('temp_tasks').update({ done: !!done }).eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    const it = db.tempTasks.find(t => t.id === id);
    if (it) it.done = !!done;
    saveDB(db);
  }

  async function deleteTempTask(id) {
    if (mode === 'cloud') {
      const { error } = await supabase.from('temp_tasks').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const db = loadDB();
    db.tempTasks = db.tempTasks.filter(t => t.id !== id);
    saveDB(db);
  }

  /* ---------- 认证（云端） ---------- */
  async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }
  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
  async function getUser() {
    const { data } = await supabase.auth.getSession();
    return data && data.session ? data.session.user : null;
  }
  function onAuth(cb) {
    supabase.auth.onAuthStateChange((_ev, session) => cb(session ? session.user : null));
  }

  /* ---------- 备份 / 导入 / 清空 ---------- */
  async function exportAll() {
    if (mode === 'cloud') {
      const t = supabase;
      const [g, r, c, l, lp, tmp] = await Promise.all([
        t.from('daily_fixed_goals').select('*').order('sort_order'),
        t.from('daily_fixed_records').select('*').order('created_at'),
        t.from('daily_custom_tasks').select('*').order('created_at'),
        t.from('long_term_goals').select('*').order('created_at'),
        t.from('long_term_progress').select('*').order('created_at'),
        t.from('temp_tasks').select('*').order('created_at'),
      ]);
      for (const q of [g, r, c, l, lp, tmp]) if (q.error) throw q.error;
      return {
        fixedGoals: g.data || [], records: r.data || [], custom: c.data || [],
        longGoals: l.data || [], longProgress: lp.data || [], tempTasks: tmp.data || []
      };
    }
    return loadDB();
  }

  async function importAll(data) {
    const fixedGoals = Array.isArray(data.fixedGoals) ? data.fixedGoals : [];
    const records = Array.isArray(data.records) ? data.records : [];
    const custom = Array.isArray(data.custom) ? data.custom : [];
    const longGoals = Array.isArray(data.longGoals) ? data.longGoals : [];
    const longProgress = Array.isArray(data.longProgress) ? data.longProgress : [];
    const tempTasks = Array.isArray(data.tempTasks) ? data.tempTasks : [];
    const strip = rows => rows.map(({ user_id, ...rest }) => rest);

    if (mode === 'cloud') {
      const t = supabase;
      await Promise.all([
        t.from('daily_fixed_records').delete().neq('id', NIL),
        t.from('daily_custom_tasks').delete().neq('id', NIL),
        t.from('long_term_progress').delete().neq('id', NIL),
        t.from('long_term_goals').delete().neq('id', NIL),
        t.from('temp_tasks').delete().neq('id', NIL),
        t.from('daily_fixed_goals').delete().neq('id', NIL),
      ]);
      await Promise.all([
        t.from('daily_fixed_goals').insert(strip(fixedGoals)),
        t.from('daily_fixed_records').insert(strip(records)),
        t.from('daily_custom_tasks').insert(strip(custom)),
        t.from('long_term_goals').insert(strip(longGoals)),
        t.from('long_term_progress').insert(strip(longProgress)),
        t.from('temp_tasks').insert(strip(tempTasks)),
      ]);
      return;
    }
    saveDB({ fixedGoals, records, custom, longGoals, longProgress, tempTasks });
  }

  async function clearAll() {
    if (mode === 'cloud') {
      const t = supabase;
      await Promise.all([
        t.from('daily_fixed_records').delete().neq('id', NIL),
        t.from('daily_custom_tasks').delete().neq('id', NIL),
        t.from('long_term_progress').delete().neq('id', NIL),
        t.from('long_term_goals').delete().neq('id', NIL),
        t.from('temp_tasks').delete().neq('id', NIL),
        t.from('daily_fixed_goals').delete().neq('id', NIL),
      ]);
      return;
    }
    localStorage.removeItem(LS_KEY);
  }

  return {
    getMode, setMode, getConfig, setConfig, isCloudReady, getClient, initCloud, testConnection,
    getFixedGoals, addFixedGoal, updateFixedGoal, deleteFixedGoal,
    getRecords, getRecordsBetween, addRecord, deleteRecord,
    getCustomTasks, getCustomBetween, addCustomTask, toggleCustomTask, deleteCustomTask,
    getLongGoals, addLongGoal, updateLongGoal, deleteLongGoal,
    getLongProgress, addLongProgress, deleteLongProgress,
    getTempTasks, addTempTask, toggleTempTask, deleteTempTask,
    signUp, signIn, signOut, getUser, onAuth,
    exportAll, importAll, clearAll
  };
})();
