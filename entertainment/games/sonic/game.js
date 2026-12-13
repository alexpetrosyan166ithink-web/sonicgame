import { act, newRun, tick, SKINS, SHOTS, ZONES, STEP } from './runner.js?v=20261213d';
import { createView } from './render.js?v=20261213d';
import { audio } from './sound.js';

const get = id => document.getElementById(id);
const canvas = get('world');
const panel = get('panel');

function load(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; }
    catch { return fallback; }
}

function save(key, value) {
    try { localStorage.setItem(key, value); }
    catch { /* Storage may be disabled. The current session still works. */ }
}

function loadSkins() {
    try {
        const list = JSON.parse(load('sonicOwnedSkins','[]'));
        if (Array.isArray(list)) return new Set(['classic', ...list.filter(id => Object.hasOwn(SKINS,id))]);
    } catch { /* Ignore an incomplete save. */ }
    return new Set(['classic']);
}

const owned = loadSkins();
const storedCoins = Number(load('sonicCoins',0));
let coins = Number.isSafeInteger(storedCoins) && storedCoins >= 0 ? storedCoins : 0;
let skin = load('sonicEquippedSkin','classic');
let shot = load('sonicEquippedWeapon','ring');
if (!owned.has(skin)) skin = 'classic';
if (!Object.hasOwn(SHOTS,shot)) shot = 'ring';

let muted = load('sonicMuted','false') === 'true';
let run = null;
let paused = false;
let view;
let lastTime = null;
let accumulator = 0;
let menuTime = 0;
let previousLives = 0;
let previousZone = -1;
let previousRings = 0;
const firing = new Set();
const gestures = new Map();

function updateBalance(amount) {
    coins += amount;
    get('coins').textContent = get('shop-coins').textContent = coins;
    if (amount) save('sonicCoins',coins);
}

function shop(tab) {
    const costumes = tab === 'skins';
    for (const button of document.querySelectorAll('[data-tab]')) {
        button.setAttribute('aria-pressed',button.dataset.tab === tab);
    }
    const goods = get('goods');
    goods.replaceChildren();
    for (const [id, item] of Object.entries(costumes ? SKINS : SHOTS)) {
        const selected = id === (costumes ? skin : shot);
        const price = costumes && !owned.has(id) ? item.price : 0;
        const card = document.createElement('div');
        card.className = 'good';
        const label = selected ? 'Equipped' : price ? 'Buy · ' + price : 'Equip';
        const description = costumes ? item.perk : item.damage + ' damage';
        card.innerHTML = `<i class="sample ${tab}" style="--color:#${item.color.toString(16).padStart(6,'0')}"></i>
            <span>${item.name}<small>${description}</small></span>
            <button aria-label="${label} ${item.name}">${label}</button>`;
        const button = card.querySelector('button');
        button.disabled = selected || price > coins;
        button.classList.toggle('selected',selected);
        button.onclick = () => {
            if (costumes) {
                if (price) {
                    owned.add(id);
                    save('sonicOwnedSkins', JSON.stringify([...owned]));
                    updateBalance(-price);
                }
                skin = id;
                save('sonicEquippedSkin',skin);
            } else {
                shot = id;
                save('sonicEquippedWeapon',shot);
            }
            audio.play('bonus');
            shop(tab);
        };
        goods.append(card);
    }
}

function resetInput() {
    firing.clear();
    gestures.clear();
    document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
    lastTime = null;
    accumulator = 0;
}

function playing() {
    return run?.status === 'playing' && !paused;
}

function openPanel(section, title) {
    resetInput();
    get('panel-title').textContent = title;
    for (const id of ['shop','help','result']) get(id).hidden = id !== section;
    get('close-btn').hidden = section === 'result' && !paused;
    panel.showModal();
}

function showHome(home) {
    get('home').hidden = get('balance').hidden = !home;
    get('full-btn').hidden = !home || !document.fullscreenEnabled;
    get('pause-btn').hidden = get('hud').hidden = home;
}

function start(zone = 0) {
    panel.close();
    resetInput();
    run = newRun(skin, shot, zone);
    paused = false;
    previousLives = previousZone = -1;
    previousRings = 0;
    updateHUD();
    showHome(false);
    audio.enable(!muted);
    audio.play('start');
}

function result() {
    const won = run.status === 'won';
    const title = paused ? 'Paused' : won ? 'All 15 zones clear!' : 'Game over';
    get('summary').textContent = `${ZONES[run.zone].name} · ${run.rings} rings collected`;
    get('retry-btn').textContent = paused ? 'Resume' : won ? 'Play again' : 'Retry zone';
    openPanel('result',title);
}

function pause() {
    if (!playing()) return;
    paused = true;
    result();
}
function closePanel() {
    if (run && !paused) return;
    panel.close();
    resetInput();
    paused = false;
}

panel.addEventListener('cancel', e => {
    e.preventDefault();
    closePanel();
});
get('start-btn').onclick = () => start();
get('pause-btn').onclick = pause;
get('help-btn').onclick = () => openPanel('help','Controls');
get('shop-btn').onclick = () => {
    audio.enable(!muted);
    shop('skins');
    openPanel('shop','Shop');
};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick = () => shop(b.dataset.tab));
get('close-btn').onclick = get('ok-btn').onclick = closePanel;
get('menu-btn').onclick = () => {
    run = null;
    closePanel();
    showHome(true);
};
get('retry-btn').onclick = () => paused ? closePanel() : start(run.status === 'lost' ? run.zone : 0);

function soundButton() {
    get('sound-btn').setAttribute('aria-label',muted ? 'Turn sound on' : 'Mute sound');
    get('sound-btn').querySelector('use').setAttribute('href',muted ? '#muted' : '#sound');
}
get('sound-btn').onclick = () => {
    muted = !muted;
    save('sonicMuted',muted);
    soundButton();
    audio.enable(!muted);
    audio.play('ring');
};
get('full-btn').onclick = async () => {
    try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
    } catch { get('full-btn').hidden = true; }
};
document.addEventListener('fullscreenchange', () => {
    get('full-btn').setAttribute('aria-label',document.fullscreenElement ? 'Exit full screen' : 'Full screen');
});

const actions = {
    Space:'jump', ArrowUp:'jump', KeyW:'jump', ArrowLeft:'left', ArrowRight:'right',
    ArrowDown:'spin', KeyS:'spin', KeyA:'shoot', KeyX:'shoot'
};
function input(action, id) {
    if (!playing()) return;
    if (action === 'shoot') firing.add(id);
    act(run,action);
}

document.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (panel.open) {
        if (e.code === 'KeyP' && paused && !e.repeat) closePanel();
        return;
    }
    if (!run && e.code === 'Space' && e.target === document.body && !e.repeat) {
        e.preventDefault();
        start();
    } else if (playing()) {
        if (e.code === 'Escape' || e.code === 'KeyP') {
            e.preventDefault();
            if (!e.repeat) pause();
        } else if (actions[e.code]) {
            e.preventDefault();
            if (!e.repeat) input(actions[e.code],e.code);
        }
    }
});
document.addEventListener('keyup', e => firing.delete(e.code));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', pause);

for (const button of document.querySelectorAll('[data-input]')) {
    button.onpointerdown = e => {
        if (e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        button.classList.add('held');
        input(button.dataset.input,e.pointerId);
    };
    button.onlostpointercapture = e => {
        firing.delete(e.pointerId);
        button.classList.remove('held');
    };
}

canvas.onpointerdown = e => {
    if (!playing() || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    gestures.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
canvas.onpointerup = e => {
    const start = gestures.get(e.pointerId);
    if (!start) return;
    gestures.delete(e.pointerId);
    const dx = e.clientX-start.x, dy = e.clientY-start.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) input(dx < 0 ? 'left' : 'right');
    else input(dy > 30 ? 'spin' : 'jump');
};
canvas.onpointercancel = e => gestures.delete(e.pointerId);

function label(id, text) {
    if (get(id).textContent !== text) get(id).textContent = text;
}
function updateHUD() {
    const p = run.player;
    if (previousZone !== run.zone) {
        previousZone = run.zone;
        get('zone').textContent = `${run.zone+1}/15 · ${ZONES[run.zone].name}`;
        get('hud').classList.toggle('boss', !!run.boss);
    }
    if (previousLives !== run.lives) {
        previousLives = run.lives;
        get('lives').innerHTML = '<svg><use href="#heart"/></svg>'.repeat(run.lives);
        get('lives').setAttribute('aria-label',run.lives+' hearts');
    }
    if (previousRings !== run.rings) {
        updateBalance(run.rings-previousRings);
        previousRings = run.rings;
    }
    label('rings', String(run.rings));
    const progress = run.boss ? run.boss.hp / ZONES[run.zone].boss : run.distance / run.length;
    get('progress').style.transform = 'scaleX('+progress.toFixed(4)+')';
    const hint = run.boss ? 'Hold Shoot or A to attack' :
        run.zone === 0 ? 'Jump or switch lanes' : ZONES[run.zone].name;
    label('callout',run.messageTime > 0 ? run.message : run.zoneTime < 3.5 ? hint : '');
    label('effect',run.ground.loop ? 'Loop!' : p.roll ? 'Spin dash' : p.guard ? 'Invincible' : p.shield ? 'Shield' : p.magnet ? 'Magnet' : p.boost ? 'Speed up' : '');
}

function frame(now) {
    const elapsed = lastTime === null ? 0 : Math.min(.1,(now - lastTime)/1000);
    lastTime = now;
    if (playing()) {
        accumulator += elapsed;
        while (accumulator >= STEP && playing()) {
            if (firing.size) act(run,'shoot');
            tick(run);
            accumulator -= STEP;
        }
        updateHUD();
        for (const e of run.events) audio.play(e.type);
        audio.music(run.time);
        if (run.status !== 'playing') result();
    }
    if (!run) menuTime += elapsed;
    view.draw(run ? run.time : menuTime,run,skin,run ? run.events : []);
    if (run) run.events.length = 0;
    requestAnimationFrame(frame);
}

try {
    view = await createView(canvas);
    updateBalance(0);
    soundButton();
    showHome(true);
    frame(performance.now());
    get('loading').hidden = true;
} catch (error) {
    console.error(error);
    get('loading').innerHTML = '<p>The game could not load. Check your connection and use a browser with WebGL 2.</p><button class="action primary" onclick="location.reload()">Try again</button><a href="../../">Back to games</a>';
}
