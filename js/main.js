// ============================================================
// CAT WORLD · main.js
// Bootstrap, game loop, input, modals, audio, save/load and HUD.
// ============================================================
import { VIEW_W, VIEW_H, BOWLS, SAVE_KEY, clockParts } from './config.js';
import { loadState, initialState, saveState, addLog, unreadNotificationCount } from './state.js';
import {
  updateSimulation, collectDonation, refillWater, fillFood, buyUpgrade,
  acceptPendingArrival, fosterPendingArrival,
} from './systems.js';
import { acceptAdoption, rejectAdoption } from './visitors.js';
import { updateFx } from './fx.js';
import { initRenderer, renderWorld } from './render.js';
import { catScale } from './sprites-cat.js';
import {
  esc, selectedCardHTML, rosterHTML, adoptionModalHTML, recordsModalHTML, recordModalHTML,
  shopModalHTML, litterModalHTML, pendingArrivalsHTML, arrivalModalHTML, notificationsModalHTML,
} from './ui.js';

const $ = id => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d');
const modalBackdrop = $('modalBackdrop');
const modalEl = $('modal');
const rosterEl = $('roster');
const rosterTabs = $('rosterTabs');

// ---------- state ----------
const isFresh = !localStorage.getItem(SAVE_KEY);
let state = loadState();
if (!state) state = initialState();
let speed = 1;
let paused = false;
let decisionOpen = false;
let rosterTab = 'residents';
let modalType = null;
let modalData = {};
let requestQueue = [];
let toastTimer = null;
let hover = { catId: null, donationId: null, bowl: null, donation: null, pendingId: null, pending: null };
let pointer = { x: 0, y: 0, inside: false };
let lastCursor = '';
let uiTimer = 0;
let saveTimer = 0;
let lastFrame = performance.now();
const uiSig = { roster: '', selected: '', logs: '', pending: '' };
let soundOn = localStorage.getItem('cat-world-sound') === '1';

// ---------- audio ----------
let audioCtx = null;
function ensureAudio() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch (e) { /* audio is optional */ }
}
function beep(freq, dur, type, gain, when, slideTo) {
  if (!audioCtx) return;
  try {
    const t0 = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  } catch (e) { /* ignore */ }
}
const SOUND_MAP = {
  click: [[520, 0.06, 'triangle', 0.03, 0]],
  pickup: [[620, 0.09, 'sine', 0.05, 0], [880, 0.13, 'sine', 0.045, 0.07]],
  donation: [[523, 0.1, 'sine', 0.045, 0], [659, 0.1, 'sine', 0.045, 0.08], [784, 0.16, 'sine', 0.045, 0.16]],
  water: [[720, 0.09, 'sine', 0.04, 0, 540], [640, 0.1, 'sine', 0.035, 0.09, 760]],
  food: [[330, 0.1, 'triangle', 0.04, 0], [420, 0.14, 'triangle', 0.04, 0.09]],
  buy: [[660, 0.09, 'triangle', 0.045, 0], [880, 0.09, 'triangle', 0.045, 0.08], [1100, 0.16, 'triangle', 0.045, 0.16]],
  adopt: [[523, 0.14, 'sine', 0.045, 0], [659, 0.14, 'sine', 0.045, 0.12], [784, 0.14, 'sine', 0.045, 0.24], [1046, 0.3, 'sine', 0.045, 0.36]],
  litter: [[587, 0.12, 'sine', 0.04, 0], [784, 0.12, 'sine', 0.04, 0.1], [880, 0.22, 'sine', 0.04, 0.2]],
  arrival: [[440, 0.12, 'triangle', 0.035, 0], [554, 0.18, 'triangle', 0.035, 0.11]],
  visitor: [[392, 0.12, 'triangle', 0.035, 0], [494, 0.2, 'triangle', 0.035, 0.12]],
  meow: [[620, 0.12, 'triangle', 0.04, 0, 880], [760, 0.2, 'triangle', 0.035, 0.1, 520]],
  purr: [[110, 0.22, 'triangle', 0.045, 0, 95], [105, 0.2, 'triangle', 0.035, 0.18, 90]],
  hiss: [[180, 0.1, 'sawtooth', 0.018, 0, 120], [150, 0.12, 'sawtooth', 0.016, 0.1, 100]],
  hunt: [[660, 0.07, 'triangle', 0.04, 0], [990, 0.12, 'triangle', 0.04, 0.06]],
  reject: [[392, 0.14, 'sine', 0.035, 0, 300]],
};
function playSound(name) {
  if (!soundOn || !audioCtx) return;
  const seq = SOUND_MAP[name];
  if (!seq) return;
  for (const [freq, dur, type, gain, when, slide] of seq) beep(freq, dur, type, gain, when || 0, slide || null);
}

// ---------- toast ----------
function showToast(text, tone = '') {
  const el = $('toast');
  if (!el) return;
  el.textContent = text;
  el.className = 'toast show' + (tone ? ' ' + tone : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast' + (tone ? ' ' + tone : ''); }, 3400);
}

// ---------- fx bridge ----------
const fx = {
  particles: [],
  notify: showToast,
  sound: playSound,
  onAdoptionRequest: (visitor) => {
    requestQueue.push(visitor.id);
    openNextRequest();
  },
  onAdoptionComplete: (record) => {
    // visitors.js already logs and notifies; just refresh the sidebar
    forceRefresh();
  },
  onLitter: (mom, dad, kids) => {
    if (!modalType) openModal('litter', { momId: mom.id, dadId: dad.id, kidIds: kids.map(k => k.id) });
  },
};

// ---------- modals ----------
function openModal(type, data = {}) {
  if (type === 'adoption' && modalType && modalType !== 'adoption') {
    // wait until the current modal is closed
    if (!requestQueue.includes(data.visitorId)) requestQueue.unshift(data.visitorId);
    return;
  }
  if (type === 'arrival' && modalType && modalType !== 'arrival') return;
  modalType = type;
  modalData = data;
  modalBackdrop.classList.add('open');
  renderModal();
}
function renderModal() {
  if (!modalType) return;
  let html = '';
  decisionOpen = modalType === 'adoption' || modalType === 'arrival';
  if (modalType === 'adoption') {
    const v = state.visitors.find(x => x.id === modalData.visitorId);
    const cat = state.cats.find(c => c.id === v?.targetCatId);
    if (!v || !cat) { closeModal(true); return; }
    html = adoptionModalHTML(state, v, cat);
  } else if (modalType === 'arrival') {
    const pending = (state.pendingArrivals || []).find(p => p.id === modalData.pendingId);
    if (!pending || !pending.cat) { closeModal(true); return; }
    html = arrivalModalHTML(state, pending);
  } else if (modalType === 'notices') {
    html = notificationsModalHTML(state);
  } else if (modalType === 'records') {
    html = recordsModalHTML(state, modalData.filter || 'all');
  } else if (modalType === 'record') {
    html = recordModalHTML(state, modalData.id, modalData.back || null);
  } else if (modalType === 'shop') {
    html = shopModalHTML(state);
  } else if (modalType === 'litter') {
    const mom = state.cats.find(c => c.id === modalData.momId) || state.records[modalData.momId];
    const dad = state.cats.find(c => c.id === modalData.dadId) || state.records[modalData.dadId];
    const kids = (modalData.kidIds || []).map(id => state.cats.find(c => c.id === id) || state.records[id]).filter(Boolean);
    if (!mom || !dad || !kids.length) { closeModal(true); return; }
    html = litterModalHTML(state, mom, dad, kids);
  }
  modalEl.innerHTML = html;
  modalEl.scrollTop = 0;
}
function closeModal(force = false) {
  if (!modalType) return false;
  if (modalType === 'adoption' && !force) return false;
  const wasNotices = modalType === 'notices';
  modalType = null;
  modalData = {};
  modalBackdrop.classList.remove('open');
  modalEl.innerHTML = '';
  decisionOpen = false;
  if (wasNotices) markNoticesRead();
  // if an adoption request was waiting behind this modal, open it now
  setTimeout(openNextRequest, 0);
  return true;
}
function markNoticesRead() {
  let changed = false;
  for (const n of state.notifications || []) {
    if (n && !n.read) { n.read = true; changed = true; }
  }
  if (changed) {
    saveState(state);
    forceRefresh();
  }
}
function openNextRequest() {
  if (modalType) return;
  while (requestQueue.length) {
    const vid = requestQueue.shift();
    const v = state.visitors.find(x => x.id === vid);
    if (!v || v.state !== 'waiting') continue;
    openModal('adoption', { visitorId: v.id });
    return;
  }
}
function openRecord(id, back = null) {
  if (!state.records[id] && !state.cats.some(c => c.id === id)) return;
  openModal('record', { id, back });
}

// ---------- delegated actions ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'close-modal') {
    if (modalType === 'adoption') showToast('Accept or decline the adoption request to continue.', 'soft');
    else closeModal();
  } else if (act === 'accept-arrival') {
    const id = el.dataset.id;
    if (acceptPendingArrival(state, id, fx)) {
      if (modalType === 'arrival') closeModal(true);
      saveState(state);
      forceRefresh();
    }
  } else if (act === 'foster-arrival') {
    const id = el.dataset.id;
    if (fosterPendingArrival(state, id, fx)) {
      if (modalType === 'arrival') closeModal(true);
      saveState(state);
      forceRefresh();
    }
  } else if (act === 'open-arrival') {
    playSound('click');
    if (modalType === 'arrival') {
      modalData = { pendingId: el.dataset.id };
      renderModal();
    } else if (!modalType) {
      openModal('arrival', { pendingId: el.dataset.id });
    }
  } else if (act === 'notices-read') {
    markNoticesRead();
    renderModal();
  } else if (act === 'accept-adoption') {
    const id = el.dataset.id;
    acceptAdoption(state, id, fx);
    requestQueue = requestQueue.filter(vid => vid !== id);
    closeModal(true);
    saveState(state);
    forceRefresh();
  } else if (act === 'reject-adoption') {
    const id = el.dataset.id;
    rejectAdoption(state, id, fx);
    playSound('reject');
    requestQueue = requestQueue.filter(vid => vid !== id);
    closeModal(true);
    saveState(state);
    forceRefresh();
  } else if (act === 'records-filter') {
    modalData.filter = el.dataset.filter || 'all';
    renderModal();
  } else if (act === 'records-back') {
    openModal('records', { filter: el.dataset.filter || 'all' });
  } else if (act === 'record-open') {
    openRecord(el.dataset.id, el.dataset.filter || null);
  } else if (act === 'open-record') {
    openRecord(el.dataset.id, null);
  } else if (act === 'open-cat') {
    const id = el.dataset.id;
    if (state.cats.some(c => c.id === id)) {
      state.selectedId = id;
      playSound('click');
      forceRefresh();
    } else {
      openRecord(id, null);
    }
  } else if (act === 'record-focus') {
    const id = el.dataset.id;
    if (state.cats.some(c => c.id === id)) {
      state.selectedId = id;
      closeModal(true);
      forceRefresh();
    }
  } else if (act === 'buy-upgrade') {
    const id = el.dataset.id;
    if (buyUpgrade(state, id, fx)) {
      renderModal();
      forceRefresh();
      saveState(state);
    }
  }
});

// ---------- helpers ----------
function setText(id, text) {
  const el = $(id);
  if (el && el.textContent !== text) el.textContent = text;
}
function adoptedRecords() {
  return Object.values(state.records).filter(r => r.status === 'adopted');
}
function pulseText() {
  const pending = state.pendingArrivals || [];
  const v = state.visitors[0];
  if (v) {
    if (v.state === 'waiting') return `${v.name} would like to adopt — check the request!`;
    if (['approach', 'crouch', 'pet'].includes(v.state)) return `${v.name} is getting to know a lucky cat…`;
    if (v.state === 'leave') return `${v.name} is heading home…`;
    return `${v.name} is visiting the alley and watching the cats.`;
  }
  if (pending.length) return `${pending.length} arrival${pending.length === 1 ? ' is' : 's are'} waiting for your decision — accept or foster.`;
  if ((state.fosterTrips || []).length) return 'A foster caregiver is leading a cat safely to their temporary home.';
  if (state.cats.some(c => c.pregnancy)) return 'An expectant mother is resting nearby — a litter is on the way.';
  if (state.donations.length) return 'A donation is waiting in the alley — click it to collect.';
  if (!state.cats.length) return 'The alley is quiet… cats will wander in on their own soon.';
  const asleep = state.cats.filter(c => c.action === 'sleep').length;
  if (asleep >= Math.ceil(state.cats.length * 0.6)) return 'Most of the colony is curled up napping.';
  if (state.cats.some(c => c.action.startsWith('hunt_'))) return 'A hunt is underway near the mouse burrows!';
  if (state.cats.some(c => c.action === 'play' || c.action === 'play_chase')) return 'Playful paws are bouncing around the alley.';
  if (state.cats.some(c => c.action === 'mating' || c.action === 'mate_approach')) return 'A little romance is blooming in the alley…';
  const hungry = state.cats.some(c => c.needs.hunger > 78);
  if (hungry && state.resources.foodBowl < 8) return 'Some cats are hungry — refill the food bowl!';
  const thirsty = state.cats.some(c => c.needs.thirst > 78);
  if (thirsty && state.resources.waterBowl < 8) return 'Some cats are thirsty — refill the water bowl!';
  return 'A quiet evening in the alley…';
}
function countForTab(tab) {
  if (tab === 'residents') return state.cats.length;
  if (tab === 'adopted') return adoptedRecords().length;
  if (tab === 'foster') return Object.values(state.records).filter(r => r.status === 'foster').length;
  return Object.keys(state.records).length;
}

function updateUI() {
  const cp = clockParts(state.elapsed);
  const icon = cp.phase === 'Morning' ? '🌅' : cp.phase === 'Afternoon' ? '☀️' : cp.phase === 'Evening' ? '🌇' : '🌙';
  setText('clockLabel', `${cp.phase} · Day ${cp.day}`);
  setText('clockTime', cp.text);
  setText('hudClock', `${icon} Day ${cp.day} · ${cp.text}`);
  setText('dayCounter', `DAY ${cp.day} · ${cp.text}`);

  // toolbar / status
  setText('pauseBtn', paused ? '▶ Resume' : '⏸ Pause');
  setText('speedBtn', speed + '×');
  setText('zoneBtn', state.zone === 'shelter' ? '🌃 Patio' : '🏠 Refugio');
  const zoneTitle = document.querySelector('.zone-title h2');
  const zoneDesc = document.querySelector('.zone-title p');
  if (zoneTitle) zoneTitle.textContent = state.zone === 'shelter' ? 'The Shelter' : 'The Alley';
  if (zoneDesc) zoneDesc.textContent = state.zone === 'shelter' ? 'A warm home with cozy places for every cat' : 'A living corner between brick walls and warm lights';
  setText('simStatus', decisionOpen ? 'Awaiting your decision' : paused ? 'Simulation paused' : 'Simulation live');
  const dot = document.querySelector('.world-status .dot');
  if (dot) dot.classList.toggle('paused', paused || decisionOpen);

  // stats
  const residents = state.cats.length;
  const adopted = adoptedRecords();
  setText('statResidents', String(residents));
  setText('statAdopted', String(adopted.length));
  setText('statMoney', '$' + state.resources.money);
  setText('statBags', String(state.resources.foodBags));
  setText('residentPill', residents + (residents === 1 ? ' CAT' : ' CATS'));
  const fb = Math.round(state.resources.foodBowl), wb = Math.round(state.resources.waterBowl);
  $('foodBar').style.width = fb + '%';
  setText('foodBarLabel', fb + '%');
  $('waterBar').style.width = wb + '%';
  setText('waterBarLabel', wb + '%');
  setText('worldPulse', pulseText());
  setText('rosterCount', String(countForTab(rosterTab)));

  // pending arrivals panel
  const pending = state.pendingArrivals || [];
  const arrivalsCard = $('arrivalsCard');
  if (arrivalsCard) arrivalsCard.classList.toggle('hidden', pending.length === 0);
  setText('pendingCount', String(pending.length));
  const pendingSig = pending.map(p => p.id + ':' + (p.cat?.name || '')).join(',') + '|' + pending.length;
  if (pendingSig !== uiSig.pending) {
    const penEl = $('pendingArrivals');
    if (penEl) penEl.innerHTML = pendingArrivalsHTML(state);
    uiSig.pending = pendingSig;
  }

  // notification badge
  const unread = unreadNotificationCount(state);
  const badge = $('noticesBadge');
  if (badge) {
    badge.textContent = unread ? String(unread) : '';
    badge.classList.toggle('hidden', unread === 0);
  }
  const nBtn = $('noticesBtn');
  if (nBtn) {
    nBtn.classList.toggle('has-unread', unread > 0);
    nBtn.title = unread ? `${unread} unread notice${unread === 1 ? '' : 's'} — open notifications` : 'Notification history';
    nBtn.setAttribute('aria-label', unread ? `${unread} unread notifications` : 'Notification history');
  }

  // HUD chips
  const aChip = $('hudArrival');
  if (aChip) {
    aChip.classList.toggle('hidden', pending.length === 0);
    if (pending.length) aChip.textContent = pending.length > 1 ? `⏳ ${pending.length} arrivals waiting` : '⏳ Arrival waiting';
  }
  const dChip = $('hudDonation');
  if (dChip) {
    dChip.classList.toggle('hidden', state.donations.length === 0);
    if (state.donations.length) dChip.textContent = state.donations.length > 1 ? `🎁 ${state.donations.length} donations waiting` : '🎁 Donation waiting';
  }
  const vChip = $('hudVisitor');
  if (vChip) {
    const v = state.visitors[0];
    if (v) {
      vChip.classList.remove('hidden');
      let txt = `👤 ${v.name} is looking…`;
      if (v.state === 'waiting') txt = `💞 ${v.name} wants to adopt!`;
      else if (['approach', 'crouch', 'pet'].includes(v.state)) {
        const cat = state.cats.find(c => c.id === v.targetCatId);
        txt = `💞 ${v.name} & ${cat ? cat.name : 'a cat'}`;
      } else if (v.state === 'leave') txt = `🚶 ${v.name} is leaving…`;
      if (vChip.textContent !== txt) vChip.textContent = txt;
    } else vChip.classList.add('hidden');
  }

  // roster tabs
  rosterTabs.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === rosterTab));

  // roster list
  let rosterSig;
  if (rosterTab === 'residents') rosterSig = 'r|' + state.cats.map(c => c.id + ':' + Math.floor(c.ageDays) + ':' + (c.name)).join(',');
  else if (rosterTab === 'adopted') rosterSig = 'a|' + adopted.map(r => r.id + ':' + (r.adoptedDay || '')).join(',');
  else if (rosterTab === 'foster') {
    rosterSig = 'f|' + Object.values(state.records).filter(r => r.status === 'foster')
      .map(r => r.id + ':' + (r.fosteredAtDay || '')).join(',');
  } else rosterSig = 'all|' + state.cats.map(c => c.id).join(',') + '|' + Object.keys(state.records).map(id => id + ':' + state.records[id].status).join(',');
  rosterSig += '|' + state.selectedId + '|' + rosterTab + '|' + Object.values(state.records).filter(r => r.status === 'foster').length;
  if (rosterSig !== uiSig.roster) {
    const sc = rosterEl.scrollTop;
    rosterEl.innerHTML = rosterHTML(state, rosterTab);
    rosterEl.scrollTop = sc;
    uiSig.roster = rosterSig;
  }

  // selected inspector
  const cat = state.cats.find(c => c.id === state.selectedId);
  let selSig;
  if (!cat) selSig = 'none|' + state.cats.length + '|' + adopted.length;
  else {
    const n = cat.needs;
    const pregSig = cat.pregnancy ? Math.round((cat.pregnancy.progress || 0) * 20) + 1 : 0;
    const newbornSig = state.cats.some(k => k.motherId === cat.id && (k.growthStage || '') === 'newborn') ? 1 : 0;
    selSig = [
      cat.id, cat.action, cat.mood || '', Math.round(n.hunger / 5), Math.round(n.thirst / 5),
      Math.round(n.fatigue / 5), Math.round(n.boredom / 5), Math.round(n.loneliness / 5),
      Math.round((n.libido || 0) / 5), state.cats.length, cat.growthStage || '',
      pregSig, newbornSig, (cat.childrenIds || []).length, Math.round(cat.ageDays),
    ].join('|');
  }
  if (selSig !== uiSig.selected) {
    $('selectedCard').innerHTML = selectedCardHTML(state);
    uiSig.selected = selSig;
  }

  // stories log
  const logSig = state.logs.length + '|' + (state.logs[0] ? state.logs[0].time + '|' + state.logs[0].text : '');
  if (logSig !== uiSig.logs) {
    $('log').innerHTML = state.logs.map(l => `
      <div class="log-item">
        <span class="log-icon">${esc(l.icon)}</span>
        <div><span>${esc(l.text)}</span><span class="log-time">${esc(l.time)}</span></div>
      </div>`).join('');
    uiSig.logs = logSig;
  }
}
function forceRefresh() {
  uiSig.roster = '';
  uiSig.selected = '';
  uiSig.logs = '';
  uiSig.pending = '';
  updateUI();
}

// ---------- canvas interaction ----------
function eventToWorld(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width * VIEW_W,
    y: (e.clientY - rect.top) / rect.height * VIEW_H,
  };
}
function computeHover(px, py) {
  const next = { catId: null, donationId: null, bowl: null, donation: null, pendingId: null, pending: null };
  let bestD = 24, bestDon = null;
  for (const d of state.donations) {
    const dd = Math.hypot(d.x - px, d.y - py + 2);
    if (dd < bestD) { bestD = dd; bestDon = d; }
  }
  if (bestDon) {
    next.donationId = bestDon.id;
    next.donation = bestDon;
  } else {
    for (const key of ['food', 'water']) {
      const b = BOWLS[key];
      if (Math.hypot(px - b.x, (py - b.y) * 1.2) < 30) { next.bowl = key; break; }
    }
  }
  if (!next.donation && !next.bowl) {
    let bestPending = null, bestPendingD = Infinity;
    for (const p of state.pendingArrivals || []) {
      const c = p?.cat;
      if (!c) continue;
      const s = catScale(c);
      const top = c.y - (c.anim?.jumpY || 0) - 36 * s;
      if (px < c.x - 24 * s || px > c.x + 24 * s) continue;
      if (py < top || py > c.y + 9 * s) continue;
      const dd = Math.hypot(px - c.x, py - (c.y - 14 * s));
      if (dd < bestPendingD) { bestPendingD = dd; bestPending = p; }
    }
    if (bestPending) {
      next.pendingId = bestPending.id;
      next.pending = bestPending;
    } else {
      let bestCat = null, bestDist = Infinity;
      for (const c of state.cats) {
        const s = catScale(c);
        const top = c.y - (c.anim.jumpY || 0) - 36 * s;
        if (px < c.x - 21 * s || px > c.x + 21 * s) continue;
        if (py < top || py > c.y + 8 * s) continue;
        const dd = Math.hypot(px - c.x, py - (c.y - 14 * s));
        if (dd < bestDist) { bestDist = dd; bestCat = c; }
      }
      if (bestCat) next.catId = bestCat.id;
    }
  }
  return next;
}
function refreshCursor() {
  const cur = hover.donation || hover.bowl || hover.catId || hover.pendingId ? 'pointer' : 'default';
  if (cur !== lastCursor) { canvas.style.cursor = cur; lastCursor = cur; }
}
function clearHover() {
  hover = { catId: null, donationId: null, bowl: null, donation: null, pendingId: null, pending: null };
  refreshCursor();
}

canvas.addEventListener('pointermove', (e) => {
  const p = eventToWorld(e);
  pointer = { x: p.x, y: p.y, inside: true };
  if (!modalType) hover = computeHover(p.x, p.y);
  refreshCursor();
});
canvas.addEventListener('pointerleave', () => {
  pointer.inside = false;
  clearHover();
});
canvas.addEventListener('click', (e) => {
  if (modalType || decisionOpen) return;
  const p = eventToWorld(e);
  const h = computeHover(p.x, p.y);
  if (h.donation) {
    collectDonation(state, h.donation.id, fx);
    hover = computeHover(p.x, p.y);
    refreshCursor();
    forceRefresh();
    saveState(state);
    return;
  }
  if (h.bowl) {
    if (h.bowl === 'food') fillFood(state, fx);
    else refillWater(state, fx);
    playSound('click');
    forceRefresh();
    saveState(state);
    return;
  }
  if (h.pending) {
    playSound('click');
    openModal('arrival', { pendingId: h.pending.id });
    return;
  }
  if (h.catId) {
    state.selectedId = h.catId;
    playSound('click');
    forceRefresh();
    saveState(state);
    return;
  }
  if (state.selectedId) {
    state.selectedId = null;
    forceRefresh();
  }
});

// ---------- static controls ----------
$('zoneBtn').addEventListener('click', () => {
  state.zone = state.zone === 'shelter' ? 'alley' : 'shelter';
  playSound('click');
  forceRefresh();
  saveState(state);
});
$('pauseBtn').addEventListener('click', () => {
  paused = !paused;
  playSound('click');
  updateUI();
});
$('speedBtn').addEventListener('click', () => {
  speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
  if (paused) paused = false;
  playSound('click');
  updateUI();
});
$('waterBtn').addEventListener('click', () => {
  refillWater(state, fx);
  forceRefresh();
  saveState(state);
});
$('foodBtn').addEventListener('click', () => {
  fillFood(state, fx);
  forceRefresh();
  saveState(state);
});
$('recordsBtn').addEventListener('click', () => {
  playSound('click');
  openModal('records', { filter: 'all' });
});
$('shopBtn').addEventListener('click', () => {
  playSound('click');
  openModal('shop');
});
$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('cat-world-sound', soundOn ? '1' : '0');
  ensureAudio();
  $('soundBtn').classList.toggle('on', soundOn);
  $('soundBtn').textContent = soundOn ? '♫' : '♪';
  $('soundBtn').title = soundOn ? 'Sound on — click to mute' : 'Sound off — click to enable';
  if (soundOn) playSound('click');
  showToast(soundOn ? 'Sound on' : 'Sound muted', 'soft');
});
$('noticesBtn').addEventListener('click', () => {
  playSound('click');
  openModal('notices');
});
rosterTabs.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (!tab) return;
  rosterTab = tab.dataset.tab;
  playSound('click');
  updateUI();
});
modalBackdrop.addEventListener('click', (e) => {
  if (e.target !== modalBackdrop) return;
  if (modalType === 'adoption') showToast('Accept or decline the adoption request to continue.', 'soft');
  else closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!modalType) return;
    if (modalType === 'adoption') showToast('Accept or decline the adoption request to continue.', 'soft');
    else closeModal();
    return;
  }
  if ((e.key === ' ' || e.code === 'Space') && !modalType && !decisionOpen) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
    e.preventDefault();
    paused = !paused;
    updateUI();
  }
});
window.addEventListener('pagehide', () => saveState(state));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveState(state);
});

// ---------- boot ----------
window.__catWorld = {
  get state() { return state; },
  get modal() { return { type: modalType, data: modalData }; },
  forceRefresh,
  reset() {
    modalType = null; modalData = {}; modalBackdrop.classList.remove('open'); modalEl.innerHTML = '';
    requestQueue = []; decisionOpen = false; paused = false; speed = 1; rosterTab = 'residents';
    state = initialState();
    forceRefresh();
    saveState(state);
  },
};
initRenderer();
$('soundBtn').classList.toggle('on', soundOn);
$('soundBtn').textContent = soundOn ? '♫' : '♪';
$('soundBtn').title = soundOn ? 'Sound on — click to mute' : 'Sound off — click to enable';
updateUI();

if (isFresh) {
  setTimeout(() => {
    showToast('Welcome to Cat World! BB Pelusa is exploring the alley on her own.', 'gold');
  }, 600);
} else {
  const adoptedCount = adoptedRecords().length;
  setTimeout(() => {
    showToast(`Welcome back! ${state.cats.length} cat${state.cats.length === 1 ? '' : 's'} in the alley${adoptedCount ? ` · ${adoptedCount} adopted` : ''}.`, 'soft');
  }, 600);
}

function frame(now) {
  const rawDt = Math.min(0.06, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  const t = now / 1000;

  if (!paused && !decisionOpen) {
    let remaining = rawDt * speed;
    let guard = 0;
    while (remaining > 0.0001 && guard++ < 12) {
      const step = Math.min(0.05, remaining);
      updateSimulation(state, step, fx);
      remaining -= step;
    }
    updateFx(fx, rawDt * Math.min(speed, 2));
  }

  if (!modalType && pointer.inside) hover = computeHover(pointer.x, pointer.y);
  else if (modalType) hover = { catId: null, donationId: null, bowl: null, donation: null, pendingId: null, pending: null };
  refreshCursor();

  renderWorld(ctx, state, fx, t, hover);

  uiTimer -= rawDt;
  if (uiTimer <= 0) { uiTimer = 0.2; updateUI(); }
  saveTimer -= rawDt;
  if (saveTimer <= 0) { saveTimer = 8; saveState(state); }

  requestAnimationFrame(frame);
}
lastFrame = performance.now();
requestAnimationFrame(frame);
