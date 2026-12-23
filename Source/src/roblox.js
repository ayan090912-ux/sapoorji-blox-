import * as THREE from 'three';

// Shared procedural Roblox-style textures & SFX (zero external network assets).
let _studTex = null;
export function studTexture(repeat = 4) {
  if (!_studTex && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 128, 128);
    // Subtle 2x2 classic Roblox studs per tile
    for (let y = 32; y <= 96; y += 64) {
      for (let x = 32; x <= 96; x += 64) {
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.beginPath(); g.arc(x + 2, y + 3, 18, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.14)';
        g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.stroke();
      }
    }
    _studTex = new THREE.CanvasTexture(c);
    _studTex.wrapS = _studTex.wrapT = THREE.RepeatWrapping;
    _studTex.colorSpace = THREE.SRGBColorSpace;
  }
  if (!_studTex) return null;
  if (repeat === 4) return _studTex;
  const clone = _studTex.clone();
  clone.needsUpdate = true;
  clone.repeat.set(repeat, repeat);
  return clone;
}

// Crisp Roblox-style painted face decal (transparent background over skin head)
const _faceCache = new Map();
export function robloxFaceTexture(mood = 0) {
  if (_faceCache.has(mood)) return _faceCache.get(mood);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  // Subtle rosy cheeks
  g.fillStyle = 'rgba(255,130,120,0.22)';
  g.beginPath(); g.ellipse(66, 148, 20, 12, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(190, 148, 20, 12, 0, 0, Math.PI * 2); g.fill();

  g.fillStyle = '#141418';
  g.strokeStyle = '#141418';
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (mood === 1) {
    // Cool smirk + confident brows
    g.lineWidth = 10;
    g.beginPath(); g.moveTo(64, 86); g.lineTo(106, 94); g.stroke();
    g.beginPath(); g.moveTo(150, 94); g.lineTo(192, 82); g.stroke();
    g.beginPath(); g.ellipse(88, 120, 14, 18, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(168, 120, 14, 18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(93, 113, 5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(173, 113, 5, 0, Math.PI * 2); g.fill();
    g.lineWidth = 11;
    g.beginPath(); g.moveTo(92, 174); g.quadraticCurveTo(138, 186, 174, 158); g.stroke();
  } else if (mood === 2) {
    // Big Happy open Roblox grin
    g.beginPath(); g.ellipse(86, 114, 15, 22, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(170, 114, 15, 22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(91, 106, 6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(175, 106, 6, 0, Math.PI * 2); g.fill();
    // Open smile
    g.fillStyle = '#141418';
    g.beginPath();
    g.moveTo(76, 156);
    g.quadraticCurveTo(128, 228, 180, 156);
    g.quadraticCurveTo(128, 166, 76, 156);
    g.fill();
    // White teeth strip
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(86, 161);
    g.quadraticCurveTo(128, 170, 170, 161);
    g.quadraticCurveTo(128, 182, 86, 161);
    g.fill();
  } else {
    // Classic Iconic Roblox Smile
    g.beginPath(); g.ellipse(88, 112, 14, 21, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(168, 112, 14, 21, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(93, 104, 5.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(173, 104, 5.5, 0, Math.PI * 2); g.fill();
    g.lineWidth = 12;
    g.beginPath(); g.arc(128, 126, 52, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _faceCache.set(mood, tex);
  return tex;
}

// Crisp floating Roblox-style overhead Billboard nameplate
export function makeNameplate(text, accent = '#ffffff') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 112);

  g.font = '600 36px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
  const tw = Math.min(440, g.measureText(text).width);
  const w = tw + 52, h = 58, x = (512 - w) / 2, y = 27, r = 16;

  g.fillStyle = 'rgba(14, 18, 22, 0.62)';
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();

  g.strokeStyle = accent;
  g.globalAlpha = 0.32;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(x + 1, y + 1, w - 2, h - 2, r - 1);
  g.stroke();
  g.globalAlpha = 1;

  g.fillStyle = 'rgba(248, 250, 252, 0.94)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.4)';
  g.shadowBlur = 3;
  g.fillText(text, 256, 57, 430);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.62, 0.35, 1);
  return sprite;
}

// Lightweight procedural Roblox Web Audio SFX
let _audioCtx = null;
function ctx() {
  if (typeof window === 'undefined') return null;
  if (!_audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) _audioCtx = new AC();
  }
  if (_audioCtx?.state === 'suspended') _audioCtx.resume().catch(() => {});
  return _audioCtx;
}

export const sfx = {
  enabled: true,
  play(type) {
    if (!this.enabled) return;
    const ac = ctx();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.connect(g); g.connect(ac.destination);

    if (type === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.14);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.start(t); osc.stop(t + 0.17);
    } else if (type === 'doublejump') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.18);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t); osc.stop(t + 0.21);
    } else if (type === 'star') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.setValueAtTime(880, t + 0.08);
      osc.frequency.setValueAtTime(1320, t + 0.16);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.start(t); osc.stop(t + 0.43);
    } else if (/^lily[0-3]$/.test(type)) {
      osc.type = 'sine';
      osc.frequency.value = [392, 494, 587, 784][Number(type[4])];
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.1, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.43);
      osc.start(t); osc.stop(t + 0.44);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.05);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.start(t); osc.stop(t + 0.07);
    } else if (type === 'equip') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.09);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.start(t); osc.stop(t + 0.12);
    } else if (type === 'horn') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      const osc2 = ac.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(402, t);
      osc2.connect(g);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t); osc2.start(t);
      osc.stop(t + 0.29); osc2.stop(t + 0.29);
    } else if (type === 'oof') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t); osc.stop(t + 0.21);
    } else if (type === 'pet') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.setValueAtTime(660, t + 0.07);
      osc.frequency.setValueAtTime(790, t + 0.14);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      osc.start(t); osc.stop(t + 0.31);
    } else if (type === 'shot_ar' || type === 'shot_ak' || type === 'shot_awm' || type === 'shot_sg') {
      osc.type = type === 'shot_awm' ? 'sawtooth' : 'square';
      const f0 = type === 'shot_awm' ? 140 : type === 'shot_sg' ? 110 : type === 'shot_ak' ? 185 : 240;
      const dur = type === 'shot_awm' ? 0.28 : type === 'shot_sg' ? 0.22 : 0.10;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + dur);
      g.gain.setValueAtTime(type === 'shot_awm' ? 0.14 : type === 'shot_sg' ? 0.13 : 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t); osc.stop(t + dur + 0.01);
    } else if (type === 'hit') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, t);
      osc.frequency.exponentialRampToValueAtTime(680, t + 0.05);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.start(t); osc.stop(t + 0.07);
    } else if (type === 'kill') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.setValueAtTime(780, t + 0.06);
      osc.frequency.setValueAtTime(1040, t + 0.12);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      osc.start(t); osc.stop(t + 0.31);
    } else if (type === 'reload') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.setValueAtTime(480, t + 0.12);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.23);
    } else if (type === 'crash') {
      // Metallic crunch noise burst + heavy low-end chassis thud
      const len = Math.floor(ac.sampleRate * 0.24);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
      const src = ac.createBufferSource(); src.buffer = buf;
      const flt = ac.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(520, t); flt.Q.value = 1.1;
      const ng = ac.createGain(); ng.gain.setValueAtTime(0.18, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      src.connect(flt).connect(ng).connect(ac.destination); src.start(t);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.20);
      g.gain.setValueAtTime(0.20, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.23);
    } else if (type === 'bump') {
      // Soft cloth/shoulder bump or light tyre tap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(58, t + 0.085);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.start(t); osc.stop(t + 0.10);
    } else if (type === 'thud') {
      // Solid woody tree trunk impact thud
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.17);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.start(t); osc.stop(t + 0.20);
    }
  }
};
