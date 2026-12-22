import {buildCover} from './cover.js';
import {clearRange} from './world.js';
// Battle Arena — Dynamic PUBG/BGMI gunfight right ON ANY part of the Shukhobrishti map!
// Control fix: Trackpad / Mouse drag is 100% CAMERA AIM ONLY (never auto-shoots on drag!).
// Shoot with: Enter key, F key, or the on-screen SHOOT button!
// Features:
//  - 6 real Shukhobrishti Drop Zones (or Random PUBG Circle pick every match!)
//  - True PUBG off-center shrinking 5-phase Blue Zone (3+ min lasting match)
//  - Collectible medkit / ammo supply drops inside the zone (+50 HP & ammo)
//  - 4 Weapons (M416/AKM/AWM/S12K), muzzle flash light, sparks, recoil, hit markers, ADS
//  - Silky exponential movement, zero foot-sliding, wall-sliding collision, coyote time
//  - Live tactical radar showing real Shukhobrishti roads/buildings + Enemies (red) + Allies (cyan)
import * as T from 'three';
import {makeAvatar,skinTones} from './avatar.js';
import {sfx} from './roblox.js';
import {buildings,roads} from './layout.js';

export const ARENA_POS = { x: 1245, z: 355 };

// 6 real Shukhobrishti drop zones so the Battle Arena circle can land ANYWHERE in the township!
export const ARENA_ZONES = [
  { id:'random', name:'Random Drop Zone',    x:1170, z:428, r:118 },
  { id:'market', name:'C-Gate Market & Blvd', x:1170, z:495, r:112 },
  { id:'pond',   name:'Garden Walk & Pond',   x:711,  z:575, r:118 },
  { id:'spriha', name:'Spriha Towers',        x:540,  z:490, r:115 },
  { id:'field',  name:'Football Field',       x:710,  z:255, r:110 },
  { id:'south',  name:'South Park & Clubs',   x:1085, z:845, r:112 },
  { id:'west',   name:'J-Gate & Spandan',     x:275,  z:495, r:110 },
];

export const WEAPONS = [
  { id:'m416', name:'M416', dmg:24, rate:0.105, mag:30, reload:1.5, spread:0.016, pellets:1, sfx:'shot_ar', color:'#3a4048', range:120 },
  { id:'akm',  name:'AKM',  dmg:34, rate:0.145, mag:25, reload:1.8, spread:0.025, pellets:1, sfx:'shot_ak', color:'#6e4930', range:115 },
  { id:'awm',  name:'AWM',  dmg:98, rate:0.90,  mag:5,  reload:2.2, spread:0.002, pellets:1, sfx:'shot_awm', color:'#455a3b', range:160 },
  { id:'s12k', name:'S12K', dmg:17, rate:0.40,  mag:8,  reload:1.7, spread:0.08,  pellets:6, sfx:'shot_sg', color:'#2e343a', range:48 },
];

const ZONE_PHASES = [
  { hold: 30, shrink: 18, scale: 0.72 },
  { hold: 25, shrink: 16, scale: 0.48 },
  { hold: 22, shrink: 14, scale: 0.28 },
  { hold: 18, shrink: 12, scale: 0.14 },
  { hold: 90, shrink: 10, scale: 0.08 },
];

function arenaSign(scene, text, sub, x, y, z, w, h, ry = 0) {
  if (!scene || typeof document === 'undefined') return;
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = '#0e141a';
  g.fillRect(0, 0, 640, 160);
  g.strokeStyle = '#ffbd2e';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 628, 148);
  g.fillStyle = '#ffd466';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 58px -apple-system, system-ui, sans-serif';
  g.fillText(text, 320, 66, 600);
  g.fillStyle = '#3ee0ff';
  g.font = '800 28px -apple-system, system-ui, sans-serif';
  g.fillText(sub, 320, 120, 580);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide })
  );
  m.position.set(x, y, z);
  m.rotation.y = ry;
  scene.add(m);
}

export function buildArenaExterior(scene, { box, cyl, ball, block, points, lighting }) {
  const { x, z } = ARENA_POS;
  box(x, 0.14, z, 34, 0.28, 26, '#232930');
  box(x, 0.29, z + 10.5, 16, 0.06, 6.5, '#303842');
  box(x, 5.2, z - 1.5, 28, 10.0, 20, '#181f26');
  box(x, 10.1, z - 1.5, 28.6, 0.55, 20.6, '#ffbd2e');
  box(x, 2.8, z + 8.6, 28.4, 0.3, 0.25, '#3ee0ff');
  box(x, 7.6, z + 8.6, 28.4, 0.3, 0.25, '#3ee0ff');
  for (let ox = -10; ox <= 10; ox += 10) box(x + ox, 10.6, z - 1.5, 0.9, 0.8, 21, '#2f3842');
  for (const sx of [-12, 12]) {
    cyl(x + sx, 13.5, z - 8, 0.35, 6.8, 0.35, '#8a949e');
    ball(x + sx, 17.0, z - 8, 0.9, 0.9, 0.9, '#ff4757');
  }
  box(x - 4.6, 2.8, z + 9.2, 1.2, 5.4, 1.8, '#28323c');
  box(x + 4.6, 2.8, z + 9.2, 1.2, 5.4, 1.8, '#28323c');
  box(x, 5.7, z + 9.2, 10.4, 1.3, 2.0, '#0f1419');
  box(x, 2.5, z + 8.55, 8.0, 4.6, 0.15, '#193545');
  arenaSign(scene, 'BATTLE ARENA', 'ENTER = SHOOT  ·  DYNAMIC PUBG ZONES', x, 6.7, z + 10.3, 12.6, 2.9, 0);
  box(x - 3.0, 0.8, z + 11.2, 1.6, 1.4, 0.9, '#1f262e');
  box(x - 3.0, 1.55, z + 11.2, 1.1, 0.7, 0.15, '#3ee0ff');
  for (const [cx, cz, w, d, col] of [
    [1220, 392, 4.8, 1.5, '#a83c32'],
    [1255, 392, 4.8, 1.5, '#2d5c8a'],
    [1202, 412, 3.2, 1.6, '#8f7e63'],
    [1238, 444, 4.2, 1.8, '#4a6b49'],
  ]) {
    box(cx, 0.95, cz, w, 1.9, d, col);
    block(cx, cz, w, d);
  }
  if (lighting) {
    lighting.install(x - 8, z + 12.2);
    lighting.install(x + 8, z + 12.2);
  }
  block(x, z - 1.5, 28, 20);
  points.push({
    x, z: z + 11.6, type: 'arena', name: 'Battle Arena',
    description: 'Pick any Shukhobrishti drop zone and fight! Trackpad aims, Enter shoots.',
  });
}

function makeGunMesh(color = '#3a4048') {
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.55 });
  const dark = new T.MeshStandardMaterial({ color: '#171a1e', roughness: 0.45, metalness: 0.5 });
  const body = new T.Mesh(new T.BoxGeometry(0.11, 0.16, 0.72), mat);
  body.position.set(0, 0, 0.25); g.add(body);
  const barrel = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.46, 8), dark);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, 0.78); g.add(barrel);
  const mag = new T.Mesh(new T.BoxGeometry(0.07, 0.22, 0.10), dark);
  mag.position.set(0, -0.15, 0.22); mag.rotation.x = 0.2; g.add(mag);
  const stock = new T.Mesh(new T.BoxGeometry(0.09, 0.12, 0.28), mat);
  stock.position.set(0, -0.02, -0.18); g.add(stock);
  return g;
}

function makeHpSprite(name, isEnemy) {
  if (typeof document === 'undefined') return { sprite: null, draw() {} };
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(2.1, 0.52, 1);
  function draw(hp) {
    g.clearRect(0, 0, 256, 64);
    g.fillStyle = 'rgba(10,14,18,0.82)';
    g.beginPath(); g.roundRect(22, 6, 212, 50, 12); g.fill();
    g.fillStyle = isEnemy ? '#ff6370' : '#3ee0ff';
    g.font = 'bold 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(name, 128, 28, 194);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(42, 38, 172, 10);
    g.fillStyle = isEnemy ? '#ff4757' : '#00d98b';
    g.fillRect(42, 38, Math.max(0, 172 * (hp / 100)), 10);
    tex.needsUpdate = true;
  }
  draw(100);
  return { sprite, draw };
}

const BOT_NAMES = ['Vikram_OP', 'ShadowIN', 'Reaper77', 'SniperRaj', 'GhostX', 'BlazeYT', 'Cobra99', 'AlphaPro'];

export function createArenaController({ renderer, canvas, scene, camera, world, canMove, horizon, player, profile, onExit, toast, track }) {
  const $ = (id) => document.getElementById(id);
  let active = false;
  let cover=world.obstacles;
  let mode = 'tdm';
  let wepIdx = 0;
  let selectedZoneId = 'random';
  let fighterName = '';
  let pGun = null, muzzleLight = null, zoneWall = null, nextCircleRing = null;
  let arenaGroup = null;
  let px = 1235, py = 0, pz = 382, yaw = 0.2, pitch = 0.05, vy = 0;
  let vx = 0, vz = 0, camPos = new T.Vector3(), camCurFov = 58;
  let hp = 100, ammo = 30, reloadingUntil = 0, lastShot = 0, ads = false;
  let kills = 0, deaths = 0, alive = true, respawnAt = 0;
  let activeZoneName = 'C-Gate Market';
  let zoneCX = 1170, zoneCZ = 428, baseR = 115;
  let nextCX = 1170, nextCZ = 428, startCX = 1170, startCZ = 428;
  let zoneRadius = 115, zonePhase = 0, phaseElapsed = 0, phaseStartR = 115, nextTargetR = 82;
  let bots = [], tracers = [], sparks = [], crates = [];
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let firing = false, drag = null, hitFlash = 0, shake = 0, coyote = 0, turnRate = 0;
  let matchEnded = false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let blue=0,red=0,remaining=180;
  let magazine=[],kicked=0,impact=0,savedHeading=0;
  function point(team){
    if(mode!=='tdm'||matchEnded)return;
    if(team==='ally')blue++;else red++;
    if(blue>=12||red>=12)result();
  }
  function result(){
    endMatch(blue===red?'DRAW':blue>red?'VICTORY':'DEFEAT',activeZoneName+' · '+blue+' – '+red+' · Your eliminations '+kills);
  }
  function ready(av,recoil=0){
    const {upperArmR:r,forearmR:f,upperArmL:l,forearmL:h}=av.bones;
    r.rotation.set(-.87-recoil,-.22,.14);f.rotation.set(-.83,0,0);
    l.rotation.set(-.96,.41,-.13);h.rotation.set(-.88,.47,0);
  }
  function release(root){
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.isMesh||o.isSprite){o.geometry?.dispose();o.material.map?.dispose();o.material.dispose()}
    });
    root.removeFromParent();
  }
  window.addEventListener('blur',()=>{keys.clear();firing=false;drag=null;joy.x=joy.y=0});
  function resetRound(){
    if(pGun){release(pGun);pGun=null}
    for(const b of bots){
      if(b.hpUI.sprite)release(b.hpUI.sprite);
      b.av.dispose();
    }
    if(arenaGroup)release(arenaGroup);
    cover=world.obstacles;arenaGroup=null;bots=[];tracers=[];sparks=[];crates=[];
    keys.clear();drag=null;firing=false;joy.x=joy.y=0;
    $('arenaCross').classList.remove('hit');$('arImpact').style.opacity='0';
  }
  let savedPos = new T.Vector3();

  const loginEl = $('arenaLogin');
  const hudEl = $('arenaHud');
  const endEl = $('arenaEnd');

  function syncLoginBtns() {
    document.querySelectorAll('[data-amode]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.amode === mode))
    );
    document.querySelectorAll('[data-awep]').forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.awep) === wepIdx))
    );
    if ($('arenaZonePick')) $('arenaZonePick').value = selectedZoneId;
  }
  document.querySelectorAll('[data-amode]').forEach((b) => (b.onclick = () => { mode = b.dataset.amode; syncLoginBtns(); }));
  document.querySelectorAll('[data-awep]').forEach((b) => (b.onclick = () => { wepIdx = Number(b.dataset.awep); syncLoginBtns(); }));
  if ($('arenaZonePick')) $('arenaZonePick').onchange = (e) => { selectedZoneId = e.target.value; };
  if ($('arenaClose')) $('arenaClose').onclick = () => { loginEl.hidden = true; };
  if ($('arenaExit')) $('arenaExit').onclick = leave;
  if ($('arenaEndExit')) $('arenaEndExit').onclick = leave;
  if ($('arenaEndAgain')) $('arenaEndAgain').onclick = () => { endEl.hidden = true; startMatch(); };
  if ($('arenaStartBtn')) {
    $('arenaStartBtn').onclick = () => {
      fighterName = ($('arenaName')?.value || profile.name || 'Fighter').trim().slice(0, 16) || 'Fighter';
      loginEl.hidden = true;
      startMatch();
    };
  }
  document.querySelectorAll('.ar-wep').forEach((b) => { b.onclick = () => switchWeapon(Number(b.dataset.slot)); });

  // Always-visible SHOOT / Reload / ADS / Jump buttons
  const bindFire = (id) => {
    const el = $(id); if (!el) return;
    el.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); firing = true; };
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => (firing = false));
  };
  bindFire('arFire');
  if ($('arReload')) $('arReload').onclick = (e) => { e.stopPropagation(); reload(); };
  if ($('arAim')) $('arAim').onclick = (e) => { e.stopPropagation(); ads = !ads; if ($('arenaScope')) $('arenaScope').hidden = !ads; };
  if ($('arJump')) $('arJump').onclick = (e) => { e.stopPropagation(); if (py <= 0.02 || coyote > 0) { vy = 9.2; coyote = 0; } };

  // Mobile virtual thumbstick inside Arena
  const arStick = $('arStick');
  if (arStick) {
    const knob = arStick.querySelector('.ar-stick-knob');
    let sid = null;
    const moveStick = (e) => {
      const r = arStick.getBoundingClientRect();
      let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      const len = Math.hypot(dx, dy), maxR = r.width * 0.34;
      if (len > maxR) { dx *= maxR / len; dy *= maxR / len; }
      joy.x = dx / maxR; joy.y = dy / maxR;
      if (knob) knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    };
    arStick.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sid = e.pointerId; arStick.setPointerCapture(sid); moveStick(e); });
    arStick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) moveStick(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      arStick.addEventListener(ev, (e) => {
        if (e.pointerId === sid) { sid = null; joy.x = joy.y = 0; if (knob) knob.style.transform = 'translate(-50%,-50%)'; }
      });
    }
  }

  function pushFeed(text) {
    const feed = $('arenaFeed'); if (!feed) return;
    const d = document.createElement('div'); d.className = 'ar-kill'; d.textContent = text;
    feed.prepend(d); while (feed.children.length > 5) feed.lastChild.remove();
    setTimeout(() => d.remove(), 5500);
  }

  function openLogin() {
    if (active) return;
    if ($('arenaName')) $('arenaName').value = profile.name || 'Fighter';
    syncLoginBtns();
    loginEl.hidden = false;
  }

  function pass(x, z, r = 0.65) {
    return canMove(x, z, cover, r);
  }

  function pickClearSpot(cx, cz, spread = 24) {
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * spread;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (pass(x, z, 0.95)) return { x, z };
    }
    return { x: cx, z: cz };
  }

  function pickNextSafeCircle() {
    const ph = ZONE_PHASES[Math.min(zonePhase, ZONE_PHASES.length - 1)];
    nextTargetR = baseR * ph.scale;
    const maxShift = Math.max(0, (zoneRadius - nextTargetR) * 0.55);
    const a = Math.random() * Math.PI * 2;
    const shift = Math.random() * maxShift;
    startCX = zoneCX; startCZ = zoneCZ; phaseStartR = zoneRadius;
    nextCX = zoneCX + Math.cos(a) * shift;
    nextCZ = zoneCZ + Math.sin(a) * shift;
    if (nextCircleRing) {
      nextCircleRing.position.set(nextCX, 0.35, nextCZ);
      nextCircleRing.scale.set(nextTargetR, nextTargetR, 1);
    }
  }

  function startMatch() {
    if(active)resetRound();
    else{savedPos.copy(player.root.position);savedHeading=player.root.rotation.y}
    blue=red=hitFlash=kicked=impact=0;remaining=180;
    magazine=WEAPONS.map(w=>w.mag);
    active = true; matchEnded = false;
    kills = 0; deaths = 0; hp = 100; alive = true; ads = false;
    vx = vz = vy = py = turnRate = shake = 0;
    ammo = WEAPONS[wepIdx].mag; reloadingUntil = 0;

    // Pick dynamic PUBG zone anywhere across Shukhobrishti!
    const pool = ARENA_ZONES.slice(1);
    const chosen = selectedZoneId === 'random'
      ? pool[Math.floor(Math.random() * pool.length)]
      : pool.find((z) => z.id === selectedZoneId) || pool[0];
    activeZoneName = chosen.name;
    zoneCX = chosen.x; zoneCZ = chosen.z; baseR = chosen.r;
    zoneRadius = baseR; zonePhase = 0; phaseElapsed = 0;

    arenaGroup = new T.Group();
    scene.add(arenaGroup);
    cover=buildCover(arenaGroup,chosen,world.obstacles);
    const sp = pickClearSpot(zoneCX + 26, zoneCZ + 12, 20);
    px = sp.x; pz = sp.z; yaw = Math.atan2(px - zoneCX, pz - zoneCZ); pitch = 0.04;
    player.root.position.set(px, 0, pz);
    player.root.visible = true;
    track(player.root.position,true);
    camPos.set(px + Math.sin(yaw) * 5.6, 3.0, pz + Math.cos(yaw) * 5.6);



    zoneWall = new T.Mesh(
      new T.CylinderGeometry(1, 1, 56, 64, 1, true),
      new T.MeshBasicMaterial({ color: '#1fa2ff', transparent: true, opacity: 0.19, side: T.DoubleSide, depthWrite: false })
    );
    zoneWall.position.set(zoneCX, 28, zoneCZ);
    zoneWall.scale.set(zoneRadius, 1, zoneRadius);
    arenaGroup.add(zoneWall);

    nextCircleRing = new T.Mesh(
      new T.RingGeometry(0.985, 1.0, 72),
      new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.78, side: T.DoubleSide, depthWrite: false })
    );
    nextCircleRing.rotation.x = -Math.PI / 2;
    arenaGroup.add(nextCircleRing);
    pickNextSafeCircle();

    // Glowing PUBG Supply / Medkit Crates scattered in the zone!
    crates = [];
    for (let i = 0; i < 6; i++) {
      const cSpot = pickClearSpot(zoneCX, zoneCZ, baseR * 0.58);
      const box = new T.Mesh(
        new T.BoxGeometry(1.15, 0.78, 1.15),
        new T.MeshStandardMaterial({ color: i % 2 ? '#e8433a' : '#00b878', roughness: 0.42, metalness: 0.15, emissive: i % 2 ? '#6e110d' : '#004d30', emissiveIntensity: 0.45 })
      );
      box.position.set(cSpot.x, 0.42, cSpot.z);
      const trim=new T.MeshStandardMaterial({color:'#242d36',roughness:.62});
      for(const side of [-1,1]){
        const band=new T.Mesh(new T.BoxGeometry(.115,.82,1.18),trim);
        band.position.x=side*.39;box.add(band);
        const mark=new T.Mesh(new T.BoxGeometry(.46,.11,.016),new T.MeshBasicMaterial({color:'#fffde4'}));
        mark.position.z=.585*side;box.add(mark);
        if(!(i%2)){const cross=mark.clone();cross.rotation.z=Math.PI/2;box.add(cross)}
      }
      arenaGroup.add(box);
      crates.push({ x: cSpot.x, z: cSpot.z, mesh: box, type: i % 2 ? 'ammo' : 'medkit', taken: false });
    }

    pGun = makeGunMesh(WEAPONS[wepIdx].color);
    pGun.position.set(0, -0.36, 0.003); pGun.rotation.x = 1.7;
    player.bones.forearmR.add(pGun);
    muzzleLight = new T.PointLight('#ffd275', 0, 14);
    muzzleLight.position.set(0, 0.08, 0.95);
    pGun.add(muzzleLight);

    bots = [];
    for (let i = 0; i < 7; i++) {
      const team = mode === 'tdm' ? (i < 3 ? 'ally' : 'enemy') : 'enemy';
      const isEnemy = team === 'enemy';
      const spot = pickClearSpot(zoneCX + (isEnemy ? -22 : 22), zoneCZ + (isEnemy ? 12 : -12), baseR * 0.48);
      const av = makeAvatar(arenaGroup, isEnemy ? '#c93838' : '#2575c7', skinTones[i % skinTones.length], isEnemy ? 6 : 2);
      av.dress(isEnemy ? '#c93838' : '#2575c7', isEnemy ? 6 : 2, skinTones[i % skinTones.length], { body: 0, outfit: 1, bag: 2, eyewear: isEnemy ? 3 : 2 });
      const gun = makeGunMesh('#2e3338');
      gun.position.set(0, -0.36, 0.003); gun.rotation.x = 1.7;
      av.bones.forearmR.add(gun);
      const hpUI = makeHpSprite(BOT_NAMES[i], isEnemy);
      if (hpUI.sprite) { hpUI.sprite.position.set(0, 2.15, 0); av.root.add(hpUI.sprite); }
      av.root.position.set(spot.x, 0, spot.z);
      bots.push({
        name: BOT_NAMES[i], team, av, hpUI, x: spot.x, z: spot.z, angle: 0,
        hp: 100, alive: true, respawnAt: 0, cd: 0.9 + Math.random() * 1.4,
        strafeDir: i % 2 ? 1 : -1, strafeT: 1 + Math.random() * 2,
      });
    }
    tracers = []; sparks = [];

    document.getElementById('game').classList.add('in-arena');
    hudEl.hidden = false;
    if ($('arenaScope')) $('arenaScope').hidden = true;
    if ($('arenaFeed')) $('arenaFeed').replaceChildren();
    switchWeapon(wepIdx);
    pushFeed(activeZoneName+' · Drag to aim · F to shoot · Q to scope');

  }

  function leave() {
    if(!active)return;
    resetRound();
    player.root.rotation.y=savedHeading;
    player.root.position.copy(savedPos);
    player.root.visible = true;
    active = false; firing = false; ads = false; matchEnded = false;
    hudEl.hidden = true; loginEl.hidden = true; endEl.hidden = true;
    document.getElementById('game').classList.remove('in-arena');
    onExit?.();
  }

  function spawnTracer(a, b, col = '#ffe066') {
    const dist = a.distanceTo(b);
    const geo = new T.CylinderGeometry(0.04, 0.04, dist, 4); geo.rotateX(Math.PI / 2);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.94 }));
    m.position.copy(a).lerp(b, 0.5); m.lookAt(b);
    arenaGroup.add(m); tracers.push({ m, t: 0.11 });
  }

  function spawnSparks(pos, col = '#ffbe4f') {
    for (let i = 0; i < 4; i++) {
      const m = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 0.14), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 }));
      m.position.copy(pos); arenaGroup.add(m);
      sparks.push({ m, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 4, vz: (Math.random() - 0.5) * 6, t: 0.25 });
    }
  }

  function switchWeapon(i) {
    if (!active || i < 0 || i >= WEAPONS.length) return;
    magazine[wepIdx]=ammo;
    wepIdx = i; ammo = magazine[i];
    if(pGun)pGun.children[0].material.color.set(WEAPONS[i].color); reloadingUntil = 0;
    document.querySelectorAll('.ar-wep').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.slot) === wepIdx)
    );
    sfx.play('reload'); updateHud();
  }

  function reload() {
    if (!active || reloadingUntil > performance.now() || ammo >= WEAPONS[wepIdx].mag) return;
    reloadingUntil = performance.now() + WEAPONS[wepIdx].reload * 1000;
    sfx.play('reload'); toast('Reloading ' + WEAPONS[wepIdx].name + '…');
  }

  function shootPlayer() {
    if (!active || !alive || matchEnded) return;
    const now = performance.now(), w = WEAPONS[wepIdx];
    if (reloadingUntil > now) return;
    if (ammo <= 0) { reload(); return; }
    if (now - lastShot < w.rate * 1000) return;
    lastShot = now; ammo--;
    sfx.play(w.sfx);
    if (muzzleLight) muzzleLight.intensity = 5.5;
    kicked=.119;
    shake = reduce.matches?0:Math.min(0.16, shake + (w.id === 'awm' ? 0.16 : w.id === 's12k' ? 0.12 : 0.04));
    pitch = Math.max(-0.55, pitch - (w.id === 'awm' ? 0.03 : w.id === 'akm' ? 0.01 : 0.005));

    const origin = new T.Vector3(px, py + 1.37, pz);
    // Converge on the point under the reticle, then test from the player
    // as well. The shoulder camera cannot shoot around corners.
    const sight=camera.getWorldDirection(new T.Vector3());
    const target=camera.position.clone().addScaledVector(sight,w.range);
    let closest=w.range;
    for(const bot of bots){
      if(!bot.alive||bot.team==='ally')continue;
      const centre=new T.Vector3(bot.x,1.1,bot.z);
      const offset=centre.clone().sub(camera.position);
      const along=offset.dot(sight);
      if(along>0&&along<closest&&offset.addScaledVector(sight,-along).length()<.75){
        closest=along;target.copy(camera.position).addScaledVector(sight,along);
      }
    }
    const dirBase=target.sub(origin).normalize();
    for (let k = 0; k < w.pellets; k++) {
      const sp = ads ? w.spread * 0.28 : w.spread;
      const d = dirBase.clone().add(new T.Vector3((Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp, (Math.random() - 0.5) * sp)).normalize();
      let bestDist = clearRange(cover,px,pz,d.x,d.z,w.range), hitBot = null;
      for (const b of bots) {
        if (!b.alive || b.team === 'ally') continue;
        const toB = new T.Vector3(b.x, 1.15, b.z).sub(origin);
        const proj = toB.dot(d);
        if (proj < 0 || proj > bestDist) continue;
        const perp = toB.clone().sub(d.clone().multiplyScalar(proj)).length();
        if (perp < 0.85) { bestDist = proj; hitBot = b; }
      }
      const end = origin.clone().add(d.clone().multiplyScalar(bestDist));
      spawnTracer(origin.clone().add(new T.Vector3(0, -0.08, 0)), end, '#ffe066');
      if (hitBot) {
        hitBot.hp -= w.dmg; hitBot.hpUI.draw(hitBot.hp);
        spawnSparks(end, '#ff5b69'); hitFlash = 0.16; sfx.play('hit');
        if (hitBot.hp <= 0) {
          hitBot.alive = false; hitBot.av.root.visible = false; hitBot.av.shadow.visible=false;
          kills++; sfx.play('kill');
          pushFeed(`${fighterName} [${w.name}] ${hitBot.name}`);
          if (mode === 'tdm') {
            hitBot.respawnAt = now + 4500;
            point('ally');
          } else if (bots.filter((b) => b.alive && b.team === 'enemy').length === 0) {
            endMatch('WINNER!', `Last fighter standing at ${activeZoneName} · ${kills} kills!`);
          }
        }
      } else spawnSparks(end, '#ffdb88');
    }
    updateHud();
  }

  function endMatch(title, sub) {
    if(matchEnded)return;
    matchEnded = true; firing = false;
    if ($('arenaEndTitle')) $('arenaEndTitle').textContent = title;
    if ($('arenaEndSub')) $('arenaEndSub').textContent = sub;
    if (endEl) endEl.hidden = false;
  }

  function handlePlayerDeath(by) {
    player.shadow.visible=false;alive = false; hp = 0; deaths++; firing = false; player.root.visible = false;
    pushFeed(`${by} eliminated ${fighterName}`);
    if (mode === 'solo') endMatch('ELIMINATED', `Defeated by ${by}. Kills: ${kills}`);
    else { respawnAt = performance.now() + 3000; toast(`Eliminated by ${by} — respawning in 3s…`); }
  }

  function updateHud() {
    const ph = ZONE_PHASES[Math.min(zonePhase, ZONE_PHASES.length - 1)];
    const isHold = phaseElapsed < ph.hold;
    const rem = Math.max(0, Math.ceil(isHold ? ph.hold - phaseElapsed : ph.hold + ph.shrink - phaseElapsed));
    const aliveEnemies = bots.filter((b) => b.alive && b.team === 'enemy').length;
    $('arTeam').hidden=mode!=='tdm';
    $('arTally').textContent=blue+' – '+red+'  / 12';
    $('arTimer').textContent=Math.ceil(remaining)+'s';
    if ($('arEnemies')) $('arEnemies').textContent = aliveEnemies;
    if ($('arKills')) $('arKills').textContent = kills;
    if ($('arZone')) $('arZone').textContent = `${activeZoneName.split(' ')[0]} · P${zonePhase + 1} ${rem}s`;
    if ($('arHpText')) $('arHpText').textContent = Math.max(0, Math.round(hp)) + ' HP';
    if ($('arenaHpFill')) $('arenaHpFill').style.width = Math.max(0, hp) + '%';
    if ($('arAmmoText')) {
      $('arAmmoText').textContent = reloadingUntil > performance.now()
        ? 'RELOAD…' : `${WEAPONS[wepIdx].name} · ${ammo}/${WEAPONS[wepIdx].mag}`;
    }
  }

  function drawRadar() {
    const cv = $('arenaRadar'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = '#0c1318'; g.fillRect(0, 0, W, H);
    const span = baseR * 2.25, k = W / span;
    const mx = (x) => W / 2 + (x - zoneCX) * k;
    const mz = (z) => H / 2 + (z - zoneCZ) * k;
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 4;
    for (const r of roads) {
      g.beginPath();
      for (let i = 0; i < r.length; i++) {
        const [rx, rz] = r[i]; if (i === 0) g.moveTo(mx(rx), mz(rz)); else g.lineTo(mx(rx), mz(rz));
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(210,195,168,0.28)';
    for(let i=world.obstacles.length;i<cover.length;i++){
      const c=cover[i];g.fillRect(mx(c.x-c.w/2),mz(c.z-c.d/2),c.w*k,c.d*k);
    }
    for (const b of buildings) {
      if (Math.hypot(b.x - zoneCX, b.z - zoneCZ) > span * 0.75) continue;
      g.save(); g.translate(mx(b.x), mz(b.z)); g.rotate(b.a);
      g.fillRect(-b.w * k / 2, -b.d * k / 2, b.w * k, b.d * k); g.restore();
    }
    // Supply crates
    for (const c of crates) if (!c.taken) {
      g.fillStyle = c.type === 'medkit' ? '#00d98b' : '#ff6b57';
      g.fillRect(mx(c.x) - 2.5, mz(c.z) - 2.5, 5, 5);
    }
    // Off-center White Next Safe Circle + Glowing Blue Zone!
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.5; g.setLineDash([4, 4]);
    g.beginPath(); g.arc(mx(nextCX), mz(nextCZ), nextTargetR * k, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = '#1fa2ff'; g.lineWidth = 3;
    g.beginPath(); g.arc(W / 2, H / 2, zoneRadius * k, 0, Math.PI * 2); g.stroke();
    for (const b of bots) {
      if (!b.alive) continue;
      g.fillStyle = b.team === 'enemy' ? '#ff4757' : '#3ee0ff';
      g.beginPath(); g.arc(mx(b.x), mz(b.z), 4.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#000'; g.lineWidth = 1.2; g.stroke();
    }
    g.save(); g.translate(mx(px), mz(pz)); g.rotate(-yaw);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(0, -6.5); g.lineTo(4.8, 5.2); g.lineTo(0, 2.5); g.lineTo(-4.8, 5.2); g.closePath(); g.fill();
    g.restore();
  }

  // KEYBOARD: Enter / F shoots! Trackpad / Mouse drag is 100% CAMERA AIM ONLY!
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Escape') { e.preventDefault(); leave(); return; }
    if(matchEnded||e.repeat)return;
    keys.add(e.code);
    if (e.code === 'Enter' || e.code === 'KeyF') { e.preventDefault(); firing = true; }
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyQ') { ads = !ads; if ($('arenaScope')) $('arenaScope').hidden = !ads; }
    if (e.code === 'Space' && (py <= 0.02 || coyote > 0)) { e.preventDefault(); vy = 9.2; coyote = 0; }
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) switchWeapon(Number(e.code.slice(5)) - 1);
  });
  window.addEventListener('keyup', (e) => {
    if (!active) return;
    keys.delete(e.code);
    if (e.code === 'Enter' || e.code === 'KeyF') firing = false;
  });
  // Trackpad / Mouse drag ONLY orbits camera — ZERO accidental shooting!
  canvas.addEventListener('pointerdown', (e) => {
    if (!active) return;
    if (e.button === 2) { ads = true; if ($('arenaScope')) $('arenaScope').hidden = false; return; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active || !drag || drag.id !== e.pointerId) return;
    yaw -= (e.clientX - drag.x) * 0.0052;
    pitch = Math.max(-0.5, Math.min(0.75, pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(ev, (e) => {
      if (!active) return;
      if (e.button === 2) { ads = false; if ($('arenaScope')) $('arenaScope').hidden = true; }
      if (drag?.id === e.pointerId) drag = null;
    });
  }
  canvas.addEventListener('contextmenu', (e) => { if (active) e.preventDefault(); });

  function tick(dt, time) {
    if (!active || matchEnded) return;
    const now = performance.now();
    kicked=Math.max(0,kicked-dt*.86);
    impact=Math.max(0,impact-dt*2.6);
    $('arImpact').style.opacity=impact;
    if(!matchEnded){
      remaining=Math.max(0,remaining-dt);
      if(!remaining){
        if(mode==='tdm')result();
        else endMatch('TIME UP',kills+' eliminations · '+bots.filter(b=>b.alive).length+' rivals left');
      }
    }
    if (reloadingUntil && now >= reloadingUntil) { reloadingUntil = 0; ammo = WEAPONS[wepIdx].mag; }
    if (hitFlash > 0) { hitFlash -= dt; $('arenaCross')?.classList.toggle('hit', hitFlash > 0); }
    if (muzzleLight && muzzleLight.intensity > 0) muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 55);
    shake = Math.max(0, shake - dt * 1.4);

    // True PUBG off-center shrinking 5-phase Blue Zone
    if (!matchEnded) {
      const ph = ZONE_PHASES[Math.min(zonePhase, ZONE_PHASES.length - 1)];
      phaseElapsed += dt;
      if (phaseElapsed >= ph.hold) {
        const k = Math.min(1, (phaseElapsed - ph.hold) / ph.shrink);
        zoneRadius = phaseStartR + (nextTargetR - phaseStartR) * k;
        zoneCX = startCX + (nextCX - startCX) * k;
        zoneCZ = startCZ + (nextCZ - startCZ) * k;
        if (k >= 1 && zonePhase < ZONE_PHASES.length - 1) {
          zonePhase++; phaseElapsed = 0;
          pickNextSafeCircle();
          pushFeed(`Phase ${zonePhase + 1} · Safe radius ${Math.round(nextTargetR)}m`);
        }
      }
      zoneWall.position.set(zoneCX, 28, zoneCZ);
      zoneWall.scale.set(zoneRadius, 1, zoneRadius);
      if (alive && Math.hypot(px - zoneCX, pz - zoneCZ) > zoneRadius) {
        hp -= dt * (3.5 + zonePhase * 1.5);
        if (hp <= 0) handlePlayerDeath('Blue Zone');
      }
    }

    // Loot crate pickups (auto-pickup when walking near!)
    for (const c of crates) {
      if (c.taken) continue;
      c.mesh.rotation.y = time * 1.4;
      if (alive && Math.hypot(px - c.x, pz - c.z) < 2.1) {
        c.taken = true; c.mesh.visible = false; sfx.play('star');
        if (c.type === 'medkit') { hp = Math.min(100, hp + 50); toast('+50 HP Medkit collected!'); }
        else { ammo = WEAPONS[wepIdx].mag; toast('Ammo Crate — Mag refilled!'); }
      }
    }

    // Silky exponential movement against real Shukhobrishti geometry
    if (alive && !matchEnded) {
      let mx = joy.x, mz = joy.y;
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      const len = Math.hypot(mx, mz), sprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && !ads;
      const spd = ads ? 4.2 : sprint ? 12.2 : 6.8;
      let tvx = 0, tvz = 0;
      if (len > 0.05) {
        mx /= Math.max(1, len); mz /= Math.max(1, len);
        tvx = (mx * Math.cos(yaw) + mz * Math.sin(yaw)) * spd;
        tvz = (-mx * Math.sin(yaw) + mz * Math.cos(yaw)) * spd;
      }
      vx += (tvx - vx) * (1 - Math.exp(-dt * (len > 0.05 ? 11.5 : 13.5)));
      vz += (tvz - vz) * (1 - Math.exp(-dt * (len > 0.05 ? 11.5 : 13.5)));
      const curSpd = Math.hypot(vx, vz);
      if (curSpd > 0.1) {
        const steps = Math.ceil(curSpd * dt / 0.4) || 1;
        for (let i = 0; i < steps; i++) {
          const nx = px + vx * dt / steps, nz = pz + vz * dt / steps;
          if (pass(nx, pz, 0.65)) px = nx;
          if (pass(px, nz, 0.65)) pz = nz;
        }
      }
      if (py <= 0.01) coyote = 0.12; else coyote = Math.max(0, coyote - dt);
      if (py > 0 || vy !== 0) { py += vy * dt; vy -= 23 * dt; if (py < 0) { py = 0; vy = 0; } }
      const targetRot = yaw + Math.PI;
      const dRot = Math.atan2(Math.sin(targetRot - player.root.rotation.y), Math.cos(targetRot - player.root.rotation.y));
      turnRate = dRot;
      player.root.position.set(px, 0, pz);
      player.root.rotation.y += dRot * Math.min(1, dt * 18);
      player.update(time, curSpd > 0.35, py, false, false, '', '', 0, sprint && curSpd > 7, turnRate, curSpd / (sprint ? 12.2 : 6.8), false);
      ready(player,kicked);
      if (firing) shootPlayer();
    } else if (!alive && now >= respawnAt && !matchEnded) {
      const sp = pickClearSpot(zoneCX + Math.min(22,zoneRadius*.25), zoneCZ, Math.min(28,zoneRadius*.44));
      px = sp.x; pz = sp.z; vx = vz = 0; alive = true; hp = 100; ammo = WEAPONS[wepIdx].mag;
      player.root.visible = true;
    }

    for (const b of bots) {
      if(b.alive&&Math.hypot(b.x-zoneCX,b.z-zoneCZ)>zoneRadius){
        b.hp-=dt*(3.5+zonePhase*1.5);
        if(b.hp<=0){
          b.alive=false;b.av.root.visible=b.av.shadow.visible=false;b.respawnAt=now+4500;
          pushFeed(b.name+' left the safe zone');
        }
      }
      if (!b.alive) {
        if (mode === 'tdm' && now >= b.respawnAt) {
          const sp = pickClearSpot(zoneCX + (b.team === 'enemy' ? -1 : 1)*Math.min(22,zoneRadius*.28), zoneCZ, Math.min(34,zoneRadius*.45));
          b.alive = true; b.hp = 100; b.hpUI.draw(100); b.x = sp.x; b.z = sp.z; b.av.root.visible = true;
        }
        continue;
      }
      let target = null, td = Infinity;
      if (b.team === 'enemy' && alive) { target = { x: px, z: pz, isPlayer: true }; td = Math.hypot(px - b.x, pz - b.z); }
      for (const o of bots) {
        if (!o.alive || o === b || (mode === 'tdm' && o.team === b.team)) continue;
        const d = Math.hypot(o.x - b.x, o.z - b.z);
        if (d < td) { td = d; target = { x: o.x, z: o.z, bot: o }; }
      }
      let moving = false;
      if (target) {
        const dx = target.x - b.x, dz = target.z - b.z;
        b.angle = Math.atan2(dx, dz);
        b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeDir *= -1; b.strafeT = 1.6 + Math.random() * 2; }
        const zd = Math.hypot(b.x - zoneCX, b.z - zoneCZ);
        const visible=td>0&&td<55&&clearRange(cover,b.x,b.z,dx/td,dz/td,td)>=td;
        const moveAng = zd > zoneRadius - 6 ? Math.atan2(zoneCX - b.x, zoneCZ - b.z) : !visible ? b.angle+b.strafeDir*.63 : td > 24 ? b.angle : b.angle + b.strafeDir * Math.PI * 0.5;
        const step = Math.min(dt * 4.8,.49);
        const nx = b.x + Math.sin(moveAng) * step, nz = b.z + Math.cos(moveAng) * step;
        if (pass(nx, b.z, 0.65)) { b.x = nx; moving = true; }
        if (pass(b.x, nz, 0.65)) { b.z = nz; moving = true; }
        b.cd -= dt;
        if (b.cd <= 0 && visible && !matchEnded) {
          b.cd = 0.8 + Math.random() * 1.1;
          spawnTracer(new T.Vector3(b.x, 1.35, b.z), new T.Vector3(target.x + (Math.random() - 0.5) * 2.5, 1.2, target.z + (Math.random() - 0.5) * 2.5), b.team === 'enemy' ? '#ff6b6b' : '#3ee0ff');
          if (Math.random() < (td < 24 ? 0.30 : 0.14)) {
            if (target.isPlayer && alive) { impact=reduce.matches?.17:.62;hp-=7;
             if(hp<=0){handlePlayerDeath(b.name);point('enemy')} }
            else if (target.bot && target.bot.alive) {
              target.bot.hp -= 16; target.bot.hpUI.draw(target.bot.hp);
              if (target.bot.hp <= 0) {
                target.bot.alive = false; target.bot.av.root.visible = false;
                target.bot.av.shadow.visible=false;point(b.team);
                target.bot.respawnAt = now + 4500;
                pushFeed(`${b.name} eliminated ${target.bot.name}`);
              }
            }
          }
        }
      }
      b.av.root.position.set(b.x, 0, b.z); b.av.root.rotation.y = b.angle;
      b.av.update(time, moving, 0, false, false, '', '', 0, false, 0, 1, false);
      ready(b.av);
    }

    if(mode==='solo'&&alive&&!bots.some(b=>b.alive))endMatch('VICTORY',activeZoneName+' · Last standing');
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].t -= dt; tracers[i].m.material.opacity = Math.max(0, tracers[i].t * 8);
      if (tracers[i].t <= 0) { release(tracers[i].m); tracers.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]; sp.t -= dt; sp.vy -= 14 * dt;
      sp.m.position.x += sp.vx * dt; sp.m.position.y += sp.vy * dt; sp.m.position.z += sp.vz * dt;
      sp.m.material.opacity = Math.max(0, sp.t * 4);
      if (sp.t <= 0) { release(sp.m); sparks.splice(i, 1); }
    }

    const dist = ads ? (wepIdx === 2 ? 0.55 : 2.3) : 5.2;
    const tFov = ads ? (wepIdx === 2 ? 26 : 42) : Math.hypot(vx, vz) > 8.5 ? 64 : 58;
    camCurFov += (tFov - camCurFov) * Math.min(1, dt * 11);
    if (Math.abs(camera.fov - camCurFov) > 0.05) { camera.fov = camCurFov; camera.updateProjectionMatrix(); }
    const right = ads ? 0.42 : innerWidth<550?.61:.92;
    const desired = new T.Vector3(
      px + Math.sin(yaw) * dist * Math.cos(pitch) + Math.cos(yaw) * right + (Math.random() - 0.5) * shake,
      py + 1.62 + Math.sin(pitch) * dist + (Math.random() - 0.5) * shake,
      pz + Math.cos(yaw) * dist * Math.cos(pitch) - Math.sin(yaw) * right
    );
    camPos.lerp(desired, 1 - Math.exp(-dt * 16));
    const dx=camPos.x-px,dz=camPos.z-pz,length=Math.hypot(dx,dz)||1;
    const limit=clearRange(cover,px,pz,dx/length,dz/length,length);
    if(limit<length){
      const scale=Math.max(.08,limit-.21)/length;
      camPos.set(px+dx*scale,py+1.62+(camPos.y-py-1.62)*scale,pz+dz*scale);
    }
    camera.position.copy(camPos);
    camera.lookAt(px - Math.sin(yaw) * 20, py + 1.48 - Math.sin(pitch) * 20, pz - Math.cos(yaw) * 20);

    track(player.root.position);
    horizon.move(camera.position);
    world.leaves(camera.position);
    renderer.render(scene, camera);
    drawRadar();
    updateHud();
  }

  return { openLogin, tick, leave, get active() { return active; } };
}
