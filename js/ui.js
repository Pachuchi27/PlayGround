// ============================================================
// CAT WORLD · ui.js
// Pure HTML builders for the sidebar, inspection cards and modals.
// ============================================================
import {
  BREEDS, UPGRADES, ORIGINS, PATTERN_NAMES, FUR_LENGTH_NAMES, EAR_NAMES, TAIL_NAMES, BODY_NAMES,
  GROWTH_STAGE_LABELS, GROWTH_STAGE_SHORT, ageLabel, ageGroup, clockParts, growthStageOf,
} from './config.js';
import {
  catAvatarSVG, breedDisplayName, coatDescription, eyeDescription, genomeRows,
} from './genetics.js';
import { catById, recordById, getSiblings, getParentRecords } from './state.js';
import { actionLabel } from './render.js';
import { visitorMatchSummary } from './visitors.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, m => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
));

export function personAvatarSVG(v) {
  const a = v.appearance || {};
  const skin = a.skin || '#e4b594';
  const hair = a.hair || '#5a3a27';
  const shirt = a.shirt || '#6f9c8e';
  const hs = a.hairStyle || 'short';
  const acc = a.accessory || 'none';
  let hairSvg = `<rect x="11" y="8" width="18" height="6" rx="3" fill="${hair}"/><rect x="9" y="11" width="5" height="10" rx="2" fill="${hair}"/>`;
  if (hs === 'bob') hairSvg += `<rect x="8" y="15" width="5" height="10" rx="2" fill="${hair}"/><rect x="27" y="11" width="4" height="9" rx="2" fill="${hair}"/>`;
  if (hs === 'long') hairSvg += `<rect x="7" y="14" width="6" height="17" rx="2" fill="${hair}"/><rect x="27" y="12" width="5" height="16" rx="2" fill="${hair}"/>`;
  if (hs === 'bun') hairSvg += `<circle cx="20" cy="6" r="4" fill="${hair}"/>`;
  if (hs === 'cap') hairSvg = `<rect x="10" y="7" width="21" height="6" rx="3" fill="#d97762"/><rect x="27" y="11" width="8" height="3" rx="1.5" fill="#b85f4f"/>`;
  let accSvg = '';
  if (acc === 'glasses') accSvg = `<rect x="14" y="16.5" width="6" height="4" fill="none" stroke="#26302f" stroke-width="1.2"/><rect x="21" y="16.5" width="6" height="4" fill="none" stroke="#26302f" stroke-width="1.2"/><rect x="20" y="18" width="1.4" height="1.2" fill="#26302f"/>`;
  if (acc === 'scarf') accSvg = `<rect x="12" y="27" width="16" height="5" rx="2" fill="#e7b05f"/><rect x="23" y="30" width="4" height="8" rx="1.5" fill="#d29a4c"/>`;
  if (acc === 'hat') accSvg = `<rect x="8" y="9" width="24" height="4" rx="2" fill="#c9b07a"/><rect x="13" y="2.5" width="14" height="8" rx="3" fill="#d8c18e"/><rect x="13" y="7" width="14" height="2.4" fill="#b85f4f"/>`;
  if (acc === 'bag') accSvg = `<rect x="28" y="28" width="7" height="8" rx="2" fill="#8a6044"/>`;
  return `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
    <circle cx="20" cy="20" r="20" fill="#2f4346"/>
    <rect x="10" y="27" width="20" height="13" rx="6" fill="${shirt}"/>
    <rect x="17" y="25" width="6" height="5" fill="${skin}"/>
    <circle cx="20" cy="19" r="9" fill="${skin}"/>
    ${hairSvg}
    <circle cx="17" cy="19.5" r="1.2" fill="#242a2a"/><circle cx="23.5" cy="19.5" r="1.2" fill="#242a2a"/>
    <path d="M17.5 23 Q20 25 23 23" stroke="#8a5a50" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${accSvg}
  </svg>`;
}

function originLabel(id) {
  if (id === 'born_in_alley') return 'Born in the alley';
  return ORIGINS.find(o => o.id === id)?.label || 'Stray cat';
}

function needRow(label, value, cls = '') {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  return `<div class="need ${cls}"><div class="need-top"><span>${label}</span><b>${v}%</b></div><div class="bar"><i style="width:${v}%"></i></div></div>`;
}

function closestFriend(state, cat) {
  let best = null, bestVal = -Infinity;
  for (const other of state.cats) {
    if (other.id === cat.id) continue;
    const val = cat.relationships?.[other.id] ?? 0;
    if (val > bestVal) { bestVal = val; best = other; }
  }
  return best ? { cat: best, val: Math.round(bestVal) } : null;
}

function stageLabelFor(cat) {
  const stage = cat?.growthStage || growthStageOf(cat);
  return GROWTH_STAGE_LABELS[stage] || stage;
}

function stageShortFor(cat) {
  const stage = cat?.growthStage || growthStageOf(cat);
  return GROWTH_STAGE_SHORT[stage] || stage;
}

// ---------------- selected cat card ----------------
export function selectedCardHTML(state) {
  const cat = catById(state, state.selectedId);
  if (!cat) {
    const adoptedCount = Object.values(state.records).filter(r => r.status === 'adopted').length;
    const fosterCount = Object.values(state.records).filter(r => r.status === 'foster').length;
    return `<div class="hint-card"><b>🔍 Inspect a cat</b><br>Click any cat in the alley to see its needs, mood, personality and family.${adoptedCount ? '<br><br>🏡 Adopted cats live on forever in the adoption history above.' : ''}${fosterCount ? '<br>🏠 Cats in temporary foster care stay in the permanent records.' : ''}<br><br>Click bowls to refill them and collect donations that appear on the ground.</div>`;
  }
  const ph = cat.phenotype;
  const friend = closestFriend(state, cat);
  const rec = recordById(state, cat.id);
  const parents = rec ? getParentRecords(state, rec) : { mother: null, father: null };
  const siblingCount = rec ? getSiblings(state, rec).length : 0;
  const kids = (cat.childrenIds || []).length;
  const stage = cat.growthStage || growthStageOf(cat);
  const familyBits = [];
  if (parents.mother) familyBits.push(`mom ${esc(parents.mother.name)}`);
  if (parents.father) familyBits.push(`dad ${esc(parents.father.name)}`);
  if (siblingCount) familyBits.push(`${siblingCount} sibling${siblingCount > 1 ? 's' : ''}`);
  if (kids) familyBits.push(`${kids} kitten${kids > 1 ? 's' : ''}`);
  const traits = [
    ph.patternName, FUR_LENGTH_NAMES[ph.furLength], EAR_NAMES[ph.earShape], TAIL_NAMES[ph.tailShape],
    eyeDescription(cat),
  ].map(t => `<span class="trait">${esc(t)}</span>`).join('');
  const status = GROWTH_STAGE_SHORT[stage] || stage;
  const friendLine = friend
    ? `Closest friend: <b>${esc(friend.cat.name)}</b> (${friend.val > 0 ? '+' : ''}${friend.val})`
    : 'Still getting to know the colony.';
  const familyLine = familyBits.length ? `<br>Family in the alley: ${familyBits.join(' · ')}` : '';
  const pregLine = cat.pregnancy
    ? `<div class="preg-note">💗 Pregnant · due Day ${cat.pregnancy.dueDay} at ${esc(cat.pregnancy.dueTime || '18:00')} · ${Math.round((cat.pregnancy.progress || 0) * 100)}% along</div>`
    : '';
  const nursingLine = cat.sex === 'f' && state.cats.some(k => k.motherId === cat.id && (k.growthStage || growthStageOf(k)) === 'newborn')
    ? '<div class="preg-note soft">🍼 Nursing day-1 kittens in the nursery box</div>'
    : '';
  return `
    <div class="sel-head">
      <div class="avatar" style="width:42px;height:42px">${catAvatarSVG(cat, 40)}</div>
      <div style="min-width:0">
        <h4><i class="sex ${cat.sex}">${cat.sex === 'f' ? '♀' : '♂'}</i> ${esc(cat.name)}</h4>
        <p>${esc(breedDisplayName(cat))} · ${esc(cat.breed === 'mixed' ? 'mixed breed' : BREEDS[cat.breed]?.origin || '')} · ${ageLabel(cat.ageDays)}</p>
      </div>
      <span class="cat-tag" style="margin-left:auto">${esc(status)}</span>
    </div>
    <div class="traits">${traits}</div>
    <div class="personality-line"><b>${esc(cat.personality.label)}</b> · ${esc(cat.personality.secondary || '')}<br>${esc(coatDescription(cat))}. ${esc(cat.personality.summary || '')}</div>
    <div class="action-line">Life stage: <b>${esc(stageLabelFor(cat))}</b></div>
    <div class="action-line">Right now: <b>${esc(actionLabel(cat))}</b>${cat.mood ? ` · feeling ${esc(cat.mood)}` : ''}</div>
    ${pregLine}${nursingLine}
    <div class="needs">
      ${needRow('Fed', 100 - cat.needs.hunger, 'hunger')}
      ${needRow('Hydrated', 100 - cat.needs.thirst, 'thirst')}
      ${needRow('Energy', 100 - cat.needs.fatigue, 'energy')}
      ${needRow('Fun', 100 - cat.needs.boredom, 'fun')}
      ${needRow('Social', 100 - cat.needs.loneliness, 'social')}
      ${needRow('Affection', 100 - (cat.needs.libido || 0), 'energy')}
    </div>
    <div class="hint-card" style="margin-bottom:8px">${friendLine}${familyLine}</div>
    <div class="selected-actions">
      <button class="tool" data-act="open-record" data-id="${cat.id}">📜 Full record</button>
      <button class="tool" data-act="record-focus" data-id="${cat.id}">🎯 Re-follow</button>
    </div>`;
}

// ---------------- roster ----------------
export function rosterHTML(state, tab) {
  const activeRecords = state.cats.map(c => ({ id: c.id, record: state.records[c.id] || c, active: true, cat: c }));
  const archived = Object.values(state.records)
    .filter(r => !state.cats.some(c => c.id === r.id))
    .map(r => ({ id: r.id, record: r, active: false, cat: null, archived: true }));
  const adoptedRecords = archived.filter(r => r.record.status === 'adopted');
  const fosterRecords = archived.filter(r => r.record.status === 'foster');
  let rows = [];
  if (tab === 'residents') rows = activeRecords;
  else if (tab === 'adopted') rows = adoptedRecords.slice().reverse();
  else if (tab === 'foster') rows = fosterRecords.slice().reverse();
  else {
    const others = archived.filter(r => !['adopted', 'foster'].includes(r.record.status));
    rows = [...activeRecords, ...adoptedRecords.slice().reverse(), ...fosterRecords.slice().reverse(), ...others];
  }
  if (!rows.length) {
    const msg = tab === 'adopted'
      ? 'No adoptions yet. When a visitor falls for a cat, its story will be kept here forever.'
      : tab === 'foster'
        ? 'No cats in foster care right now. Cats sent to a foster home stay in the records forever.'
        : tab === 'residents' ? 'No cats in the alley right now. New cats will wander in soon.' : 'No records yet.';
    return `<div class="empty-list">${msg}</div>`;
  }
  return rows.map(({ id, record, active, cat }) => {
    const src = cat || record;
    const status = record.status || (active ? 'active' : 'active');
    const isAdopted = status === 'adopted';
    const isFoster = status === 'foster';
    const selected = active && state.selectedId === id;
    const coatShort = (src.phenotype?.patternName || 'coat') + ' · ' + (src.phenotype ? eyeDescription(src) : '');
    let meta;
    if (isAdopted) meta = `${esc(record.breedName || src.breedName)} · with ${esc(record.adopter?.name || 'a new family')}`;
    else if (isFoster) meta = `${esc(record.breedName || src.breedName)} · with ${esc(record.fosterCaregiver || 'foster carer')} at ${esc(record.fosterHome || 'foster home')}`;
    else meta = `${esc(record.breedName || src.breedName)} · ${esc(coatShort)}`;
    const stage = src.growthStage || growthStageOf(src);
    const tag = isAdopted ? 'adopted' : isFoster ? 'foster' : (stage !== 'adult' ? (GROWTH_STAGE_SHORT[stage] || stage) : ageLabel(src.ageDays));
    const name = esc(src.name || record.name);
    const icon = isAdopted ? ' 🏡' : isFoster ? ' 🏠' : '';
    return `<button class="cat-row ${selected ? 'selected' : ''} ${isAdopted ? 'adopted' : ''} ${isFoster ? 'foster' : ''}" data-act="open-cat" data-id="${id}">
      <div class="avatar">${catAvatarSVG(src, 32)}</div>
      <div class="cat-info">
        <div class="cat-name"><i class="sex ${src.sex}">${src.sex === 'f' ? '♀' : '♂'}</i> ${name}${icon}</div>
        <div class="cat-meta">${meta}</div>
      </div>
      <span class="cat-tag ${isAdopted ? 'adopted' : isFoster ? 'foster' : ''}">${esc(tag)}</span>
    </button>`;
  }).join('');
}

// ---------------- pending arrivals ----------------
export function pendingArrivalsHTML(state) {
  const pending = state.pendingArrivals || [];
  if (!pending.length) return '';
  return pending.map(p => {
    const cat = p.cat;
    if (!cat) return '';
    return `<div class="arrival-card">
      <div class="arrival-top">
        <div class="avatar">${catAvatarSVG(cat, 32)}</div>
        <div class="cat-info">
          <div class="cat-name"><i class="sex ${cat.sex}">${cat.sex === 'f' ? '♀' : '♂'}</i> ${esc(cat.name)}</div>
          <div class="cat-meta">${esc(breedDisplayName(cat))} · ${ageLabel(cat.ageDays)} · ${esc(p.originLabel || originLabel(p.originId))}</div>
        </div>
        <span class="cat-tag pending-tag">waiting</span>
      </div>
      <div class="arrival-condition">${esc(p.condition || 'Waiting at the gate for your decision.')}</div>
      <div class="arrival-actions">
        <button class="tool" data-act="open-arrival" data-id="${p.id}">🔍 Details</button>
        <button class="tool good" data-act="accept-arrival" data-id="${p.id}">✅ Accept</button>
        <button class="tool" data-act="foster-arrival" data-id="${p.id}">🤝 Foster</button>
      </div>
    </div>`;
  }).join('');
}

export function arrivalModalHTML(state, pending) {
  const cat = pending.cat;
  const ph = cat.phenotype;
  const stage = cat.growthStage || growthStageOf(cat);
  const traits = [
    ph.patternName, FUR_LENGTH_NAMES[ph.furLength], EAR_NAMES[ph.earShape], TAIL_NAMES[ph.tailShape],
    eyeDescription(cat),
  ].map(t => `<span class="trait">${esc(t)}</span>`).join('');
  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">New arrival · your decision required</div>
    <h2>${esc(pending.originLabel || originLabel(pending.originId))}</h2>
    <p>${esc(pending.originText || `${cat.name} arrived at the alley and is waiting for your decision.`)}</p>
    <div class="record-head">
      <div class="record-avatar">${catAvatarSVG(cat, 54)}</div>
      <div class="record-title">
        <h3><i class="sex ${cat.sex}">${cat.sex === 'f' ? '♀' : '♂'}</i> ${esc(cat.name)}</h3>
        <p>${esc(breedDisplayName(cat))} · ${ageLabel(cat.ageDays)} · ${esc(cat.personality.label)}</p>
        <span class="status-badge pending">⏳ Waiting for decision</span>
      </div>
    </div>
    <div class="traits">${traits}</div>
    <div class="record-grid">
      <div class="record-field"><div class="rf-label">Appearance</div><div class="rf-value">${esc(coatDescription(cat))} · ${esc(eyeDescription(cat))} eyes</div></div>
      <div class="record-field"><div class="rf-label">Life stage</div><div class="rf-value">${esc(stageLabelFor(cat))}</div></div>
      <div class="record-field"><div class="rf-label">Personality</div><div class="rf-value">${esc(cat.personality.summary || cat.personality.label)}</div></div>
      <div class="record-field"><div class="rf-label">Origin</div><div class="rf-value">${esc(pending.originLabel || originLabel(pending.originId))}</div></div>
      <div class="record-field wide"><div class="rf-label">Condition</div><div class="rf-value">${esc(pending.condition || 'Bright-eyed and cautious, waiting at the gate.')}</div></div>
    </div>
    <p>If you accept, ${esc(cat.name)} joins the alley as an active resident. If you choose foster care, a caregiver will greet ${esc(cat.name)} and lead them out to a temporary foster home; their identity, genetics, family links and full history stay in the permanent records.</p>
    <div class="modal-actions">
      <button class="tool good" data-act="accept-arrival" data-id="${pending.id}">✅ Accept into the alley</button>
      <button class="tool" data-act="foster-arrival" data-id="${pending.id}">🤝 Send to foster care</button>
    </div>
    <p class="adopt-note">The arrival stays pending until you choose; it will never be resolved automatically.</p>`;
}

// ---------------- notifications ----------------
export function notificationsModalHTML(state) {
  const list = state.notifications || [];
  const rows = list.map(n => `
    <div class="notice-item ${n.read ? '' : 'unread'}">
      <span class="notice-icon">${esc(n.icon || '🔔')}</span>
      <div class="notice-copy">
        <span>${esc(n.text)}</span>
        <span class="notice-meta">Day ${n.day ?? 1} · ${esc(n.time || '—')}${n.read ? '' : ' · new'}</span>
      </div>
    </div>`).join('');
  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">Notification history</div>
    <h2>Notices &amp; events</h2>
    <p>Arrivals, decisions, adoptions, pregnancies, births, growth stages and donations are collected here so you can catch up on anything you missed. <b>${list.length}</b> notice${list.length === 1 ? '' : 's'}.</p>
    <div class="notices-list">${rows || '<div class="empty-list">No notices yet. The alley is quiet for now.</div>'}</div>
    <div class="modal-actions">
      <button class="tool" data-act="notices-read">Mark all as read</button>
      <button class="tool primary" data-act="close-modal">Close</button>
    </div>`;
}

// ---------------- adoption modal ----------------
export function adoptionModalHTML(state, v, cat) {
  const matches = visitorMatchSummary(state, v, cat);
  const person = v.personality;
  return `
    <div class="modal-kicker">Adoption request · your decision</div>
    <h2>${esc(v.name)} would love to adopt ${esc(cat.name)}</h2>
    <p>${esc(v.name)} from the ${esc(v.familyName)} family has been watching the alley and believes ${esc(cat.name)} could be the one.</p>
    <div class="adoption-grid">
      <div class="adoption-person">
        <div class="person-face">
          <div class="person-avatar">${personAvatarSVG(v)}</div>
          <div>
            <h4>${esc(v.name)} ${esc(v.familyName)}</h4>
            <small>${person.icon} ${esc(person.label)}</small>
          </div>
        </div>
        <div class="person-meta">${esc(person.blurb)}</div>
        <div class="pref-box"><b>Looking for:</b> ${esc(v.preferenceText)}</div>
      </div>
      <div class="adoption-cat">
        <div class="person-face">
          <div class="person-avatar" style="background:#1b2b2c">${catAvatarSVG(cat, 42)}</div>
          <div>
            <h4>${esc(cat.name)} <i class="sex ${cat.sex}">${cat.sex === 'f' ? '♀' : '♂'}</i></h4>
            <small>${esc(breedDisplayName(cat))} · ${ageLabel(cat.ageDays)}</small>
          </div>
        </div>
        <div class="person-meta">${esc(coatDescription(cat))}.<br>${esc(eyeDescription(cat))} eyes · ${esc(cat.personality.label)}</div>
        <div class="pref-box"><b>Why ${esc(cat.name)}?</b><br>${matches.map(m => '• ' + esc(m)).join('<br>') || '• A special connection at first sight.'}</div>
      </div>
    </div>
    <p style="margin-top:4px">If you approve, ${esc(v.name)} will crouch down, gently pet ${esc(cat.name)}, and lead them out of the alley to a new home. If you decline, ${esc(v.name)} leaves and ${esc(cat.name)} stays in the colony.</p>
    <div class="modal-actions">
      <button class="tool good" data-act="accept-adoption" data-id="${v.id}">🏡 Accept adoption</button>
      <button class="tool danger" data-act="reject-adoption" data-id="${v.id}">✋ Decline — keep ${esc(cat.name)} here</button>
    </div>
    <p class="adopt-note">You always have the final say. The simulation is paused until you decide.</p>`;
}

// ---------------- records list modal ----------------
export function recordsModalHTML(state, filter = 'all') {
  const all = Object.values(state.records);
  const active = all.filter(r => state.cats.some(c => c.id === r.id));
  const adopted = all.filter(r => r.status === 'adopted').sort((a, b) => (b.adoptedDay || 0) - (a.adoptedDay || 0));
  const foster = all.filter(r => r.status === 'foster').sort((a, b) => (b.fosteredAtDay || 0) - (a.fosteredAtDay || 0));
  let list;
  if (filter === 'active') list = active.map(r => ({ r, active: true }));
  else if (filter === 'adopted') list = adopted.map(r => ({ r, active: false }));
  else if (filter === 'foster') list = foster.map(r => ({ r, active: false }));
  else list = [
    ...active.map(r => ({ r, active: true })),
    ...adopted.map(r => ({ r, active: false })),
    ...foster.map(r => ({ r, active: false })),
    ...all.filter(r => !state.cats.some(c => c.id === r.id) && !['adopted', 'foster'].includes(r.status)).map(r => ({ r, active: false })),
  ];
  const rows = list.map(({ r, active: isActive }) => {
    const cat = isActive ? catById(state, r.id) : null;
    const src = cat || r;
    const name = esc(src.name || r.name);
    const isAdopted = r.status === 'adopted';
    const isFoster = r.status === 'foster';
    const sub = isAdopted
      ? `Adopted by ${esc(r.adopter?.name || 'a visitor')} · ${esc(r.adopter?.family || '')} · Day ${r.adoptedDay ?? '—'}`
      : isFoster
        ? `In foster care with ${esc(r.fosterCaregiver || 'a caregiver')} at ${esc(r.fosterHome || 'a foster home')} · Day ${r.fosteredAtDay ?? '—'}`
        : `${esc(breedDisplayName(src))} · ${ageLabel(src.ageDays)} · living in the alley`;
    return `<button class="cat-row ${isAdopted ? 'adopted' : ''} ${isFoster ? 'foster' : ''}" data-act="record-open" data-id="${r.id}" data-filter="${filter}">
      <div class="avatar">${catAvatarSVG(src, 32)}</div>
      <div class="cat-info">
        <div class="cat-name"><i class="sex ${src.sex}">${src.sex === 'f' ? '♀' : '♂'}</i> ${name}${isAdopted ? ' 🏡' : isFoster ? ' 🏠' : ''}</div>
        <div class="cat-meta">${esc(sub)}</div>
      </div>
      <span class="cat-tag ${isAdopted ? 'adopted' : isFoster ? 'foster' : ''}">${isAdopted ? 'adopted' : isFoster ? 'foster' : 'resident'}</span>
    </button>`;
  }).join('');
  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">Permanent database</div>
    <h2>Cat records, adoption &amp; foster history</h2>
    <p>Every cat keeps a permanent identity here — even after leaving for a new home or foster care. <b>${all.length}</b> record${all.length === 1 ? '' : 's'} · <b>${adopted.length}</b> adopted · <b>${foster.length}</b> in foster care · <b>${active.length}</b> in the alley.</p>
    <div class="tabs" style="margin:10px 0 11px">
      <button class="tab ${filter === 'all' ? 'active' : ''}" data-act="records-filter" data-filter="all">All (${all.length})</button>
      <button class="tab ${filter === 'active' ? 'active' : ''}" data-act="records-filter" data-filter="active">Residents (${active.length})</button>
      <button class="tab ${filter === 'adopted' ? 'active' : ''}" data-act="records-filter" data-filter="adopted">Adopted (${adopted.length})</button>
      <button class="tab ${filter === 'foster' ? 'active' : ''}" data-act="records-filter" data-filter="foster">Foster (${foster.length})</button>
    </div>
    <div class="roster" style="max-height:min(46vh,380px)">${rows || '<div class="empty-list">No records in this view yet.</div>'}</div>`;
}

// ---------------- single record modal ----------------
export function recordModalHTML(state, id, back = null) {
  const rec = state.records[id];
  const cat = catById(state, id);
  const src = cat || rec;
  if (!src) return `<button class="modal-close" data-act="close-modal">✕</button><h2>Record not found</h2>`;
  const isAdopted = rec?.status === 'adopted';
  const isFoster = rec?.status === 'foster';
  const ph = src.phenotype;
  const genome = src.genome;
  const name = esc(src.name);
  const origin = originLabel(src.origin);
  const stage = src.growthStage || growthStageOf(src);
  const parents = rec ? getParentRecords(state, rec) : { mother: null, father: null };
  const parentIds = [];
  if (rec) {
    for (const pid of [rec.motherId, rec.fatherId, ...(rec.parents || [])]) {
      if (pid && !parentIds.includes(pid)) parentIds.push(pid);
    }
  }
  const knownParents = parentIds.filter(pid => state.records[pid]).map(pid => state.records[pid]);
  const unknownParents = parentIds.filter(pid => !state.records[pid]);
  const siblings = rec ? getSiblings(state, rec) : [];
  const siblingIds = new Set(siblings.map(s => s.id));
  if (rec?.siblingsIds) for (const sid of rec.siblingsIds) if (state.records[sid]) siblingIds.add(sid);
  if (cat?.siblingsIds) for (const sid of cat.siblingsIds) if (state.records[sid]) siblingIds.add(sid);
  const siblingList = [...siblingIds].map(sid => state.records[sid]).filter(Boolean);
  const childIds = new Set([...(rec?.childrenIds || []), ...(cat?.childrenIds || [])]);
  const childList = [...childIds].map(cid => state.records[cid]).filter(Boolean);

  const chip = (r) => `<button class="family-chip" data-act="record-open" data-id="${r.id}" data-filter="${back || ''}">${esc(r.name)} <small>${r.status === 'adopted' ? '🏡' : r.status === 'foster' ? '🏠' : r.sex === 'f' ? '♀' : '♂'}</small></button>`;
  const familySection = (title, list, emptyText) => `
    <div class="record-section">
      <h4>${title}</h4>
      <div class="chip-list">${list.length ? list.map(chip).join('') : `<span class="family-chip" style="opacity:.65">${emptyText}</span>`}</div>
    </div>`;

  const genes = genome ? genomeRows(genome).map(([label, value]) => `<div><span style="color:#7f9185">${esc(label)}:</span> <b>${esc(value)}</b></div>`).join('') : '';
  const fosterEntry = isFoster ? [...(rec.fosterHistory || [])].reverse()[0] : null;
  const fosterBanner = isFoster ? `
    <div class="foster-banner">
      <h4>🏠 In temporary foster care</h4>
      <p><b>${esc(fosterEntry?.caregiver || rec.fosterCaregiver || 'A foster caregiver')}</b> · ${esc(fosterEntry?.home || rec.fosterHome || 'A foster home')}</p>
      <p>${esc(fosterEntry?.reason || 'Temporary foster care for protection and looking after their needs.')}</p>
      <p>Placed on <b>Day ${fosterEntry?.day ?? rec.fosteredAtDay ?? '—'}</b> at ${esc(fosterEntry?.time || rec.fosteredAt || '—')}, when ${name} was ${esc(rec.ageAtFosterLabel || ageLabel(rec.ageAtFoster ?? src.ageDays))} old.</p>
      ${rec.condition ? `<p>Condition on arrival: ${esc(rec.condition)}</p>` : ''}
    </div>` : '';
  const adoptionBanner = isAdopted && rec.adopter ? `
    <div class="adoption-banner">
      <h4>🏡 Adopted — living with a new family</h4>
      <p><b>${esc(rec.adopter.name)} ${esc(rec.adopter.family)}</b> · ${esc(rec.adopter.personality || '')}</p>
      <p>${esc(rec.adopter.blurb || '')}</p>
      <p>Adopted on <b>Day ${rec.adoptedDay ?? '—'}</b> at ${esc(rec.adoptedAt || '—')}, when ${name} was ${esc(rec.ageAtAdoptionLabel || '—')} old.</p>
      ${rec.adopter.preference ? `<p>They had been looking for: ${esc(rec.adopter.preference)}</p>` : ''}
    </div>` : '';

  const historySection = (title, items, renderItem) => items.length
    ? `<div class="record-section"><h4>${title}</h4><div class="history-list">${items.map(renderItem).join('')}</div></div>`
    : '';
  const growthHistory = Array.isArray(rec?.growthHistory) ? rec.growthHistory : [];
  const pregnancyHistory = Array.isArray(rec?.pregnancyHistory) ? rec.pregnancyHistory : [];
  const litterHistory = Array.isArray(rec?.litterHistory) ? rec.litterHistory : [];
  const fosterHistory = Array.isArray(rec?.fosterHistory) ? rec.fosterHistory : [];
  const adoptionHistory = Array.isArray(rec?.adoptionHistory) ? rec.adoptionHistory : [];
  const adoptionAttempts = Array.isArray(rec?.adoptionAttempts) ? rec.adoptionAttempts : [];
  const arrivalHistory = Array.isArray(rec?.arrivalHistory) ? rec.arrivalHistory : [];

  const growthSection = historySection('Growth history', growthHistory,
    e => `<div class="history-item"><b>${esc(e.label || GROWTH_STAGE_LABELS[e.stage] || e.stage)}</b><span>Day ${e.day ?? '—'} · ${esc(e.time || '—')}</span></div>`);
  const pregnancySection = historySection('Pregnancy history', pregnancyHistory,
    e => `<div class="history-item"><b>${esc(e.fatherName || 'Unknown father')}</b><span>Due Day ${e.dueDay ?? '—'} at ${esc(e.dueTime || '—')}${e.status === 'birthed' ? ` · birthed Day ${e.birthDay ?? '—'} at ${esc(e.birthTime || '—')} with ${e.litterSize ?? '—'} kitten${e.litterSize === 1 ? '' : 's'}` : ' · expecting'}</span></div>`);
  const litterSection = historySection('Litters & births', litterHistory,
    e => `<div class="history-item"><b>${e.size ?? 0} kitten${e.size === 1 ? '' : 's'}${e.fatherName ? ` with ${esc(e.fatherName)}` : ''}</b><span>Day ${e.day ?? '—'} at ${esc(e.time || '—')}${e.litterId ? ` · litter ${esc(e.litterId)}` : ''}</span></div>`);
  const fosterSection = historySection('Foster care history', fosterHistory,
    e => `<div class="history-item"><b>${esc(e.home || 'Foster home')} · ${esc(e.caregiver || 'Caregiver')}</b><span>Day ${e.day ?? '—'} at ${esc(e.time || '—')}${e.reason ? ` · ${esc(e.reason)}` : ''}</span></div>`);
  const adoptionSection = historySection('Adoption history', adoptionHistory,
    e => `<div class="history-item"><b>Adopted by ${esc(e.adopter || 'a visitor')}${e.family ? ` (${esc(e.family)})` : ''}</b><span>Day ${e.day ?? '—'} at ${esc(e.time || '—')}${e.ageAtAdoption ? ` · age ${esc(e.ageAtAdoption)}` : ''}</span></div>`);
  const attemptsSection = historySection('Adoption requests', adoptionAttempts,
    e => `<div class="history-item"><b>${esc(e.visitor || 'Visitor')} · ${esc(e.outcome || 'request')}</b><span>Day ${e.day ?? '—'} at ${esc(e.time || '—')}${e.detail ? ` · ${esc(e.detail)}` : ''}</span></div>`);
  const arrivalSection = historySection('Arrival &amp; decisions', arrivalHistory,
    e => `<div class="history-item"><b>${esc(e.text || e.type || 'Arrival')}</b><span>Day ${e.day ?? '—'} at ${esc(e.time || '—')}</span></div>`);

  const preg = cat?.pregnancy;
  const statusLabel = isAdopted ? '🏡 Adopted' : isFoster ? '🏠 In foster care' : '🐾 Living in the alley';
  const statusClass = isAdopted ? 'adopted' : isFoster ? 'foster' : 'active';

  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">Individual cat record · ${esc(src.id)}</div>
    <div class="record-head">
      <div class="record-avatar">${catAvatarSVG(src, 54)}</div>
      <div class="record-title">
        <h3><i class="sex ${src.sex}">${src.sex === 'f' ? '♀' : '♂'}</i> ${name}</h3>
        <p>${esc(breedDisplayName(src))} · ${esc(src.personality.label)}</p>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>
    </div>
    ${fosterBanner}${adoptionBanner}
    <div class="record-grid">
      <div class="record-field"><div class="rf-label">Age</div><div class="rf-value">${ageLabel(src.ageDays)} (${Math.floor(src.ageDays)} days)</div></div>
      <div class="record-field"><div class="rf-label">Birth date</div><div class="rf-value">${src.birthDay >= 1 ? 'Day ' + src.birthDay + (src.birthTime ? ' at ' + esc(src.birthTime) : '') : 'Before the alley'}</div></div>
      <div class="record-field"><div class="rf-label">Life stage</div><div class="rf-value">${esc(stageLabelFor(src))}${src.litterSize ? ` · litter of ${src.litterSize}` : ''}</div></div>
      <div class="record-field"><div class="rf-label">Breed</div><div class="rf-value">${esc(breedDisplayName(src))}${src.breed !== 'mixed' ? ` · ${esc(BREEDS[src.breed]?.origin || '')}` : ''}${src.gen > 0 ? ` · gen ${src.gen}` : ''}</div></div>
      <div class="record-field"><div class="rf-label">Sex</div><div class="rf-value">${src.sex === 'f' ? 'Female' : 'Male'}</div></div>
      <div class="record-field"><div class="rf-label">Eyes</div><div class="rf-value">${esc(eyeDescription(src))}</div></div>
      <div class="record-field"><div class="rf-label">Origin</div><div class="rf-value">${esc(origin)}${cat ? ` · ${esc(actionLabel(cat))}` : ''}</div></div>
      <div class="record-field"><div class="rf-label">Personality</div><div class="rf-value">${esc(src.personality.summary || src.personality.label)}</div></div>
      <div class="record-field wide"><div class="rf-label">Coat color &amp; pattern</div><div class="rf-value">${esc(coatDescription(src))}</div></div>
      <div class="record-field wide"><div class="rf-label">Fur / ears / tail / body</div><div class="rf-value">${esc(ph ? `${FUR_LENGTH_NAMES[ph.furLength]}, ${EAR_NAMES[ph.earShape]}, ${TAIL_NAMES[ph.tailShape]}, ${BODY_NAMES[ph.bodyShape]}` : '—')}</div></div>
      <div class="record-field wide"><div class="rf-label">Temperament</div><div class="rf-value">${esc(src.personality.summary || '')} — ${esc(src.personality.label)}</div></div>
      ${preg ? `<div class="record-field wide"><div class="rf-label">Pregnancy</div><div class="rf-value">Expecting a litter with ${esc(preg.fatherName || 'an unknown father')} · due Day ${preg.dueDay} at ${esc(preg.dueTime || '18:00')} · ${Math.round((preg.progress || 0) * 100)}% along</div></div>` : ''}
      ${rec?.condition ? `<div class="record-field wide"><div class="rf-label">Condition on arrival</div><div class="rf-value">${esc(rec.condition)}</div></div>` : ''}
    </div>
    ${familySection('Parents', knownParents, knownParents.length ? '' : (unknownParents.length ? 'Parents live outside the alley' : 'No parents recorded — joined the alley on its own'))}
    ${familySection('Siblings', siblingList, 'No known siblings in the records')}
    ${familySection('Kittens', childList, 'No kittens recorded yet')}
    ${growthSection}
    ${pregnancySection}
    ${litterSection}
    ${fosterSection}
    ${adoptionSection}
    ${attemptsSection}
    ${arrivalSection}
    <div class="record-section">
      <h4>Genetic characteristics</h4>
      <div class="gene-grid">${genes || '<span>No genetic data</span>'}</div>
    </div>
    <div class="modal-actions">
      ${back ? `<button class="tool" data-act="records-back" data-filter="${esc(back)}">← Back to records</button>` : ''}
      ${!isAdopted && !isFoster && cat ? `<button class="tool primary" data-act="record-focus" data-id="${cat.id}">🎯 Follow in the alley</button>` : ''}
      <button class="tool" data-act="close-modal">Close</button>
    </div>`;
}

// ---------------- shop modal ----------------
export function shopModalHTML(state) {
  const money = state.resources.money;
  const items = Object.values(UPGRADES).map(u => {
    const owned = !!state.upgrades[u.id];
    const afford = money >= u.price;
    return `<div class="shop-item">
      <div class="shop-icon">${u.icon}</div>
      <div class="shop-copy"><b>${esc(u.name)}</b><span>${esc(u.desc)}</span></div>
      ${owned
    ? `<span class="cat-tag">Installed ✓</span>`
    : `<button class="tool shop-buy ${afford ? 'good' : ''}" data-act="buy-upgrade" data-id="${u.id}" ${afford ? '' : 'disabled'}>$${u.price}</button>`}
    </div>`;
  }).join('');
  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">Alley improvements</div>
    <h2>Make the alley a better home</h2>
    <p>You have <b style="color:#d9ec9b">$${money}</b>. Money comes from donations that appear in the alley — click them to collect. Upgrades are permanent for this colony.</p>
    ${items}
    <p class="adopt-note">Food and water bowls are refilled directly in the alley by clicking them or using the toolbar.</p>`;
}

// ---------------- litter modal ----------------
export function litterModalHTML(state, mom, dad, kids) {
  const kits = kids.map(k => {
    return `<button class="litter-kit" data-act="record-open" data-id="${k.id}" data-filter="">
      ${catAvatarSVG(k, 38)}
      <b>${esc(k.name)}</b>
      <small>${esc(breedDisplayName(k))}<br>${esc(k.phenotype.patternName)} · ${esc(k.phenotype.eyeName)} eyes</small>
    </button>`;
  }).join('');
  return `
    <button class="modal-close" data-act="close-modal" aria-label="Close">✕</button>
    <div class="modal-kicker">New litter in the alley</div>
    <h2>${esc(mom.name)} &amp; ${esc(dad.name)} are parents! 💗</h2>
    <p>A litter of <b>${kids.length}</b> has arrived. Each kitten inherited a unique mix of genes from both parents — coat, pattern, eyes, ears, tail and body shape. They will all stay together in the shared nursery box on Day 1 while ${esc(mom.name)} nurses them, then follow her, explore and grow into adults on Day 4.</p>
    <div class="litter-row">${kits}</div>
    <p class="adopt-note">Click a kitten to open its permanent record. Litters can have 1–9 genetically unique kittens, and every family link stays in the records forever.</p>
    <div class="modal-actions">
      <button class="tool primary" data-act="close-modal">Meet the kittens in the alley</button>
    </div>`;
}
