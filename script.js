// LifeLine Mesh — Main Script (Clean v4)

// ── DATABASE ──────────────────────────────────────────────────────────────
const DB = {
  get:    (k, def=[])  => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  set:    (k, v)       => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  getObj: (k, def={})  => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } }
};

// ── TOAST ─────────────────────────────────────────────────────────────────
function showToast(msg, type='') {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id='toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.className = 'toast show ' + type;
  clearTimeout(window._tt);
  window._tt = setTimeout(() => { el.className = 'toast'; }, 3200);
}

// ── ACHIEVEMENTS ──────────────────────────────────────────────────────────
const ACHIEVEMENTS = [
  { id:'first_sos',    icon:'🚨', name:'First Responder', desc:'Sent first SOS',      xp:50  },
  { id:'five_sos',     icon:'🔥', name:'Emergency Pro',   desc:'Sent 5 SOS alerts',   xp:150 },
  { id:'joined',       icon:'📡', name:'Mesh Member',     desc:'Joined the network',  xp:30  },
  { id:'photo_sos',    icon:'📸', name:'Eyewitness',      desc:'Sent photo SOS',      xp:80  },
  { id:'posted',       icon:'📢', name:'Community Voice', desc:'Posted first update', xp:40  },
  { id:'ten_posts',    icon:'🏆', name:'InfoHero',        desc:'Posted 10 updates',   xp:200 },
  { id:'resource_add', icon:'📦', name:'Supplier',        desc:'Added a resource',    xp:60  },
  { id:'navigator',    icon:'🗺',  name:'Navigator',       desc:'Reported map issue',  xp:45  },
];

const LEVELS = [
  { level:1, name:'Survivor',    min:0   },
  { level:2, name:'Helper',      min:100 },
  { level:3, name:'Responder',   min:250 },
  { level:4, name:'Coordinator', min:500 },
  { level:5, name:'Mesh Leader', min:900 },
];

// ── GAMIFICATION ──────────────────────────────────────────────────────────
const GS = {
  getProfile() {
    return DB.getObj('profile', { name:'Anonymous', xp:0, unlocked:[], sosSent:0, postCount:0 });
  },
  saveProfile(p) { DB.set('profile', p); },

  addXP(amount, reason) {
    const p = this.getProfile();
    p.xp = (p.xp||0) + amount;
    this.saveProfile(p);
    showToast('+' + amount + ' XP — ' + reason, 'success');
    this.refreshUI();
  },

  unlock(id) {
    const p = this.getProfile();
    if ((p.unlocked||[]).includes(id)) { this.addXP(20, 'SOS Sent'); return; }
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;
    p.unlocked = p.unlocked || [];
    p.unlocked.push(id);
    p.xp = (p.xp||0) + ach.xp;
    this.saveProfile(p);
    showToast('🏅 Badge: ' + ach.name + ' (+' + ach.xp + ' XP)', 'success');
    this.refreshUI();
  },

  getLevel(xp) {
    for (let i = LEVELS.length-1; i >= 0; i--) { if (xp >= LEVELS[i].min) return LEVELS[i]; }
    return LEVELS[0];
  },

  getNextLevel(xp) {
    for (let i = 0; i < LEVELS.length; i++) { if (xp < LEVELS[i].min) return LEVELS[i]; }
    return null;
  },

  refreshUI() {
    const el = document.getElementById('xp-widget');
    if (!el) return;
    const p    = this.getProfile();
    const lv   = this.getLevel(p.xp||0);
    const next = this.getNextLevel(p.xp||0);
    const pct  = next ? Math.round(((p.xp - lv.min) / (next.min - lv.min)) * 100) : 100;
    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
        '<span style="font-size:13px;font-weight:600;color:#003087">Level ' + lv.level + ' — ' + lv.name + '</span>' +
        '<span style="font-size:13px;font-weight:700">' + (p.xp||0) + ' XP</span>' +
      '</div>' +
      '<div class="xp-bar-wrap"><div class="xp-bar" style="width:' + pct + '%"></div></div>' +
      '<div style="font-size:11px;color:#888;margin-top:4px">' +
        (next ? (next.min - p.xp) + ' XP to ' + next.name : 'MAX LEVEL 🏆') +
      '</div>';
  }
};

// ── JOIN NETWORK ──────────────────────────────────────────────────────────
function joinNetwork() {
  GS.unlock('joined');
  showToast('📡 Connected to Local Disaster Mesh Network', 'success');
  const btn = document.getElementById('joinBtn');
  if (btn) {
    btn.textContent = '✅ CONNECTED';
    btn.disabled = true;
  }
}

// ── PRIORITY SELECTION ────────────────────────────────────────────────────
let selectedPriority = 'P1';

function selectPriority(p) {
  selectedPriority = p;
  document.querySelectorAll('.p-option').forEach(el => el.classList.remove('active'));
  const sel = document.querySelector('.p-option[data-p="' + p + '"]');
  if (sel) sel.classList.add('active');
  const t = document.getElementById('sosType');
  if (t) updatePrecautions(t.value);
}

// ── PRECAUTIONS ───────────────────────────────────────────────────────────
const PRECAUTIONS = {
  'Medical Emergency':['Keep the person calm and still','Check breathing and pulse','Do not move if spine injury suspected','Apply pressure to any bleeding','Call rescue via SOS immediately'],
  'Person Trapped':   ['Do NOT remove debris without tools','Tap on pipes to help rescuers locate you','Cover mouth with cloth against dust','Turn off gas/electricity if safely reachable','Signal location visually from window/roof'],
  'Need Food/Water':  ['Ration existing supplies carefully','Avoid drinking flood or stagnant water','Check Resources tab for relief camps','Signal from elevated position for visibility','Conserve phone battery for emergencies only'],
  'Need Rescue':      ['Stay put — moving increases risk','Use bright fabric to signal rescuers','Whistle in groups of 3 (distress signal)','Share GPS coordinates via SOS form','Light fire if safe to create visible smoke'],
  'Fire Hazard':      ['Evacuate immediately — leave belongings','Crawl low under smoke to exit','Close doors behind you to slow fire','Never use elevators during fire','Meet at assembly point outside building'],
  'Flood':            ['Move to higher ground IMMEDIATELY','Never walk through flowing floodwater','Switch off electricity at mains if safe','Take documents, medicine, water, phone','Avoid storm drains — fatal suction risk'],
};

function updatePrecautions(type) {
  const el = document.getElementById('precautionList');
  if (!el) return;
  const steps = PRECAUTIONS[type] || PRECAUTIONS['Medical Emergency'];
  el.innerHTML = steps.map((s,i) =>
    '<li><span class="step-num">' + (i+1) + '</span><span>' + s + '</span></li>'
  ).join('');
}

// ── SOS FEED ──────────────────────────────────────────────────────────────
function renderSOSFeed() {
  const el = document.getElementById('sosFeed');
  if (!el) return;
  const all = DB.get('sos_messages', []);
  if (!all.length) {
    el.innerHTML = '<p style="color:#888;font-size:12px;text-align:center;padding:20px">No SOS messages yet</p>';
    return;
  }
  const pTag = { P1:'tag-p1', P2:'tag-p2', P3:'tag-p3', P4:'tag-p4' };
  el.innerHTML = all.slice(0,10).map(s =>
    '<div class="msg-item ' + s.priority.toLowerCase() + '">' +
      '<div class="msg-top">' +
        '<span class="tag ' + (pTag[s.priority]||'tag-p4') + '">' + s.priority + ' — ' + s.type + '</span>' +
        '<span class="msg-meta">' + (s.time||'') + '</span>' +
      '</div>' +
      '<div class="msg-body">' + s.message + '</div>' +
      (s.lat ? '<div class="msg-meta">📍 ' + s.lat.toFixed(4) + '°N, ' + s.lng.toFixed(4) + '°E · ' + (s.hops||0) + ' hops</div>' : '') +
    '</div>'
  ).join('');
}

// ── CAMERA ────────────────────────────────────────────────────────────────
let cameraStream = null;
let capturedPhotoData = null;

async function startCamera() {
  try {
    const video = document.getElementById('cameraPreview');
    if (!video) return;
    cameraStream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' }, audio:false });
    video.srcObject = cameraStream;
    video.style.display = 'block';
    video.play();
    const cb = document.getElementById('captureBtn');
    const sb = document.getElementById('startCamBtn');
    if (cb) cb.style.display = 'inline-block';
    if (sb) sb.style.display = 'none';
  } catch(e) {
    showToast('Camera access denied or unavailable', 'danger');
  }
}

function capturePhoto() {
  const video  = document.getElementById('cameraPreview');
  const canvas = document.getElementById('photoCanvas');
  if (!video || !canvas) return;
  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  capturedPhotoData = canvas.toDataURL('image/jpeg', 0.7);
  const thumb = document.getElementById('photoThumb');
  if (thumb) { thumb.src = capturedPhotoData; thumb.style.display = 'block'; }
  if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
  video.style.display = 'none';
  const cb = document.getElementById('captureBtn');
  const sb = document.getElementById('startCamBtn');
  if (cb) cb.style.display = 'none';
  if (sb) sb.style.display = 'inline-block';
  showToast('📸 Photo captured! Will be sent with SOS.', 'success');
}

// ── COMMUNITY UPDATES ─────────────────────────────────────────────────────
function postUpdate() {
  const text = document.getElementById('updateText');
  if (!text || !text.value.trim()) { showToast('⚠ Write something before posting', 'danger'); return; }
  const update = {
    id:     Date.now(),
    text:   text.value.trim(),
    time:   new Date().toLocaleTimeString(),
    date:   new Date().toLocaleDateString(),
    author: GS.getProfile().name || 'Anonymous',
  };
  const all = DB.get('community_updates', []);
  all.unshift(update);
  DB.set('community_updates', all.slice(0,100));
  const p = GS.getProfile();
  p.postCount = (p.postCount||0) + 1;
  GS.saveProfile(p);
  if (p.postCount === 1) GS.unlock('posted'); else GS.addXP(15, 'Community Post');
  if (p.postCount >= 10) GS.unlock('ten_posts');
  text.value = '';
  renderUpdates();
  showToast('📢 Update broadcast to mesh!', 'success');
}

function renderUpdates() {
  const el = document.getElementById('updatesFeed');
  if (!el) return;
  const all = DB.get('community_updates', []);
  if (!all.length) {
    el.innerHTML = '<p style="color:#888;font-size:12px;text-align:center;padding:20px">No updates yet — be the first!</p>';
    return;
  }
  el.innerHTML = all.map(u =>
    '<div class="msg-item">' +
      '<div class="msg-top">' +
        '<span style="font-size:12px;color:#003087;font-weight:600">📢 ' + u.author + '</span>' +
        '<span class="msg-meta">' + u.time + '</span>' +
      '</div>' +
      '<div class="msg-body">' + u.text + '</div>' +
    '</div>'
  ).join('');
}

// ── RESOURCES ─────────────────────────────────────────────────────────────
const RES_ICONS = { Water:'💧', Food:'🍱', Medicine:'💊', Shelter:'🏠', Rescue:'🚁', Other:'📦' };

function addResource() {
  const name = document.getElementById('resName');
  const loc  = document.getElementById('resLoc');
  const type = document.getElementById('resType');
  if (!name||!loc||!name.value.trim()||!loc.value.trim()) {
    showToast('⚠ Fill in name and location', 'danger'); return;
  }
  const res = { id:Date.now(), name:name.value.trim(), loc:loc.value.trim(), type:type.value, status:'open', time:new Date().toLocaleTimeString() };
  const all = DB.get('resources', []);
  all.unshift(res);
  DB.set('resources', all.slice(0,50));
  GS.unlock('resource_add');
  name.value = ''; loc.value = '';
  renderResources();
  showToast('📦 Resource added to network!', 'success');
}

function renderResources() {
  const el = document.getElementById('resourceFeed');
  if (!el) return;
  const seed = [
    { id:'s1', name:'Clean Water Station', loc:'Govt. School, Sector 4', type:'Water',    status:'open',    time:'08:30 AM' },
    { id:'s2', name:'Food Relief Camp',    loc:'City Stadium Gate 2',    type:'Food',     status:'open',    time:'09:00 AM' },
    { id:'s3', name:'Medical Aid Post',    loc:'Primary Health Centre',  type:'Medicine', status:'limited', time:'07:45 AM' },
    { id:'s4', name:'Emergency Shelter',   loc:'Town Hall, Main Road',   type:'Shelter',  status:'open',    time:'06:00 AM' },
  ];
  const all = [...seed, ...DB.get('resources', [])];
  el.innerHTML = all.map(r =>
    '<div class="resource-card">' +
      '<span class="rc-icon">' + (RES_ICONS[r.type]||'📦') + '</span>' +
      '<div style="flex:1">' +
        '<div class="rc-name">' + r.name + '</div>' +
        '<div class="rc-loc">📍 ' + r.loc + ' · ' + r.time + '</div>' +
      '</div>' +
      '<span class="status-pill ' + r.status + '">' + r.status.toUpperCase() + '</span>' +
    '</div>'
  ).join('');
}

// ── LEADERBOARD ───────────────────────────────────────────────────────────
function renderLeaderboard() {
  const el = document.getElementById('leaderboard');
  if (!el) return;
  const myProfile = GS.getProfile();
  const seed = [
    { name:'Priya S.',  xp:840, badge:'🏆' },
    { name:'Arjun K.',  xp:720, badge:'🔥' },
    { name:'Meera R.',  xp:510, badge:'⭐' },
    { name:'Vikram N.', xp:390, badge:'📡' },
  ];
  const all = [...seed, { name:'You (' + myProfile.name + ')', xp:myProfile.xp||0, badge:'👤' }]
    .sort((a,b) => b.xp - a.xp);
  const rc = ['gold','silver','bronze'];
  el.innerHTML = all.map((u,i) =>
    '<div class="lb-row" style="' + (u.name.startsWith('You') ? 'border-color:#003087;background:#f0f4ff' : '') + '">' +
      '<span class="lb-rank ' + (rc[i]||'') + '">#' + (i+1) + '</span>' +
      '<span style="font-size:16px">' + u.badge + '</span>' +
      '<span class="lb-name">' + u.name + '</span>' +
      '<span class="lb-pts">' + u.xp + ' XP</span>' +
    '</div>'
  ).join('');
}

// ── ACHIEVEMENTS RENDER ───────────────────────────────────────────────────
function renderAchievements() {
  const el = document.getElementById('achievementsPanel');
  if (!el) return;
  const p = GS.getProfile();
  el.innerHTML = ACHIEVEMENTS.map(a =>
    '<div class="achievement ' + ((p.unlocked||[]).includes(a.id) ? 'unlocked' : '') + '">' +
      '<span class="ach-icon">' + a.icon + '</span>' +
      '<span>' + a.name + '</span>' +
      '<span style="font-size:9px;color:#003087">' + a.xp + ' XP</span>' +
    '</div>'
  ).join('');
}

// ── MAP INIT ──────────────────────────────────────────────────────────────
function initMap() {
  if (typeof L === 'undefined') return;
  const map = L.map('map').setView([12.9716, 77.5946], 13);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    subdomains:'abcd', maxZoom:19
  }).addTo(map);

  function colIcon(color) {
    return L.divIcon({
      className: '',
      html: '<div style="width:14px;height:14px;border-radius:50%;background:' + color + ';border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
      iconSize:[14,14], iconAnchor:[7,7]
    });
  }

  const seeds = [
    { latlng:[12.9750,77.5990], color:'#c0392b', label:'🔴 P1 — Trapped person near market' },
    { latlng:[12.9700,77.5870], color:'#e67e22', label:'🟠 P2 — Medical emergency, Sector 4' },
    { latlng:[12.9660,77.6010], color:'#d4ac0d', label:'🟡 P3 — Bridge collapsed NH-44' },
    { latlng:[12.9640,77.5950], color:'#1e8449', label:'🟢 P4 — Water at Govt. School' },
    { latlng:[12.9800,77.5900], color:'#2471a3', label:'🔵 P5 — Relief camp at City Stadium' },
  ];
  seeds.forEach(s => L.marker(s.latlng, { icon:colIcon(s.color) }).addTo(map).bindPopup(s.label));

  DB.get('sos_messages', []).forEach(s => {
    if (!s.lat) return;
    const colors = { P1:'#c0392b', P2:'#e67e22', P3:'#d4ac0d', P4:'#1e8449' };
    L.marker([s.lat, s.lng], { icon:colIcon(colors[s.priority]||'#2471a3') })
      .addTo(map)
      .bindPopup('<b>' + s.priority + ' — ' + s.type + '</b><br>' + s.message);
  });

  map.on('click', function(e) {
    L.popup().setLatLng(e.latlng).setContent(
      '<div style="font-size:12px;min-width:160px">' +
        '<b style="color:#003087">📍 Report Incident</b><br>' +
        '<span style="color:#888">' + e.latlng.lat.toFixed(4) + '°N, ' + e.latlng.lng.toFixed(4) + '°E</span><br><br>' +
        '<button onclick="reportMapIssue(' + e.latlng.lat + ',' + e.latlng.lng + ')" ' +
          'style="width:100%;padding:7px;background:#003087;color:white;border:none;border-radius:3px;cursor:pointer;font-size:12px;font-weight:600">' +
          'Report Issue' +
        '</button>' +
      '</div>'
    ).openOn(map);
  });

  window._leafletMap = map;
}

function reportMapIssue(lat, lng) {
  GS.unlock('navigator');
  showToast('📍 Issue reported at ' + lat.toFixed(3) + ', ' + lng.toFixed(3), 'success');
  if (window._leafletMap) window._leafletMap.closePopup();
}

// ── INIT ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  try { GS.refreshUI(); } catch(e){}
  try { renderSOSFeed(); } catch(e){}
  try { renderUpdates(); } catch(e){}
  try { renderResources(); } catch(e){}
  try { renderLeaderboard(); } catch(e){}
  try { renderAchievements(); } catch(e){}
  try { if (document.getElementById('map')) initMap(); } catch(e){}
  try {
    var st = document.getElementById('sosType');
    if (st) {
      updatePrecautions(st.value);
      st.addEventListener('change', function(e){ updatePrecautions(e.target.value); });
    }
  } catch(e){}
  try { selectPriority('P1'); } catch(e){}
});