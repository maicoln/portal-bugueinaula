// Testes sem rede: simulam a API IFrame e os efeitos do hook.
// Executar após npm ci: node --test tests/jukebox.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const dir = path.join(__dirname, '../src/app/jukebox/player');
function load(file, context = {}, dependencies = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(dir, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(source, { URL, ...context, exports: module.exports, module, require: name => dependencies[name] });
  return module.exports;
}
const playback = load('playback.ts');
const ID = 'dQw4w9WgXcQ';
const ID2 = '9bZkp7q19f0';

test('IDs e URLs válidas; rejeita links malformados e domínios falsos', () => {
  for (const url of [ID, `https://www.youtube.com/watch?v=${ID}&t=2`, `https://youtu.be/${ID}?si=abc`, `https://www.youtube.com/shorts/${ID}`, `https://www.youtube.com/embed/${ID}`, `https://www.youtube.com/live/${ID}`, `https://music.youtube.com/watch?v=${ID}`]) assert.equal(playback.getYouTubeId(url), ID);
  for (const url of [null, '', 'https://example.com/watch?v='+ID, 'https://youtube.com.fake/watch?v='+ID, 'https://youtu.be/short', 'https://youtu.be/!!!!!!!!!!!']) assert.equal(playback.getYouTubeId(url), null);
});

test('Erros por vídeo avançam; erro de configuração não esvazia a fila', () => {
  for (const code of [2, 5, 100, 101, 150]) assert.equal(playback.videoError(code).skip, true);
  for (const code of [153, 999]) assert.equal(playback.videoError(code).skip, false);
});

test('Watchdog só avança se a reprodução foi solicitada e há conexão', () => {
  assert.equal(playback.shouldSkipStalled(true, true, 0, 29_999), false);
  assert.equal(playback.shouldSkipStalled(true, true, 0, 30_000), true);
  assert.equal(playback.shouldSkipStalled(false, true, 0, 90_000), false);
  assert.equal(playback.shouldSkipStalled(true, false, 0, 90_000), false);
  assert.equal(playback.formatTime(125.9), '2:05');
  assert.equal(playback.formatTime(NaN), '0:00');
});

// Harness pequeno: testa as chamadas e eventos do hook, não substitui React/browser real.
function harness() {
  let cursor = 0, effects = [], player, now = 0, created = 0;
  const slots = [], intervals = new Set(), timers = new Set(), calls = [], notices = [], completed = [], skipped = [], state = [];
  const host = { appendChild() {}, replaceChildren() {} };
  const same = (a,b) => a && b && a.length === b.length && a.every((v,i) => Object.is(v,b[i]));
  const react = {
    useRef(value) { const i = cursor++; return slots[i] ??= { current: value === null && i === 0 ? host : value }; },
    useState(value) { const i = cursor++; if (!slots[i]) slots[i] = { value }; return [slots[i].value, next => { slots[i].value = typeof next === 'function' ? next(slots[i].value) : next; }]; },
    useCallback(fn,deps) { const i = cursor++; if (!same(slots[i]?.deps,deps)) slots[i] = { fn,deps }; return slots[i].fn; },
    useEffect(fn,deps) { const i = cursor++; if (!same(slots[i]?.deps,deps)) effects.push(() => { slots[i]?.cleanup?.(); slots[i] = { deps, cleanup: fn() }; }); },
  };
  class Player {
    constructor(target, options) { this.events = options.events; this.video = ''; this.time = 0; this.state = -1; player = this; created++; }
    emit(name, data) { this.events[name]({ target: this, data }); }
    loadVideoById(id) { calls.push(['load', id]); this.video = id; this.time = 0; this.state = -1; }
    cueVideoById(id) { calls.push(['cue', id]); this.video = id; this.time = 0; this.state = 5; }
    playVideo() { calls.push(['play']); }
    pauseVideo() { calls.push(['pause']); }
    stopVideo() { calls.push(['stop']); }
    destroy() { calls.push(['destroy']); }
    getVideoData() { return { video_id: this.video }; }
    getCurrentTime() { return this.time; }
    getDuration() { return 120; }
    getPlayerState() { return this.state; }
    change(value) { this.state = value; this.emit('onStateChange', value); }
  }
  const navigator = { online: true, get onLine() { return this.online; } };
  const hook = load('YouTubePlayer.tsx', {
    window: { YT: { Player }, location: { origin: 'https://portal.example' } },
    document: { createElement: () => ({}) }, navigator,
    Date: { now: () => now },
    setInterval: cb => { intervals.add(cb); return cb; }, clearInterval: cb => intervals.delete(cb),
    setTimeout: cb => { timers.add(cb); return cb; }, clearTimeout: cb => timers.delete(cb),
  }, { react, './playback': playback }).useYouTubePlayer;
  function render(track, wantsPlayback) {
    cursor = 0; effects = [];
    const result = hook({ track, wantsPlayback, onPlaybackChange: v => state.push(v), onEnded: id => completed.push(id), onUnavailable: (id, reason) => skipped.push([id, reason]), onNotice: msg => notices.push(msg) });
    for (const effect of effects) effect();
    return result;
  }
  return { render, calls, notices, completed, skipped, state, navigator, get player() { return player; }, get created() { return created; }, tick(ms) { now += ms; for (const fn of intervals) fn(); }, cleanup() { for (const slot of slots) slot?.cleanup?.(); } };
}
const first = { id: 'queue-1', videoId: ID };
const second = { id: 'queue-2', videoId: ID2 };

test('API pronta depois da fila; atualizações Realtime não reiniciam; fim avança com autoplay', async () => {
  const h = harness(); h.render(first, false); await Promise.resolve();
  assert.equal(h.created, 1);
  h.player.emit('onReady'); assert.deepEqual(h.calls.at(-1), ['cue', ID]);
  const control = h.render(first, false); control.setPlayback(true); h.render(first, true);
  h.player.change(1); h.render({...first}, true);
  assert.equal(h.calls.filter(c => c[0] === 'cue' || c[0] === 'load').length, 1);
  h.player.change(0); h.player.change(0); assert.deepEqual(h.completed, ['queue-1']);
  h.render(second, true); assert.deepEqual(h.calls.at(-1), ['load', ID2]);
  assert.equal(h.created, 1); h.cleanup();
});

test('Próxima manual preserva autoplay e ignora evento de pausa atrasado', async () => {
  const h = harness(); h.render(first, true); await Promise.resolve(); h.player.emit('onReady'); h.player.change(1);
  const control = h.render(first, true); control.suspendCurrent(); h.player.change(2);
  assert.equal(h.state.includes(false), false);
  h.render(second, true); assert.deepEqual(h.calls.at(-1), ['load', ID2]); h.cleanup();
});

test('Vídeo bloqueado, travamento e autoplay bloqueado seguem caminhos distintos', async () => {
  const h = harness(); h.render(first, true); await Promise.resolve(); h.player.emit('onReady');
  h.player.emit('onError', 150); h.player.emit('onError', 150); assert.equal(h.skipped.length, 1);
  h.render(second, true); h.tick(30_001); assert.equal(h.skipped.length, 2);
  h.render({ id: 'queue-3', videoId: ID }, true); h.player.emit('onAutoplayBlocked');
  h.tick(60_000); assert.equal(h.skipped.length, 2); assert.equal(h.state.at(-1), false); assert.match(h.notices.at(-1), /bloqueou/); h.cleanup();
});

test('Pausa manual, falta de conexão e erro 153 não descartam músicas', async () => {
  const h = harness(); h.render(first, true); await Promise.resolve(); h.player.emit('onReady'); h.player.change(1);
  h.player.change(2); h.tick(60_000); assert.equal(h.skipped.length, 0);
  const control = h.render(first, false); control.setPlayback(true); h.render(first, true);
  h.navigator.online = false; h.tick(60_000); assert.equal(h.skipped.length, 0); assert.match(h.notices.at(-1), /conexão/);
  h.player.emit('onError', 153); assert.equal(h.skipped.length, 0); assert.match(h.notices.at(-1), /origem/); h.cleanup();
});

test('Link inválido é ignorado ao iniciar e faixas repetidas têm IDs de fila independentes', async () => {
  const h = harness(); h.render({ id: 'bad', videoId: null }, false); await Promise.resolve(); h.player.emit('onReady');
  const control = h.render({ id: 'bad', videoId: null }, false); control.setPlayback(true); assert.equal(h.skipped[0][0], 'bad');
  h.render(first, true); h.player.change(1); h.player.change(0);
  h.render({ id: 'repeat', videoId: ID }, true); assert.deepEqual(h.calls.at(-1), ['load', ID]);
  h.player.change(0); assert.deepEqual(h.completed, ['queue-1']);
  h.player.change(1); h.player.change(0); assert.deepEqual(h.completed, ['queue-1', 'repeat']); h.cleanup();
});

test('Recuperação de senha aparece após o input de senha', () => {
  const source = fs.readFileSync(path.join(dir,'../../login/page.tsx'),'utf8');
  assert.ok(source.indexOf('type="password"') < source.indexOf('href="/esqueci-senha"'));
  assert.ok(source.indexOf('href="/esqueci-senha"') < source.indexOf('type="submit"'));
});
