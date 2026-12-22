// Three Hangout Clubhouses on verified clear Shukhobrishti plots +
// Group Enrollment Lobby, Live Call/Invite Notifications, Real Mic/Voice Visualizer &
// FIXED, FULL PLAYABLE:
//  1. UNO Club (1190, 260)       -> 2-4 players (4 recommended), fixed UNO call & AI timer safety!
//  2. Ludo Club (1175, 850)      -> 2-4 players (4 recommended), fixed token coords, auto-move single option, safe stars!
//  3. Hide & Seek Club (1248,270)-> 3-6 players (5 recommended), local scatter around club, 4m generous Tag + HUD Tag btn!
import * as T from 'three';
import {makeAvatar,skinTones} from './avatar.js';
import {sfx} from './roblox.js';

export const CLUB_SPOTS = {
  uno:      { x: 1190, z: 260 },
  ludo:     { x: 1175, z: 850 },
  hideseek: { x: 1248, z: 270 },
};

const NEIGHBOUR_POOL = ['Maya', 'Rohan', 'Kabir', 'Ananya', 'Vikram', 'Zoya', 'Arjun', 'Tara'];

function clubSign(scene, text, sub, x, y, z, w, h, ry, bg, fg, acc) {
  if (!scene || typeof document === 'undefined') return;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = acc; g.lineWidth = 7; g.strokeRect(5, 5, 502, 118);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 48px -apple-system, system-ui, sans-serif';
  g.fillText(text, 256, 50, 470);
  g.fillStyle = acc; g.font = '800 24px -apple-system, system-ui, sans-serif';
  g.fillText(sub, 256, 96, 460);
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
}

export function buildClubsExterior(scene, { box, cyl, ball, block, bench, points, lighting }) {
  {
    const { x, z } = CLUB_SPOTS.uno;
    box(x, 0.14, z, 20, 0.28, 16, '#2a2628');
    box(x, 3.0, z - 1.5, 16, 5.6, 11, '#1e2228');
    ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db'].forEach((c, i) => box(x - 6.2 + i * 4.13, 6.05, z - 1.5, 4.1, 0.65, 11.8, c));
    box(x, 2.2, z + 4.1, 6.5, 4.0, 0.15, '#2b4752');
    clubSign(scene, 'UNO CLUB', '2–4 PLAYERS  ·  PRESS E', x, 5.1, z + 4.45, 9.4, 2.1, 0, '#18141c', '#fff', '#ffd061');
    cyl(x - 5.5, 0.85, z + 5.6, 2.2, 0.12, 2.2, '#1e6b4f');
    cyl(x - 5.5, 0.45, z + 5.6, 0.3, 0.85, 0.3, '#2d3338');
    bench(x + 5.5, z + 5.8, Math.PI);
    lighting?.install(x - 7, z + 6.5);
    block(x, z - 1.5, 16, 11);
    points.push({ x, z: z + 5.8, type: 'uno', name: 'UNO Club', description: 'Call players, turn on mic, and play UNO (2–4 players)!' });
  }
  {
    const { x, z } = CLUB_SPOTS.ludo;
    box(x, 0.14, z, 20, 0.28, 16, '#ded5c3');
    box(x, 3.0, z - 1.5, 16, 5.6, 11, '#f5efe3');
    [['#e74c3c', -4, -2.5], ['#2ecc71', 4, -2.5], ['#f1c40f', -4, 2.5], ['#3498db', 4, 2.5]].forEach(([col, ox, oz]) =>
      box(x + ox, 6.05, z - 1.5 + oz, 8.2, 0.7, 5.8, col)
    );
    box(x, 2.2, z + 4.1, 6.2, 4.0, 0.15, '#59828f');
    box(x - 6.2, 1.0, z + 5.5, 1.6, 1.6, 1.6, '#ffffff');
    ball(x - 6.2, 1.0, z + 6.32, 0.28, 0.28, 0.12, '#e74c3c');
    clubSign(scene, 'LUDO CLUB', '2–4 PLAYERS  ·  PRESS E', x, 5.1, z + 4.45, 9.4, 2.1, 0, '#1f2b38', '#fff', '#f1c40f');
    bench(x + 5.8, z + 5.8, Math.PI);
    lighting?.install(x + 7.5, z + 6.2);
    block(x, z - 1.5, 16, 11);
    points.push({ x, z: z + 5.8, type: 'ludo', name: 'Ludo Club', description: 'Call players, turn on mic, and play Ludo (2–4 players)!' });
  }
  {
    const { x, z } = CLUB_SPOTS.hideseek;
    box(x, 0.14, z, 18, 0.28, 15, '#c7d4c0');
    box(x, 2.9, z - 1.2, 14, 5.4, 10, '#2e5948');
    box(x, 5.85, z - 1.2, 15.2, 0.65, 11.2, '#e89d3c');
    box(x, 2.1, z + 3.9, 5.6, 3.8, 0.15, '#19352b');
    clubSign(scene, 'HIDE & SEEK CLUB', 'MIN 5 PLAYERS  ·  PRESS E', x, 4.95, z + 4.25, 9.4, 2.0, 0, '#1a382c', '#fff6dc', '#6cf0b0');
    bench(x - 4.8, z + 5.2, Math.PI);
    lighting?.install(x + 6.2, z + 5.8);
    block(x, z - 1.2, 14, 10);
    points.push({ x, z: z + 5.4, type: 'hideseek', name: 'Hide & Seek Club', description: 'Enroll 5+ players & play live 3D Hide & Seek around the club!' });
  }
}

const U_COLS = ['r', 'y', 'g', 'b'];
const U_VALS = ['0','1','2','3','4','5','6','7','8','9','⊘','⇄','+2'];
function buildDeck() {
  const deck = [];
  for (const c of U_COLS) for (const v of U_VALS) { deck.push({ c, v }); if (v !== '0') deck.push({ c, v }); }
  for (let i = 0; i < 4; i++) { deck.push({ c: 'w', v: '★' }); deck.push({ c: 'w', v: '+4' }); }
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}

export function createClubsController({ scene, player, profile, canMove, world, toast }) {
  const $ = (id) => document.getElementById(id);

  // =========================================================================
  // REAL IN-GAME VOICE / MIC CONTROLLER (getUserMedia + AudioContext level meter)
  // =========================================================================
  let micStream = null, micAnalyser = null, micOn = false, micRaf = null, micData = null;
  function syncMicBtns() {
    document.querySelectorAll('.mic-btn').forEach((btn) => {
      btn.classList.toggle('on', micOn);
      const lbl = btn.querySelector('.mic-lbl');
      if (lbl) lbl.textContent = micOn ? 'Mic ON' : 'Mic Off';
    });
  }
  function pumpMic() {
    if (!micOn || !micAnalyser) return;
    micAnalyser.getByteFrequencyData(micData);
    const avg = micData.reduce((a, b) => a + b, 0) / micData.length;
    document.querySelectorAll('.mic-bars').forEach((wrap) => {
      [...wrap.children].forEach((bar, i) => {
        bar.style.height = Math.max(3, Math.min(13, (avg / 9) * (0.6 + i * 0.25))) + 'px';
      });
    });
    micRaf = requestAnimationFrame(pumpMic);
  }
  async function toggleMic() {
    if (micOn) {
      micOn = false;
      cancelAnimationFrame(micRaf);
      micStream?.getTracks().forEach((t) => t.stop());
      micStream = null; micAnalyser = null;
      syncMicBtns(); toast('Mic muted');
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const src = ac.createMediaStreamSource(micStream);
      micAnalyser = ac.createAnalyser(); micAnalyser.fftSize = 64;
      src.connect(micAnalyser);
      micData = new Uint8Array(micAnalyser.frequencyBinCount);
      micOn = true; syncMicBtns(); pumpMic();
      toast('🎙 Mic connected for voice call!');
    } catch {
      micOn = false; syncMicBtns();
      toast('Mic permission unavailable — continuing without voice.');
    }
  }
  document.querySelectorAll('.mic-btn').forEach((btn) => (btn.onclick = toggleMic));

  // =========================================================================
  // GROUP ENROLLMENT LOBBY + LIVE INVITE BROADCAST ("Ayaan is calling for UNO!")
  // =========================================================================
  let lobbyGame = 'uno', lobbyNeed = 4, lobbyRoster = [], lobbyTimers = [];
  let pendingInvite = null;

  function clearLobbyTimers() { lobbyTimers.forEach(clearTimeout); lobbyTimers = []; }
  function showInviteBanner(host, gameLabel, cur, max, onAccept) {
    const el = $('liveInvite'); if (!el) return;
    $('invTitle').textContent = `${host} is calling for ${gameLabel}!`;
    $('invSub').textContent = `Lobby ${cur}/${max} · Tap Accept to join & turn on mic.`;
    pendingInvite = onAccept;
    el.hidden = false; sfx.play('pet');
  }
  if ($('invAccept')) $('invAccept').onclick = () => { $('liveInvite').hidden = true; const fn = pendingInvite; pendingInvite = null; fn?.(); };
  if ($('invDecline')) $('invDecline').onclick = () => { $('liveInvite').hidden = true; pendingInvite = null; };

  function renderLobby() {
    const box = $('lobbyRoster'); if (!box) return;
    box.replaceChildren();
    for (let i = 0; i < lobbyNeed; i++) {
      const slot = document.createElement('div');
      const name = lobbyRoster[i];
      slot.className = 'lobby-slot' + (name ? ' filled' : '');
      slot.textContent = name ? (i === 0 ? `👑 ${name} (You)` : `✓ ${name}`) : 'Waiting…';
      box.append(slot);
    }
    const ready = lobbyRoster.length >= lobbyNeed;
    if ($('lobbyStartBtn')) {
      $('lobbyStartBtn').disabled = !ready;
      $('lobbyStartBtn').textContent = ready ? `Start ${lobbyGameLabel(lobbyGame)} (${lobbyRoster.length}/${lobbyNeed})` : `Waiting (${lobbyRoster.length}/${lobbyNeed})`;
    }
    document.querySelectorAll('#lobbyCounts button').forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.cnt) === lobbyNeed))
    );
  }
  const lobbyGameLabel = (g) => (g === 'uno' ? 'UNO' : g === 'ludo' ? 'Ludo' : 'Hide & Seek');

  function openLobby(game) {
    clearLobbyTimers();
    lobbyGame = game;
    lobbyNeed = game === 'hideseek' ? 5 : 4;
    lobbyRoster = [profile.name || 'Player'];
    const title = lobbyGameLabel(game);
    $('lobbyTitle').textContent = `${title} Club · Group Lobby`;
    $('lobbySub').textContent = game === 'hideseek'
      ? 'Minimum 5 players recommended — enroll & call live players!'
      : `Choose 2–4 players (${lobbyNeed} recommended) and call players!`;
    const counts = game === 'hideseek' ? [3, 4, 5, 6] : [2, 3, 4];
    const cBox = $('lobbyCounts'); cBox.replaceChildren();
    for (const n of counts) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.cnt = n;
      b.textContent = `${n} Players`;
      b.onclick = () => {
        clearLobbyTimers();
        lobbyNeed = n;
        lobbyRoster = lobbyRoster.slice(0, Math.min(lobbyRoster.length, n));
        renderLobby();
      };
      cBox.append(b);
    }
    $('clubLobby').hidden = false;
    renderLobby();
  }

  function broadcastCall() {
    clearLobbyTimers();
    const host = profile.name || 'Player';
    const label = lobbyGameLabel(lobbyGame);
    showInviteBanner(host, label, lobbyRoster.length, lobbyNeed, () => {
      $('clubLobby').hidden = false;
    });
    toast(`📣 Live invite sent: "${host} is calling for ${label}!"`);
    // Fill remaining seats automatically as live/simulated neighbours accept!
    let delay = 750;
    while (lobbyRoster.length + lobbyTimers.length < lobbyNeed) {
      const candidate = NEIGHBOUR_POOL[(lobbyRoster.length + lobbyTimers.length) % NEIGHBOUR_POOL.length];
      lobbyTimers.push(setTimeout(() => {
        if ($('clubLobby').hidden || lobbyRoster.length >= lobbyNeed) return;
        lobbyRoster.push(candidate);
        sfx.play('equip');
        toast(`${candidate} accepted & joined ${label}! (${lobbyRoster.length}/${lobbyNeed})`);
        renderLobby();
      }, delay));
      delay += 650;
    }
  }
  if ($('lobbyCallBtn')) $('lobbyCallBtn').onclick = broadcastCall;
  if ($('lobbyClose')) $('lobbyClose').onclick = () => { clearLobbyTimers(); $('clubLobby').hidden = true; };
  if ($('lobbyStartBtn')) {
    $('lobbyStartBtn').onclick = () => {
      clearLobbyTimers();
      $('clubLobby').hidden = true;
      if (lobbyGame === 'uno') startUno(lobbyRoster.slice());
      else if (lobbyGame === 'ludo') startLudo(lobbyRoster.slice());
      else if ($('hsModal')) $('hsModal').hidden = false;
    };
  }

  // =========================================================================
  // 1. FIXED FULL PLAYABLE UNO GAME
  // =========================================================================
  let uDeck = [], uHands = [], uDiscard = [], uNames = [], uCurCol = 'r', uTurn = 0, uDir = 1, uOver = false, uCalled = false, uPendingWild = null, uAiTimer = null;

  function uClearTimer() { if (uAiTimer) { clearTimeout(uAiTimer); uAiTimer = null; } }
  function uDrawOne(pi) {
    if (!uDeck.length) {
      const top = uDiscard.pop();
      uDeck = uDiscard.sort(() => Math.random() - 0.5);
      uDiscard = top ? [top] : [];
    }
    const card = uDeck.pop();
    if (card) uHands[pi].push(card);
    return card;
  }
  function uPlayable(card) {
    const top = uDiscard.at(-1);
    return !top ? false : (card.c === 'w' || card.c === uCurCol || card.v === top.v);
  }
  function startUno(names = ['You', 'Maya', 'Rohan', 'Kabir']) {
    uClearTimer();
    uNames = names.length >= 2 ? names : ['You', 'Maya', 'Rohan', 'Kabir'];
    uDeck = buildDeck(); uHands = uNames.map(() => []); uDiscard = [];
    uTurn = 0; uDir = 1; uOver = false; uCalled = false; uPendingWild = null;
    for (let k = 0; k < 7; k++) for (let p = 0; p < uNames.length; p++) uDrawOne(p);
    let first = uDeck.pop(); while (first.c === 'w') { uDeck.unshift(first); first = uDeck.pop(); }
    uDiscard.push(first); uCurCol = first.c;
    if ($('unoColorPick')) $('unoColorPick').hidden = true;
    $('unoModal').hidden = false;
    uRender('Your turn! Play a matching card or draw.');
  }
  function uAdvance(skip = false) {
    const n = uNames.length;
    uTurn = (uTurn + uDir * (skip ? 2 : 1) + n * 4) % n;
    uRender();
    if (uTurn !== 0 && !uOver) {
      uClearTimer();
      uAiTimer = setTimeout(uAiTurn, 720);
    }
  }
  function uApply(pi, idx, chosenCol) {
    const n = uNames.length;
    const card = uHands[pi].splice(idx, 1)[0];
    uDiscard.push(card);
    uCurCol = card.c === 'w' ? (chosenCol || U_COLS[Math.floor(Math.random() * 4)]) : card.c;
    sfx.play('equip');
    // Win check FIRST (no UNO penalty if winning!)
    if (uHands[pi].length === 0) {
      uOver = true; uClearTimer(); sfx.play('star');
      uRender(pi === 0 ? '🎉 YOU WIN UNO! Click New Match to play again.' : `${uNames[pi]} won the UNO match!`);
      return;
    }
    // Fair UNO call check: allow calling UNO either BEFORE playing down to 1 card OR pressing right away!
    let penaltyMsg = '';
    if (pi === 0 && uHands[0].length === 1 && !uCalled) {
      uDrawOne(0);
      penaltyMsg = 'Forgot to press "Call UNO!" before playing down to 1 card — drew +1 penalty!';
    }
    if (uHands[pi].length > 1) uCalled = false;

    let skip = false;
    if (card.v === '⊘') skip = true;
    else if (card.v === '⇄') { uDir *= -1; if (n === 2) skip = true; }
    else if (card.v === '+2') { const nx = (uTurn + uDir + n) % n; uDrawOne(nx); uDrawOne(nx); skip = true; }
    else if (card.v === '+4') { const nx = (uTurn + uDir + n) % n; for (let i = 0; i < 4; i++) uDrawOne(nx); skip = true; }
    uAdvance(skip);
    if (penaltyMsg) uRender(penaltyMsg);
  }
  function uAiTurn() {
    if (uOver || uTurn === 0 || $('unoModal').hidden) return;
    const h = uHands[uTurn];
    const idx = h.findIndex(uPlayable);
    if (idx >= 0) {
      const colPick = h.filter((c) => c.c !== 'w')[0]?.c || U_COLS[Math.floor(Math.random() * 4)];
      if (h.length === 2) toast(`${uNames[uTurn]} called UNO!`);
      uApply(uTurn, idx, colPick);
    } else {
      uDrawOne(uTurn);
      uAdvance(false);
    }
  }
  function uRender(msg) {
    const opps = $('unoOpps'); if (!opps) return;
    opps.replaceChildren();
    for (let i = 1; i < uNames.length; i++) {
      const el = document.createElement('div');
      el.className = 'uno-opp' + (uTurn === i && !uOver ? ' turn' : '');
      el.innerHTML = `<span>${uNames[i]}</span><b>${uHands[i].length}</b>`;
      opps.append(el);
    }
    const top = uDiscard.at(-1);
    const pile = $('unoDiscard');
    if (pile && top) {
      pile.className = 'uno-card ' + (top.c === 'w' ? uCurCol : top.c);
      pile.dataset.val = top.v; pile.textContent = top.v;
    }
    const colPill = $('unoColorPill');
    if (colPill) {
      const colHex = { r:'#e74c3c', y:'#e0a80d', g:'#2ecc71', b:'#3498db' }[uCurCol];
      const colName = { r:'RED', y:'YELLOW', g:'GREEN', b:'BLUE' }[uCurCol];
      colPill.style.background = colHex;
      colPill.textContent = `ACTIVE: ${colName}`;
    }
    const callBtn = $('unoCall');
    if (callBtn) {
      callBtn.classList.toggle('armed', uCalled);
      callBtn.textContent = uCalled ? 'UNO Called ✓' : 'Call UNO!';
    }
    const hand = $('unoHand');
    if (hand) {
      hand.replaceChildren();
      uHands[0].forEach((c, idx) => {
        const el = document.createElement('button');
        const ok = uTurn === 0 && !uOver && uPlayable(c);
        el.type = 'button'; el.className = 'uno-card ' + c.c + (ok ? ' playable' : '');
        el.dataset.val = c.v; el.textContent = c.v;
        el.onclick = () => {
          if (!ok || uPendingWild !== null) return;
          if (c.c === 'w') { uPendingWild = idx; $('unoColorPick').hidden = false; return; }
          uApply(0, idx);
        };
        hand.append(el);
      });
    }
    if ($('unoStatus')) {
      $('unoStatus').textContent = msg || (uOver ? 'Match finished!' : uTurn === 0 ? `Your turn · ${uHands[0].length} cards left` : `${uNames[uTurn]} is playing…`);
    }
  }
  if ($('unoClose')) $('unoClose').onclick = () => { uClearTimer(); $('unoModal').hidden = true; };
  if ($('unoNew')) $('unoNew').onclick = () => startUno(uNames);
  if ($('unoDraw')) $('unoDraw').onclick = () => { if (uTurn !== 0 || uOver || uPendingWild !== null) return; uDrawOne(0); sfx.play('click'); uAdvance(false); };
  if ($('unoCall')) $('unoCall').onclick = () => { uCalled = true; sfx.play('star'); toast('UNO called! Play your second-to-last card.'); uRender(); };
  document.querySelectorAll('#unoColorPick button').forEach((b) => {
    b.onclick = () => {
      if (uPendingWild === null) return;
      const idx = uPendingWild; uPendingWild = null; $('unoColorPick').hidden = true;
      uApply(0, idx, b.dataset.col);
    };
  });

  // =========================================================================
  // 2. FIXED FULL PLAYABLE LUDO GAME (2-4 players, crisp coords, auto-move!)
  // =========================================================================
  const TRACK = [
    [1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],
    [8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
    [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],
    [6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6],
  ];
  const HOME_LANES = [
    [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
    [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  ];
  const START_OFF = [0, 13, 26, 39];
  const SAFE_SQ = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const L_COLS = ['#e74c3c', '#2ecc71', '#f1c40f', '#3498db'];
  const YARDS = [
    [[1.8,1.8],[4.2,1.8],[1.8,4.2],[4.2,4.2]],
    [[10.8,1.8],[13.2,1.8],[10.8,4.2],[13.2,4.2]],
    [[10.8,10.8],[13.2,10.8],[10.8,13.2],[13.2,13.2]],
    [[1.8,10.8],[4.2,10.8],[1.8,13.2],[4.2,13.2]],
  ];
  let lTokens = [], lNames = [], lActiveCount = 4, lTurn = 0, lDice = 0, lRolled = false, lOver = false, lTimer = null;

  function lClearTimer() { if (lTimer) { clearTimeout(lTimer); lTimer = null; } }
  function lCoord(p, ti, step) {
    if (step < 0) return { cx: YARDS[p][ti][0], cy: YARDS[p][ti][1] };
    const [gx, gy] = step >= 51 ? HOME_LANES[p][Math.min(5, step - 51)] : TRACK[(START_OFF[p] + step) % 52];
    const spread = (ti - 1.5) * 0.09;
    return { cx: gx + 0.5 + spread, cy: gy + 0.5 };
  }
  function startLudo(names = ['Red (You)', 'Green', 'Yellow', 'Blue']) {
    lClearTimer();
    lActiveCount = Math.max(2, Math.min(4, names.length));
    lNames = names.slice(0, lActiveCount);
    lTokens = Array.from({ length: 4 }, () => [-1, -1, -1, -1]);
    lTurn = 0; lDice = 0; lRolled = false; lOver = false;
    $('ludoModal').hidden = false;
    if ($('ludoDice')) $('ludoDice').textContent = '🎲';
    lRender();
  }
  function lCanMove(p, ti) {
    const s = lTokens[p][ti];
    if (s === 56) return false;
    if (s < 0) return lDice === 6;
    return s + lDice <= 56;
  }
  function lMove(p, ti) {
    const cur = lTokens[p][ti];
    lTokens[p][ti] = cur < 0 ? 0 : cur + lDice;
    const next = lTokens[p][ti];
    if (next >= 0 && next < 51) {
      const sq = (START_OFF[p] + next) % 52;
      if (!SAFE_SQ.has(sq)) {
        for (let op = 0; op < lActiveCount; op++) if (op !== p) {
          for (let ot = 0; ot < 4; ot++) {
            const os = lTokens[op][ot];
            if (os >= 0 && os < 51 && (START_OFF[op] + os) % 52 === sq) {
              lTokens[op][ot] = -1; sfx.play('kill'); toast(`${lNames[p]} captured ${lNames[op]}!`);
            }
          }
        }
      }
    }
    sfx.play('click');
    if (lTokens[p].every((s) => s === 56)) {
      lOver = true; lClearTimer(); sfx.play('star');
      $('ludoTurn').textContent = `🎉 ${lNames[p]} WINS LUDO!`;
      lRender(); return;
    }
    const extra = lDice === 6;
    lRolled = false;
    if (!extra) lTurn = (lTurn + 1) % lActiveCount;
    lRender();
    if (lTurn !== 0 && !lOver) { lClearTimer(); lTimer = setTimeout(lRoll, 680); }
  }
  function lRoll() {
    if (lRolled || lOver || $('ludoModal').hidden) return;
    lDice = 1 + Math.floor(Math.random() * 6); lRolled = true; sfx.play('equip');
    const el = $('ludoDice');
    if (el) { el.textContent = lDice; el.classList.add('roll'); setTimeout(() => el.classList.remove('roll'), 240); }
    const movable = [0, 1, 2, 3].filter((ti) => lCanMove(lTurn, ti));
    if (!movable.length) {
      lRender();
      lClearTimer();
      lTimer = setTimeout(() => {
        lRolled = false; lTurn = (lTurn + 1) % lActiveCount; lRender();
        if (lTurn !== 0 && !lOver) lTimer = setTimeout(lRoll, 600);
      }, 650);
      return;
    }
    if (lTurn !== 0 || movable.length === 1) {
      lClearTimer();
      lTimer = setTimeout(() => lMove(lTurn, movable[Math.floor(Math.random() * movable.length)]), 480);
    }
    lRender();
  }
  function lRender() {
    const cv = $('ludoBoard'); if (!cv) return;
    const g = cv.getContext('2d'), S = cv.width / 15;
    g.clearRect(0, 0, cv.width, cv.height);
    for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) {
      g.fillStyle = '#f8f3e8'; g.fillRect(x * S, y * S, S, S);
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(x * S, y * S, S, S);
    }
    [[0,0,L_COLS[0]],[9,0,L_COLS[1]],[9,9,L_COLS[2]],[0,9,L_COLS[3]]].forEach(([yx, yy, col]) => {
      g.fillStyle = col; g.fillRect(yx * S, yy * S, 6 * S, 6 * S);
      g.fillStyle = '#fff'; g.fillRect((yx + 1) * S, (yy + 1) * S, 4 * S, 4 * S);
    });
    for (let p = 0; p < 4; p++) {
      g.fillStyle = L_COLS[p];
      for (const [hx, hy] of HOME_LANES[p].slice(0, 5)) g.fillRect(hx * S, hy * S, S, S);
      const [sx, sy] = TRACK[START_OFF[p]]; g.fillRect(sx * S, sy * S, S, S);
    }
    // Safe star markers
    g.fillStyle = '#5a6066'; g.font = `bold ${S * 0.55}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const sq of SAFE_SQ) { const [sx, sy] = TRACK[sq]; g.fillText('★', (sx + 0.5) * S, (sy + 0.5) * S); }
    g.fillStyle = '#ffd061'; g.fillRect(6 * S, 6 * S, 3 * S, 3 * S);
    g.fillStyle = '#1f2328'; g.fillText('★', 7.5 * S, 7.5 * S);
    for (let p = 0; p < lActiveCount; p++) for (let ti = 0; ti < 4; ti++) {
      const { cx, cy } = lCoord(p, ti, lTokens[p][ti]);
      const can = lTurn === 0 && p === 0 && lRolled && lCanMove(0, ti);
      g.beginPath(); g.arc(cx * S, cy * S, S * 0.36, 0, Math.PI * 2);
      g.fillStyle = L_COLS[p]; g.fill();
      g.lineWidth = can ? 4.5 : 2; g.strokeStyle = can ? '#ffffff' : '#1b1d22'; g.stroke();
    }
    if ($('ludoTurn') && !lOver) {
      $('ludoTurn').textContent = `${lNames[lTurn]}'s turn` + (lTurn === 0 ? (lRolled ? ' — tap a glowing token!' : ' — roll the dice!') : '');
    }
  }
  if ($('ludoClose')) $('ludoClose').onclick = () => { lClearTimer(); $('ludoModal').hidden = true; };
  if ($('ludoRoll')) $('ludoRoll').onclick = () => { if (lTurn === 0) lRoll(); };
  if ($('ludoNew')) $('ludoNew').onclick = () => startLudo(lNames);
  if ($('ludoBoard')) {
    $('ludoBoard').onclick = (e) => {
      if (lTurn !== 0 || !lRolled || lOver) return;
      const r = $('ludoBoard').getBoundingClientRect();
      const gx = ((e.clientX - r.left) / r.width) * 15, gy = ((e.clientY - r.top) / r.height) * 15;
      for (let ti = 0; ti < 4; ti++) {
        if (!lCanMove(0, ti)) continue;
        const { cx, cy } = lCoord(0, ti, lTokens[0][ti]);
        if (Math.hypot(gx - cx, gy - cy) < 1.15) { lMove(0, ti); break; }
      }
    };
  }

  // =========================================================================
  // 3. FIXED LIVE 3D HIDE & SEEK (Around Hide & Seek Club — 5+ enrolled!)
  // =========================================================================
  let hsActive = false, hsRole = 'seeker', hsTimer = 90, hsFound = 0, hsHiders = [], hsGroup = null, hsSeeker = null, hsNearest = null;
  function pickHsSpot(cx, cz, minR, maxR) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, d = minR + Math.random() * (maxR - minR);
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (canMove(x, z, world.obstacles, 0.8)) return { x, z };
    }
    return { x: cx + 10, z: cz + 10 };
  }
  function startHideSeek(role) {
    stopHideSeek();
    const { x: cx, z: cz } = CLUB_SPOTS.hideseek;
    // Gather player cleanly right outside Hide & Seek Club!
    player.root.position.set(cx, 0, cz + 6.5);
    hsRole = role; hsActive = true; hsFound = 0; hsTimer = role === 'seeker' ? 95 : 75;
    hsGroup = new T.Group(); scene.add(hsGroup);
    if ($('hsModal')) $('hsModal').hidden = true;
    if ($('hsHud')) $('hsHud').hidden = false;
    const hCount = Math.max(4, (lobbyRoster.length || 5) - 1);
    if (role === 'seeker') {
      hsHiders = [];
      for (let i = 0; i < hCount; i++) {
        const sp = pickHsSpot(cx, cz + 10, 10, 42);
        const hName = NEIGHBOUR_POOL[i % NEIGHBOUR_POOL.length];
        const av = makeAvatar(hsGroup, ['#ff8658','#40abed','#bd6bea','#ffd13b','#2ecc71'][i % 5], skinTones[i % 5], i % 5);
        av.setLabel(hName, '#6cf0b0');
        av.root.position.set(sp.x, 0, sp.z);
        const pt = { x: sp.x, z: sp.z, type: 'hs_tag', hsIdx: i, name: `Tag ${hName}!`, description: 'Caught hiding!' };
        world.points.push(pt);
        hsHiders.push({ av, x: sp.x, z: sp.z, found: false, pt, name: hName });
      }
      if ($('hsTagBtn')) $('hsTagBtn').hidden = false;
      toast(`Hide & Seek ON! Find all ${hCount} hidden players around Hide & Seek Club!`);
    } else {
      hsSeeker = makeAvatar(hsGroup, '#e74c3c', skinTones[1], 6);
      hsSeeker.setLabel('SEEKER', '#ff5b69');
      hsSeeker.root.position.set(cx, 0, cz + 4);
      if ($('hsTagBtn')) $('hsTagBtn').hidden = true;
      toast('12s head start! Hide behind trees, benches, or buildings!');
    }
  }
  function stopHideSeek() {
    if (hsGroup) {
      for (const h of hsHiders) {
        h.av.dispose();
        const idx = world.points.indexOf(h.pt); if (idx >= 0) world.points.splice(idx, 1);
      }
      hsSeeker?.dispose(); hsSeeker = null;
      scene.remove(hsGroup); hsGroup = null;
    }
    hsHiders = []; hsNearest = null; hsActive = false;
    if ($('hsHud')) $('hsHud').hidden = true;
  }
  function tagHider(idx) {
    const h = hsHiders[idx]; if (!h || h.found) return;
    h.found = true; h.av.root.visible = false;
    const pIdx = world.points.indexOf(h.pt); if (pIdx >= 0) world.points.splice(pIdx, 1);
    hsFound++; sfx.play('star');
    toast(`Caught ${h.name}! (${hsFound}/${hsHiders.length})`);
    if (hsFound >= hsHiders.length) { sfx.play('kill'); toast('🎉 ALL FOUND! Hide & Seek victory!'); stopHideSeek(); }
  }
  function tickHideSeek(dt, time) {
    if (!hsActive) return;
    hsTimer -= dt;
    const p = player.root.position;
    if (hsRole === 'seeker') {
      let best = Infinity; hsNearest = null;
      for (let i = 0; i < hsHiders.length; i++) {
        const h = hsHiders[i]; if (h.found) continue;
        h.av.update(time, false, 0, false, true, '', '', 0, false, 0, 1, false);
        const d = Math.hypot(h.x - p.x, h.z - p.z);
        if (d < best) { best = d; hsNearest = i; }
      }
      const temp = best < 10 ? '🔥 HOT!' : best < 24 ? '☀️ WARM' : '❄️ COLD';
      if ($('hsInfo')) $('hsInfo').textContent = `Found ${hsFound}/${hsHiders.length} · ${Math.max(0, Math.ceil(hsTimer))}s`;
      if ($('hsTemp')) $('hsTemp').textContent = `${temp} (${Math.round(best)}m)`;
      if ($('hsTagBtn')) $('hsTagBtn').disabled = best > 4.2;
      if (hsTimer <= 0) { toast(`Time's up! You found ${hsFound}/${hsHiders.length}.`); stopHideSeek(); }
    } else if (hsSeeker) {
      const dx = p.x - hsSeeker.root.position.x, dz = p.z - hsSeeker.root.position.z, d = Math.hypot(dx, dz);
      if (hsTimer < 63 && d > 0.1) {
        const spd = 4.6;
        const nx = hsSeeker.root.position.x + (dx / d) * spd * dt, nz = hsSeeker.root.position.z + (dz / d) * spd * dt;
        if (canMove(nx, hsSeeker.root.position.z, world.obstacles)) hsSeeker.root.position.x = nx;
        if (canMove(hsSeeker.root.position.x, nz, world.obstacles)) hsSeeker.root.position.z = nz;
        hsSeeker.root.rotation.y = Math.atan2(dx, dz);
        hsSeeker.update(time, true, 0, false, false, '', '', 0, false, 0, 1, false);
      }
      if ($('hsInfo')) $('hsInfo').textContent = hsTimer > 63 ? `Hide! ${Math.ceil(hsTimer - 63)}s` : `Survive ${Math.max(0, Math.ceil(hsTimer))}s`;
      if ($('hsTemp')) $('hsTemp').textContent = `Seeker: ${Math.round(d)}m`;
      if (hsTimer < 63 && d < 2.2) { sfx.play('oof'); toast('Tagged by Seeker! Better luck next round.'); stopHideSeek(); }
      else if (hsTimer <= 0) { sfx.play('star'); toast('🎉 Stayed hidden and won Hide & Seek!'); stopHideSeek(); }
    }
  }
  if ($('hsTagBtn')) $('hsTagBtn').onclick = () => { if (hsNearest !== null) tagHider(hsNearest); };
  if ($('hsClose')) $('hsClose').onclick = () => { $('hsModal').hidden = true; };
  if ($('hsAsSeeker')) $('hsAsSeeker').onclick = () => startHideSeek('seeker');
  if ($('hsAsHider')) $('hsAsHider').onclick = () => startHideSeek('hider');
  if ($('hsStop')) $('hsStop').onclick = stopHideSeek;

  return {
    openUno: () => openLobby('uno'),
    openLudo: () => openLobby('ludo'),
    openHideSeek: () => openLobby('hideseek'),
    tagHider,
    tick: tickHideSeek,
    get hsActive() { return hsActive; },
  };
}
