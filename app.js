/* lesson page: D = lesson data set by the page */
const $ = s => document.querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const en = LS.get('nh_lang', 'en') === 'en';
const L = (e, v) => en ? e : v, T = p => en ? p[0] : p[1];
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function btn(text, fn, cls) { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }
const RB = /\{([^|}]+)\|([^}]+)\}/g;
const plain = s => s.replace(RB, '$1'), kana = s => s.replace(RB, '$2');
const ruby = s => s.replace(RB, '<ruby class="k">$1<rt>$2</rt></ruby>');
const mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
function seeded(a, n) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { n = (n * 9301 + 49297) % 233280; const j = Math.floor(n / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- sound ---------- */
const player = new Audio();
let speakOn = LS.get('nh_speak', false), slow = false, voice = LS.get('nh_voice', 'f'), timed = null, run = 0;
function play(text, rate) {
  return new Promise(done => {
    const s = D.audio[plain(text)];
    if (!s) return done();
    stopPassage();
    player.src = s; player.playbackRate = rate || (slow ? .75 : 1);
    player.onended = done; player.onerror = done; player.play().catch(done);
  });
}
const ear = text => btn('🔊', () => { run++; play(text); });
/* a Japanese line: speaks when clicked while the speaker switch is on */
function ja(text, cls) { const d = el('span', 'ja say ' + (cls || ''), ruby(text)); d.dataset.say = plain(text); return d; }
function line(jp, tr, noEar) {
  const r = el('div', 'sline'), t = el('div', 't');
  t.append(ja(jp)); if (tr) t.append(el('div', 'vi', tr));
  if (!noEar) r.append(ear(jp)); r.append(t); return r;
}
document.addEventListener('click', e => {
  const k = e.target.closest('.k'); if (k) k.classList.toggle('show');
  const s = e.target.closest('.say');
  if (s && speakOn && !e.target.closest('button,input,select,a') && getSelection().isCollapsed) play(s.dataset.say);
});

/* ---------- header ---------- */
document.documentElement.lang = en ? 'en' : 'vi';
document.title = T(D.title) + ' · にほんご';
const head = $('header'), top1 = el('div', 'top'), nav = el('nav'), tools = el('div', 'bar');
tools.id = 'tools'; tools.hidden = true;
top1.innerHTML = '<a class="back" href="./" aria-label="Back">‹</a><h1>' + ruby(D.jtitle) + '<span class="long"> · ' + T(D.title) + '</span></h1>';
const spk = btn('🔊', () => { speakOn = !speakOn; LS.set('nh_speak', speakOn); spk.classList.toggle('on', speakOn); if (!speakOn) { run++; player.pause(); stopPassage(); } }, speakOn ? 'on' : '');
spk.id = 'spk'; spk.title = L('Speaker: click words to hear them', 'Loa: bấm vào chữ để nghe');
const furi = btn('あ', () => furi.classList.toggle('on', document.body.classList.toggle('furi'))); furi.title = 'Hiragana';
top1.append(spk, furi, btn(en ? 'VI' : 'EN', () => { LS.set('nh_lang', en ? 'vi' : 'en'); location.reload(); }), btn('⚙', () => { tools.hidden = !tools.hidden; fit(); }));
head.append(top1, nav, tools);

const sel = (opts, val, fn) => { const s = el('select'); opts.forEach(([v, n]) => s.add(new Option(n, v))); s.value = val; s.onchange = () => fn(s.value); return s; };
tools.append(sel([['f', L('Female voice', 'Giọng nữ')], ['m', L('Male voice', 'Giọng nam')]], voice, v => { voice = v; LS.set('nh_voice', v); stopPassage(); timed = null; }));
const slowB = btn(L('Slow', 'Đọc chậm'), () => { slow = !slow; slowB.classList.toggle('on', slow); player.playbackRate = slow ? .75 : 1; if (timed) timed.playbackRate = slow ? .75 : 1; });
tools.append(slowB);
const PAPER = [['#ffffff', '#ffffff'], ['#f5efdc', '#fbf7ea'], ['#e3eedd', '#eff6eb'], ['#e3ecf2', '#eef4f8'], ['#e6e5e0', '#f0efeb']];
function paper(i) { document.documentElement.style.setProperty('--bg', PAPER[i][0]); document.documentElement.style.setProperty('--card', PAPER[i][1]); LS.set('nh_paper', i); $$('.th').forEach((b, k) => b.classList.toggle('on', k === i)); }
PAPER.forEach((p, i) => { const b = btn('', () => paper(i), 'th'); b.style.background = p[0]; tools.append(b); });
let colour = null;
['yellow', 'green', 'pink', 'blue'].forEach(c => {
  const b = btn('', () => { colour = colour === c ? null : c; $$('.sw').forEach(x => x.classList.toggle('on', x === b && !!colour)); }, 'sw hl-' + c);
  b.title = L('Highlighter', 'Bút tô'); tools.append(b);
});
document.addEventListener('mouseup', () => {
  const s = getSelection(); if (!colour || !s.rangeCount || s.isCollapsed) return;
  const m = el('span', 'hl-' + colour); try { s.getRangeAt(0).surroundContents(m); s.removeAllRanges(); } catch (e) {}
});
document.addEventListener('dblclick', e => { const m = e.target.closest('[class^="hl-"]:not(button)'); if (m) m.replaceWith(...m.childNodes); });
let size = LS.get('nh_size', 17);
function zoom(d) { size = Math.min(26, Math.max(14, size + d)); document.documentElement.style.setProperty('--fs', size + 'px'); LS.set('nh_size', size); }
tools.append(btn('A−', () => zoom(-1)), btn('A+', () => zoom(1)), sel([['-apple-system', 'System'], ['Arial', 'Arial'], ['Georgia', 'Georgia'], ['Verdana', 'Verdana'], ["'Times New Roman'", 'Times']], LS.get('nh_font', '-apple-system'), v => { document.documentElement.style.setProperty('--font', v); LS.set('nh_font', v); }));
document.documentElement.style.setProperty('--font', LS.get('nh_font', '-apple-system'));
paper(LS.get('nh_paper', 1)); zoom(0);

/* ---------- pages ---------- */
const main = $('main'), pages = [];
function page(name, ...panes) {
  const s = el('section'); const inners = panes.map(() => { const p = el('div', 'pane'), i = el('div', 'inner'); p.append(i); s.append(p); return i; });
  main.append(s);
  const n = pages.length, b = btn((n + 1) + '. ' + name, () => show(n));
  nav.append(b); pages.push(s);
  return inners;
}
function show(n) {
  run++; player.pause(); stopPassage();
  pages.forEach((s, i) => s.classList.toggle('on', i === n));
  $$('nav button').forEach((b, i) => b.classList.toggle('on', i === n));
  scrollTo(0, 0);
}
function fit() {}

/* ---------- questions: saved, checked, retried ---------- */
const KEY = 'nh_' + D.slug, saved = LS.get(KEY, { a: {}, w: [] });
let qn = 0;
function question(node, answer, show_) { node.dataset.q = qn++; node.dataset.answer = answer; node.dataset.show = show_; return node; }
const value = q => q.matches('input,select') ? q.value : ((q.querySelector('input:checked') || {}).value || '');
function radios(name, opts, answer, shown) {
  const box = el('div', 'opts');
  opts.forEach(([v, lab]) => { const l = el('label', 'opt', '<input type="radio" name="' + name + '" value="' + v + '"> ' + lab); box.append(l); });
  return question(box, answer, shown);
}
const norm = s => String(s).replace(/[\s。、．，.,!?！？「」]/g, '').toLowerCase();
function card(...kids) { const c = el('div', 'card'); c.append(...kids); return c; }
function para(html) { return el('div', '', html); }
function checkBar(box) {
  const bar = el('div', 'bar'), score = el('b'), retry = btn('', () => {
    $$('[data-q].no', box).forEach(q => { q.classList.remove('no'); if (q.matches('input,select')) q.value = ''; else $$('input', q).forEach(i => i.checked = false); unmark(q); });
    retry.hidden = true; score.textContent = ''; collect();
  });
  retry.hidden = true;
  const unmark = q => { q.classList.remove('ok', 'no'); const w = q.nextElementSibling; if (w && w.classList.contains('why')) w.remove(); };
  bar.append(btn(L('Check answers', 'Đáp án'), () => {
    let ok = 0, all = $$('[data-q]', box);
    all.forEach(q => {
      unmark(q);
      const good = q.dataset.answer.split('|').some(a => norm(a) === norm(value(q)));
      if (good) ok++;
      q.classList.add(good ? 'ok' : 'no');
      const w = el('span', 'why', good ? '✓' : '✗ ' + q.dataset.show); q.after(w);
    });
    score.textContent = ok + ' / ' + all.length;
    retry.hidden = ok === all.length; retry.textContent = L('Retry wrong', 'Làm lại câu sai') + ' (' + (all.length - ok) + ')';
  }, 'on'), retry, btn(L('Start again', 'Làm lại từ đầu'), () => {
    if (!confirm(L('Clear your answers on this page?', 'Xoá bài làm ở mục này?'))) return;
    $$('[data-q]', box).forEach(q => { unmark(q); if (q.matches('input,select')) q.value = ''; else $$('input', q).forEach(i => i.checked = false); });
    score.textContent = ''; retry.hidden = true; collect();
  }), score);
  return bar;
}
function collect() { saved.a = {}; $$('[data-q]').forEach(q => { const v = value(q); if (v) saved.a[q.dataset.q] = v; }); saved.w = $$('textarea').map(t => t.value); LS.set(KEY, saved); }
function restore() {
  $$('[data-q]').forEach(q => { const v = saved.a[q.dataset.q]; if (!v) return; if (q.matches('input,select')) q.value = v; else $$('input', q).forEach(i => i.checked = i.value === v); });
  $$('textarea').forEach((t, i) => t.value = saved.w[i] || '');
}

/* ---------- 1. reading ---------- */
const [left, right] = page(L('Reading', 'Bài đọc'), 1, 1);
const pas = el('div'); pas.id = 'pas';
const full = D.passage.map(p => plain(p[0])).join('');
const marks = [];
D.words.forEach((w, n) => { const s = plain(w.stem), at = full.indexOf(s); if (at >= 0) marks.push([at, at + s.length, n]); });
let at = 0;
D.passage.forEach((p, si) => {
  const al = el('span', 'al'); al.dataset.s = si;
  const unit = (text, html, cls) => {
    const m = marks.find(x => at >= x[0] && at < x[1]);
    const u = el('span', m ? 'v' : '', html); u.dataset.i = at; if (m) u.dataset.w = m[2];
    al.append(u); at += text.length;
  };
  let last = 0; const src = p[0];
  const chars = s => [...s].forEach(c => unit(c, c));
  src.replace(RB, (m, base, rt, pos) => { chars(src.slice(last, pos)); unit(base, '<ruby class="k">' + base + '<rt>' + rt + '</rt></ruby>'); last = pos + m.length; });
  chars(src.slice(last));
  pas.append(al);
});
function stopPassage() { if (timed) timed.pause(); $$('#pas .now').forEach(x => x.classList.remove('now')); }
function playFrom(index) {
  run++; player.pause();
  const rec = D.read[voice];
  if (!timed) { timed = new Audio(rec.src); timed.addEventListener('ended', stopPassage); timed.addEventListener('playing', follow); }
  let t = 0; rec.times.forEach(w => { if (w[1] <= index) t = w[0]; });
  timed.playbackRate = slow ? .75 : 1; timed.currentTime = t; timed.play();
}
function follow() {
  if (!timed || timed.paused) return;
  const times = D.read[voice].times; let k = -1;
  times.forEach((w, i) => { if (w[0] <= timed.currentTime + .05) k = i; });
  const a = k < 0 ? -1 : times[k][1], b = k + 1 < times.length ? times[k + 1][1] : 1e9;
  $$('#pas [data-i]').forEach(u => u.classList.toggle('now', k >= 0 && +u.dataset.i >= a && +u.dataset.i < b));
  requestAnimationFrame(follow);
}
pas.addEventListener('click', e => {
  const u = e.target.closest('[data-i]'); if (!u || !getSelection().isCollapsed) return;
  if (u.dataset.w !== undefined && !shown) {
    const n = u.dataset.w, group = $$('[data-w="' + n + '"]', pas), end = group[group.length - 1], old = end.nextElementSibling;
    if (old && old.classList.contains('mean')) old.remove(); else end.after(el('span', 'mean', '(' + T(D.words[n].tr) + ')'));
  }
  if (speakOn) playFrom(+u.dataset.i);
  if (shown) light(u.parentNode.dataset.s);
});
const listen = btn('▶ ' + L('Listen', 'Nghe'), () => { if (timed && !timed.paused) { stopPassage(); return; } playFrom(0); });
let shown = false;
const trBox = el('div'), qBox = el('div');
function light(n) { $$('.al.lit').forEach(x => x.classList.remove('lit')); $$('.al[data-s="' + n + '"]').forEach(x => x.classList.add('lit')); }
D.passage.forEach((p, i) => { const s = el('span', 'al', T([p[1], p[2]]) + ' '); s.dataset.s = i; s.onclick = () => light(i); trBox.append(s); });
const trWrap = card(el('h2', '', T(D.title)), trBox); trWrap.hidden = true;
const trB = btn(L('Translation', 'Dịch'), () => { shown = !shown; trWrap.hidden = !shown; qBox.hidden = shown && innerWidth > 800; trB.classList.toggle('on', shown); if (!shown) light(-1); });
const bar1 = el('div', 'bar'); bar1.append(listen, trB);
const img = el('img', 'photo'); img.src = D.photo; img.alt = D.title[0];
left.append(img, bar1, card(pas), el('div', 'mute', L('Tap a kanji for its reading; tap a marked word for its meaning. Speaker on: tap any word to read from there.', 'Bấm chữ Hán để xem cách đọc; bấm từ tô vàng để xem nghĩa. Bật loa: bấm chữ nào đọc từ đó.')));
right.append(trWrap, qBox);
qBox.append(el('h3', '', L('True, False or Not Given', 'Đúng, Sai hay Không nói đến')));
D.tf.forEach(([s, a], i) => {
  const c = card(para((i + 1) + '. '), radios('t' + i, ['T', 'F', 'N'].map((v, k) => [v, ['TRUE', 'FALSE', 'NOT GIVEN'][k]]), a, { T: 'TRUE', F: 'FALSE', N: 'NOT GIVEN' }[a]));
  c.firstChild.append(ja(s)); qBox.append(c);
});
qBox.append(el('h3', '', L('Choose the answer', 'Chọn đáp án')));
D.mcq.forEach((row, i) => {
  const opts = seeded(row.slice(1), i + 3), k = opts.indexOf(row[1]);
  const c = card(para((i + 6) + '. '), radios('c' + i, opts.map((o, n) => ['ABCD'[n], '<b>' + 'ABCD'[n] + '.</b> <span class="ja">' + ruby(o) + '</span>']), 'ABCD'[k], 'ABCD'[k]));
  c.firstChild.append(ja(row[0])); qBox.append(c);
});
qBox.append(checkBar(qBox));

/* ---------- 2. words ---------- */
const [wp] = page(L('Words', 'Từ vựng'), 1);
const learn = el('div'); wp.append(learn);
function wordList() {
  learn.innerHTML = '';
  const b = el('div', 'bar');
  b.append(btn(L('Listen and type', 'Nghe và gõ'), dictate, 'on'), btn(L('Flashcards', 'Thẻ ôn từ'), () => cards('meaning', mix(D.words), 0), 'on'));
  const done = btn('', () => { const d = LS.get('nh_done', {}); d[D.slug] = !d[D.slug]; LS.set('nh_done', d); paint(); });
  const paint = () => { const on = LS.get('nh_done', {})[D.slug]; done.textContent = on ? L('✓ Learned', '✓ Đã học') : L('Mark as learned', 'Đánh dấu đã học'); done.classList.toggle('on', !!on); };
  paint(); b.append(done); learn.append(b);
  D.words.forEach((w, n) => {
    const r = el('div', 'wr'), a = el('div', 'row2'), m = el('div', '', '<b>' + T(w.tr) + '</b>'), x = el('div');
    a.append(el('span', '', w.icon), ja(w.jp), ear(w.jp));
    w.ex.forEach(e => x.append(line(e.jp, T(e.tr))));
    r.append(a, m, x); learn.append(r);
  });
}
function cards(mode, queue, known) {
  learn.innerHTML = '';
  const h = el('div', 'bar');
  [['meaning', L('Meaning', 'Nhớ nghĩa')], ['listen', L('Listening', 'Nghe đoán')], ['type', L('Typing', 'Gõ từ')]].forEach(([m, n]) => h.append(btn(n, () => cards(m, mix(D.words), 0), m === mode ? 'on' : '')));
  h.append(btn('✕', wordList), el('span', 'mute', known + ' / ' + D.words.length)); learn.append(h);
  if (!queue.length) { learn.append(el('p', 'big', L('All words done 🎉', 'Xong hết các từ 🎉'))); return; }
  const w = queue[0], next = ok => { const q = queue.slice(1); if (!ok) q.splice(Math.min(3, q.length), 0, w); cards(mode, q, known + (ok ? 1 : 0)); };
  const c = card(); learn.append(c);
  if (mode === 'type') {
    const i = el('input'), out = el('div'); i.type = 'text'; let right_ = null;
    const go = () => {
      if (right_ !== null) return next(right_);
      right_ = [norm(plain(w.jp)), norm(w.kana)].includes(norm(i.value));
      out.innerHTML = '<p class="big ' + (right_ ? 'good' : 'miss') + '">' + ruby(w.jp) + ' (' + w.kana + ')</p>'; ok.textContent = L('Next ›', 'Tiếp theo ›'); play(w.jp);
    };
    const ok = btn(L('Check', 'Kiểm tra'), go, 'on'); i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
    c.append(el('p', 'big', w.icon + ' ' + T(w.tr)), i, ok, out); i.focus(); return;
  }
  const q = el('p', 'big', mode === 'listen' ? '🎧' : ruby(w.jp)), ans = el('div', '', '<p class="big">' + w.icon + ' ' + ruby(w.jp) + '<br>' + T(w.tr) + '</p>'); ans.hidden = true;
  const bar = el('div', 'bar');
  const see = btn(L('Show answer', 'Xem đáp án'), () => { ans.hidden = false; see.remove(); play(w.jp); bar.append(btn(L('Not yet', 'Chưa thuộc'), () => next(false)), btn(L('Got it', 'Thuộc rồi'), () => next(true), 'on')); });
  bar.append(ear(w.jp), see); c.append(q, ans, bar); if (mode === 'listen') play(w.jp);
}
function dictate() {
  const picks = mix(D.words).slice(0, 10);
  let queue = mix(picks.map(w => ({ w, t: w.jp, k: w.kana })).concat(picks.map(w => ({ w, t: w.ex[0].jp, k: kana(w.ex[0].jp), s: true }))));
  const total = queue.length; let done = 0;
  (function ask() {
    learn.innerHTML = '';
    const h = el('div', 'bar'); h.append(el('b', '', done + ' / ' + total), btn('✕', () => { player.pause(); wordList(); })); learn.append(h);
    if (!queue.length) { learn.append(el('p', 'big good', L('✓ All written', '✓ Đã viết xong')), btn(L('Next ten words', 'Làm lượt mới'), dictate, 'on')); return; }
    const q = queue[0], c = card(), b = el('div', 'bar'), i = el('input'), out = el('div');
    i.type = 'text'; i.style.width = '100%'; i.autocapitalize = 'off'; i.placeholder = q.s ? L('Type the sentence (kana or kanji)', 'Gõ cả câu (kana hoặc kanji)') : L('Type the word (kana or kanji)', 'Gõ từ (kana hoặc kanji)');
    const hold = btn(L('Pause / Continue', 'Tạm dừng / Nghe tiếp'), () => { if (player.paused) player.play(); else player.pause(); });
    b.append(btn('🔊', () => play(q.t)), btn(L('Slow', 'Nghe chậm'), () => play(q.t, .7)), hold);
    const skip = btn(L('Skip ›', 'Tiếp theo ›'), () => { queue.shift(); if (!q.again) { q.again = true; queue.push(q); } ask(); });
    const go = () => {
      if (i.disabled || !i.value.trim()) return;
      const ok = [norm(plain(q.t)), norm(q.k)].includes(norm(i.value));
      i.disabled = true; check.disabled = true; skip.remove(); queue.shift();
      if (ok) done++; else queue.push(q);
      out.innerHTML = '<p class="' + (ok ? 'good' : 'miss') + '">' + (ok ? '✓' : L('Not quite. It will come back.', 'Chưa đúng. Câu này sẽ quay lại.')) + '</p><p class="big ja">' + ruby(q.t) + '</p><p class="vi">' + (q.s ? T(q.w.ex[0].tr) : T(q.w.tr)) + '</p>';
      const nx = btn(L('Continue', 'Tiếp tục'), ask, 'on'); out.append(nx); nx.focus();
    };
    const check = btn(L('Check', 'Kiểm tra'), go, 'on'); i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } };
    const b2 = el('div', 'bar'); b2.append(check, skip);
    c.append(b, i, b2, out); learn.append(c); i.focus(); play(q.t);
  })();
}
wordList();

/* ---------- 3. exercises ---------- */
const [ex] = page(L('Exercises', 'Bài tập'), 1);
let num = 1;
ex.append(el('h3', '', L('Exercise 1 · Match the word with its meaning', 'Bài 1 · Nối từ với nghĩa')));
const two = el('div', 'two'); ex.append(two);
[D.words.slice(0, Math.ceil(D.words.length / 2)), D.words.slice(Math.ceil(D.words.length / 2))].forEach((part, p) => {
  const shownList = seeded(part, p + 11), letters = 'ABCDEFGHI';
  const c = card(para(shownList.map((w, k) => '<b>' + letters[k] + '.</b> ' + T(w.tr)).join(' &nbsp; ')));
  part.forEach(w => {
    const a = letters[shownList.indexOf(w)], s = el('select'); s.add(new Option('', ''));
    part.forEach((x, k) => s.add(new Option(letters[k], letters[k])));
    const d = el('div', 'row2'); d.append(el('b', '', num++ + '.'), ja(w.jp), question(s, a, a)); c.append(d);
  });
  two.append(c);
});
ex.append(el('h3', '', L('Exercise 2 · Choose the best word', 'Bài 2 · Chọn từ đúng')));
const two2 = el('div', 'two'); ex.append(two2);
const gapOf = w => w.ex[1].jp.match(/\[(.+?)\]/);
const rawEx = D.words.map(w => ({ w, form: w.ex[1].gap }));
seeded(rawEx, 5).slice(0, 10).forEach((r, i) => {
  const others = seeded(rawEx.filter(o => o.form !== r.form), i + 21).slice(0, 3).map(o => o.form);
  const opts = seeded(others.concat(r.form), i + 7), k = 'ABCD'[opts.indexOf(r.form)];
  const sentence = r.w.ex[1].jp.replace(r.form, '______');
  const c = card(para('<b>' + num++ + '.</b> <span class="ja">' + ruby(sentence) + '</span><div class="vi">' + T(r.w.ex[1].tr) + '</div>'),
    radios('m' + i, opts.map((o, n) => ['ABCD'[n], '<b>' + 'ABCD'[n] + '.</b> <span class="ja">' + ruby(o) + '</span>']), k, k + '. ' + plain(r.form)));
  two2.append(c);
});
const blanks = marks.filter(m => D.words[m[2]].stem === D.words[m[2]].jp).sort((a, b) => a[0] - b[0]);
ex.append(el('h3', '', L('Exercise 3 · Complete the passage (kana or kanji)', 'Bài 3 · Điền vào đoạn văn (kana hoặc kanji)')));
const gc = card(para('<b>' + seeded(blanks, 9).map(m => ruby(D.words[m[2]].jp)).join(' · ') + '</b>')), gp = el('div', 'ja');
const used = new Set();
D.passage.forEach(p => {
  let s = p[0]; const found = [];
  blanks.forEach(m => { const w = D.words[m[2]]; if (!used.has(m[2]) && s.includes(w.jp)) { used.add(m[2]); s = s.replace(w.jp, '\u0001' + found.length + '\u0001'); found.push(w); } });
  s.split('\u0001').forEach((bit, k) => {
    if (k % 2) { const w = found[+bit], i = el('input', 'gap'); i.type = 'text'; gp.append(el('b', '', '(' + num++ + ') '), question(i, plain(w.jp) + '|' + w.kana, plain(w.jp))); }
    else gp.append(el('span', '', ruby(bit)));
  });
});
gc.append(gp); ex.append(gc, checkBar(ex));

/* ---------- 4. grammar ---------- */
const [gr] = page(L('Grammar', 'Ngữ pháp'), 1);
D.grammar.forEach(g => { const c = card(el('h2', '', g.p), para(T(g.tr))); g.ex.forEach(e => c.append(line(e[0], T([e[1], e[2]])))); gr.append(c); });

/* ---------- 5. speaking ---------- */
const [sh, sp] = page(L('Speaking', 'Luyện nói'), 1, 1);
let rec = null;
function recorder() {
  const w = el('div', 'bar'), au = el('audio'); au.controls = true; au.hidden = true;
  const b = btn('🎙', async () => {
    if (rec) { rec.stop(); return; }
    run++; player.pause(); stopPassage();
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
      rec = new MediaRecorder(st);
      rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = () => { au.src = URL.createObjectURL(new Blob(parts, { type: rec.mimeType })); au.hidden = false; st.getTracks().forEach(t => t.stop()); rec = null; b.textContent = '🎙'; b.classList.remove('on'); };
      rec.start(); b.textContent = '■'; b.classList.add('on');
    } catch (e) { alert(L('The browser is not allowed to use the microphone.', 'Trình duyệt chưa được phép dùng micro.')); }
  });
  w.append(b, au); return w;
}
sh.append(el('h3', '', L('1. Shadowing: listen, repeat, record', '1. Nói đuổi: nghe, nói theo, thu âm')));
const sc = card(); D.passage.forEach(p => { const r = line(p[0]); r.append(recorder()); sc.append(r); }); sh.append(sc);
function reveal(front, jp) {
  const c = card(front), a = line(jp); a.hidden = true;
  const b = el('div', 'bar'); b.append(btn(L('Answer', 'Đáp án'), () => { a.hidden = false; play(jp); }), recorder());
  c.append(b, a); sp.append(c);
}
sp.append(el('h3', '', L('2. See English, say it in Japanese', '2. Nhìn tiếng Việt, nói tiếng Nhật')));
D.speak.forEach(([e, v, j]) => reveal(para('<b>' + L(e, v) + '</b>'), j));
sp.append(el('h3', '', L('3. Answer aloud', '3. Trả lời bằng miệng')));
D.talk.forEach(([q, e, v, m]) => reveal(line(q, L(e, v)), m));

/* ---------- 6. writing ---------- */
const [wr] = page(L('Writing', 'Viết'), 1);
wr.append(el('h3', '', L('Write one sentence with each word', 'Viết một câu với mỗi từ')));
const two3 = el('div', 'two'); wr.append(two3);
D.words.slice(0, 15).forEach((w, i) => {
  const head_ = el('div', 'row2'), t = el('textarea'), model = line(w.ex[0].jp, T(w.ex[0].tr)); model.hidden = true; t.rows = 2; t.style.width = '100%'; t.dataset.word = plain(w.jp);
  head_.append(el('b', '', (i + 1) + '.'), ja(w.jp), el('span', 'mute', T(w.tr)), btn(L('Example', 'Gợi ý'), () => model.hidden = !model.hidden));
  two3.append(card(head_, t, model));
});
const nameI = el('input'), exp = el('div', 'bar'); nameI.type = 'text'; nameI.placeholder = L('Your name', 'Họ và tên'); nameI.value = LS.get('nh_name', '');
nameI.oninput = () => LS.set('nh_name', nameI.value);
exp.append(nameI, btn(L('Export to Word', 'Xuất file Word'), () => {
  if (!$$('textarea').some(a => a.value.trim())) return alert(L('Write at least one sentence first.', 'Hãy viết ít nhất một câu.'));
  const a = el('a'); a.href = URL.createObjectURL(docx(nameI.value.trim()));
  a.download = ['Japanese writing', D.title[0], nameI.value.trim()].filter(Boolean).join(' - ') + '.docx';
  document.body.appendChild(a); a.click(); a.remove();
}, 'on')); wr.append(exp);
/* a .docx is a zip of XML files; stored without compression */
var CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
function zip(files) {
  var enc = new TextEncoder(), parts = [], dir = [], at = 0;
  function le(a) { var o = []; a.forEach(function (p) { for (var i = 0; i < p[1]; i++) o.push((p[0] >>> (8 * i)) & 255); }); return new Uint8Array(o); }
  files.forEach(function (f) {
    var nm = enc.encode(f[0]), d = enc.encode(f[1]), c = 0xFFFFFFFF;
    for (var i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
    c = (c ^ 0xFFFFFFFF) >>> 0;
    var common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [c, 4], [d.length, 4], [d.length, 4], [nm.length, 2], [0, 2]];
    parts.push(le([[0x04034b50, 4]].concat(common)), nm, d);
    dir.push(le([[0x02014b50, 4], [20, 2]].concat(common, [[0, 2], [0, 2], [0, 2], [0, 4], [at, 4]])), nm);
    at += 30 + nm.length + d.length;
  });
  var size = dir.reduce(function (s, p) { return s + p.length; }, 0);
  return new Blob(parts.concat(dir, [le([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

function docx(name) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', hd = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const p = (text, bold) => '<w:p><w:r>' + (bold ? '<w:rPr><w:b/></w:rPr>' : '') + String(text).split('\n').map(l => '<w:t xml:space="preserve">' + x(l) + '</w:t>').join('<w:br/>') + '</w:r></w:p>';
  let body = p('Japanese writing: ' + D.title[0], true) + p(name) + p(new Date().toLocaleDateString('en-GB'));
  $$('textarea').forEach((a, i) => body += p((i + 1) + '. ' + a.dataset.word, true) + p(a.value.trim()));
  const rels = '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  return zip([
    ['[Content_Types].xml', hd + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', hd + rels],
    ['word/document.xml', hd + '<w:document ' + W + '><w:body>' + body + '</w:body></w:document>']
  ]);
}

document.addEventListener('input', collect);
document.addEventListener('change', collect);
restore();
show(0);
