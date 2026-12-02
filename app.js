// Bloom: a Pomodoro study timer with tasks, streaks and a plant that grows as you study.
// Everything is saved in localStorage, so it works offline and needs no account.
{
  const $ = id => document.getElementById(id);
  const KEY = 'bloom-study-v1';
  const MODES = { focus: 'Time to focus', short: 'Short break', long: 'Long break' };
  const BREAKS = { short: 5, long: 15 };
  const STAGES = [
    { name: 'Seed', xp: 0 }, { name: 'Sprout', xp: 50 }, { name: 'Sapling', xp: 150 },
    { name: 'First bloom', xp: 350 }, { name: 'Full bloom', xp: 700 },
  ];
  const CIRC = 2 * Math.PI * 96;

  // ---------- state ----------
  const blank = { focusLen: 25, tasks: [], selected: null, log: {}, sessions: {}, xp: 0, best: 0, done: 0 };
  let S = load();
  let mode = 'focus', total = S.focusLen * 60, left = total, endAt = null, tick = null;

  function load() {
    try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...blank }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }

  const dayKey = (d = new Date()) => {
    const z = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const today = () => dayKey();

  // ---------- timer ----------
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  function drawTimer() {
    $('time').textContent = fmt(left);
    $('label').textContent = endAt ? MODES[mode] : (left === total ? MODES[mode] : 'Paused');
    $('prog').style.strokeDasharray = CIRC;
    $('prog').style.strokeDashoffset = CIRC * (1 - left / total);
    $('startBtn').textContent = endAt ? 'Pause' : (left === total ? 'Start' : 'Resume');
    document.title = endAt ? `${fmt(left)} · ${mode === 'focus' ? 'Focus' : 'Break'}` : 'Bloom · study timer & streaks';
    document.querySelector('.timer').classList.toggle('break', mode !== 'focus');
    document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  }

  function setMode(m) {
    stop();
    mode = m;
    total = (m === 'focus' ? S.focusLen : BREAKS[m]) * 60;
    left = total;
    drawTimer(); drawPet();
  }

  function start() {
    endAt = Date.now() + left * 1000;   // use a target time so the timer stays right in background tabs
    tick = setInterval(step, 250);
    drawTimer(); drawPet();
  }
  function stop() { clearInterval(tick); tick = null; endAt = null; }

  function step() {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    if (left === 0) { stop(); finish(); return; }
    drawTimer();
  }

  function finish() {
    chime();
    if (mode === 'focus') {
      const mins = Math.round(total / 60), d = today();
      S.log[d] = (S.log[d] || 0) + mins;
      S.sessions[d] = (S.sessions[d] || 0) + 1;
      S.xp += mins;
      S.done += 1;
      const t = S.tasks.find(t => t.id === S.selected);
      if (t) t.poms += 1;
      S.best = Math.max(S.best, streak());
      save();
      cheer(`Nice! +${mins} XP. Your plant grew a little. Take a breather.`);
      setMode(S.done % 4 === 0 ? 'long' : 'short');
    } else {
      cheer('Break over. Ready for another round?');
      setMode('focus');
    }
    drawAll();
  }

  function chime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [660, 880, 990].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.18 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.4);
        o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.45);
      });
    } catch {}
  }

  // ---------- streak ----------
  function streak() {
    let n = 0; const d = new Date();
    if (!S.log[dayKey(d)]) d.setDate(d.getDate() - 1);   // today not studied yet: count up to yesterday
    while (S.log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- plant ----------
  function stageInfo() {
    let i = 0;
    while (i + 1 < STAGES.length && S.xp >= STAGES[i + 1].xp) i++;
    const next = STAGES[i + 1];
    return { i, name: STAGES[i].name, next, pct: next ? (S.xp - STAGES[i].xp) / (next.xp - STAGES[i].xp) * 100 : 100 };
  }

  const leaf = (x, y, r, s = 1) =>
    `<path d="M0 0 C6 -10 20 -12 28 -4 C20 4 6 6 0 0Z" fill="#6FB386" stroke="#3E8A5B" stroke-width="1.2" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
  const flower = (x, y, c) =>
    [0, 72, 144, 216, 288].map(r => `<ellipse cx="${x}" cy="${y - 7}" rx="5" ry="8" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('') +
    `<circle cx="${x}" cy="${y}" r="4.5" fill="#F7C873"/>`;

  function drawPet() {
    const st = stageInfo();
    $('stage').textContent = st.name;
    $('xpBar').style.width = st.pct + '%';
    $('xpText').textContent = st.next ? `${S.xp} / ${st.next.xp} XP to ${st.next.name.toLowerCase()}` : `${S.xp} XP · fully grown`;

    // The stem gets taller with each stage, then leaves and flowers appear
    const studied = !!S.log[today()];
    const h = [8, 34, 60, 78, 90][st.i];
    const top = 114 - h;
    const droop = studied || st.i === 0 ? 0 : 8;   // wilts a little until you study today
    let g = `<path d="M80 114 Q${80 + droop} ${114 - h / 2} ${80 + droop} ${top}" fill="none" stroke="#3E8A5B" stroke-width="4" stroke-linecap="round"/>`;
    if (st.i === 0) g += `<ellipse cx="80" cy="110" rx="6" ry="4" fill="#8A5A3C"/>`;
    if (st.i >= 1) g += leaf(80 + droop, top + 6, -40, .8) + leaf(80 + droop, top + 6, 220, .8);
    if (st.i >= 2) g += leaf(80, 96, -20) + leaf(80, 90, 200);
    if (st.i >= 3) g += flower(80 + droop, top, '#F29CA3');
    if (st.i >= 4) g += leaf(80, 72, -30, .9) + flower(56, 74, '#F6B48A') + flower(104, 80, '#C9A7E8') +
      `<path d="M80 92 Q66 86 56 74 M80 96 Q94 90 104 80" fill="none" stroke="#3E8A5B" stroke-width="3"/>`;
    $('growth').innerHTML = g;

    if (!$('say').dataset.lock) {
      $('say').textContent = endAt && mode === 'focus' ? 'Growing quietly while you focus.'
        : studied ? `${S.log[today()]} min studied today. Your plant is happy.`
        : S.xp ? 'Your plant is a little thirsty. One session will water it.'
        : 'Plant a seed: start your first session.';
    }
  }

  function cheer(msg) {
    const p = document.querySelector('.pet');
    p.classList.remove('cheer'); void p.offsetWidth; p.classList.add('cheer');
    $('say').textContent = msg; $('say').dataset.lock = 1;
    setTimeout(() => { delete $('say').dataset.lock; drawPet(); }, 6000);
  }

  // ---------- tasks ----------
  function drawTasks() {
    const ul = $('taskList');
    ul.innerHTML = '';
    S.tasks.forEach(t => {
      const li = document.createElement('li');
      li.className = (t.done ? 'done ' : '') + (t.id === S.selected ? 'sel' : '');
      const cb = Object.assign(document.createElement('input'), { type: 'checkbox', checked: t.done });
      cb.setAttribute('aria-label', 'Mark done');
      cb.onchange = () => { t.done = cb.checked; if (t.done && S.selected === t.id) S.selected = null; save(); drawAll(); };
      const txt = Object.assign(document.createElement('span'), { className: 'txt', textContent: t.text, tabIndex: 0 });
      const pick = () => { S.selected = S.selected === t.id ? null : t.id; save(); drawAll(); };
      txt.onclick = pick; txt.onkeydown = e => { if (e.key === 'Enter') pick(); };
      const pom = Object.assign(document.createElement('span'), { className: 'pom', textContent: t.poms ? `${t.poms} session${t.poms > 1 ? 's' : ''}` : '' });
      const del = Object.assign(document.createElement('button'), { className: 'del', textContent: '×', title: 'Delete task' });
      del.setAttribute('aria-label', 'Delete task');
      del.onclick = () => { S.tasks = S.tasks.filter(x => x !== t); if (S.selected === t.id) S.selected = null; save(); drawAll(); };
      li.append(cb, txt, pom, del);
      ul.append(li);
    });
    $('emptyTasks').hidden = S.tasks.length > 0;
    const sel = S.tasks.find(t => t.id === S.selected);
    const cur = $('current');
    cur.textContent = '';
    if (sel) { cur.append('Focusing on: '); cur.append(Object.assign(document.createElement('b'), { textContent: sel.text })); }
    else cur.textContent = 'No task picked. Click a task to focus on it.';
  }

  // ---------- stats ----------
  function drawStats() {
    const d = today();
    $('todayMin').textContent = S.log[d] || 0;
    $('todaySess').textContent = S.sessions[d] || 0;
    const s = streak();
    $('streakNum').textContent = s;
    $('bestStreak').textContent = Math.max(S.best, s);

    // 5-week calendar, Monday first, ending this week
    const cal = $('cal'); cal.innerHTML = '';
    const end = new Date(); end.setDate(end.getDate() + (7 - ((end.getDay() + 6) % 7) - 1));
    const startD = new Date(end); startD.setDate(end.getDate() - 34);
    for (let i = 0; i < 35; i++) {
      const day = new Date(startD); day.setDate(startD.getDate() + i);
      const k = dayKey(day), m = S.log[k] || 0;
      const c = document.createElement('i');
      c.className = (m >= 90 ? 'l3' : m >= 45 ? 'l2' : m > 0 ? 'l1' : '') + (k === d ? ' t' : '');
      c.title = `${day.toDateString()}: ${m} min`;
      cal.append(c);
    }
  }

  function drawAll() { drawTimer(); drawPet(); drawTasks(); drawStats(); }

  // ---------- events ----------
  $('startBtn').onclick = () => (endAt ? (stop(), drawTimer(), drawPet()) : start());
  $('resetBtn').onclick = () => setMode(mode);
  $('skipBtn').onclick = () => setMode(mode === 'focus' ? 'short' : 'focus');
  document.querySelectorAll('.mode').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  document.querySelectorAll('.chip').forEach(c => {
    c.classList.toggle('on', +c.dataset.len === S.focusLen);
    c.onclick = () => {
      S.focusLen = +c.dataset.len; save();
      document.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c));
      if (mode === 'focus') setMode('focus');
    };
  });
  $('taskForm').onsubmit = e => {
    e.preventDefault();
    const v = $('taskIn').value.trim();
    if (!v) return;
    const t = { id: Date.now(), text: v, done: false, poms: 0 };
    S.tasks.push(t);
    if (!S.selected) S.selected = t.id;
    $('taskIn').value = '';
    save(); drawAll();
  };
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !/INPUT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $('startBtn').click(); }
  });

  setMode('focus');
  drawAll();
}
