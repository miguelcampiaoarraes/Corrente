(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const hudEl = document.getElementById('hud');
  const upgradesStripEl = document.getElementById('upgrades-strip');
  const hpBarEl = document.getElementById('hp-bar');
  const vortexFillEl = document.getElementById('vortex-fill');
  const whipFillEl = document.getElementById('whip-fill');
  const dashFillEl = document.getElementById('dash-fill');
  const cdWhipEl = document.getElementById('cd-whip');
  const cdDashEl = document.getElementById('cd-dash');
  const waveLabelEl = document.getElementById('wave-label');
  const enemiesLeftEl = document.getElementById('enemies-left');
  const bossHudEl = document.getElementById('boss-hud');
  const bossNameEl = document.getElementById('boss-name');
  const bossHpFillEl = document.getElementById('boss-hp-fill');
  const scoreValEl = document.getElementById('score-val');
  const comboValEl = document.getElementById('combo-val');
  const comboBoxEl = document.getElementById('combo-box');

  const startScreen = document.getElementById('start-screen');
  const upgradeScreen = document.getElementById('upgrade-screen');
  const upgradeCardsEl = document.getElementById('upgrade-cards');
  const pauseScreen = document.getElementById('pause-screen');
  const gameoverScreen = document.getElementById('gameover-screen');

  const menuBestEl = document.getElementById('menu-best');
  const finalScoreEl = document.getElementById('final-score');
  const finalWaveEl = document.getElementById('final-wave');
  const finalComboEl = document.getElementById('final-combo');
  const finalBestEl = document.getElementById('final-best');

  const btnStart = document.getElementById('btn-start');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnRetry = document.getElementById('btn-retry');
  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');

  const STORAGE_KEY = 'corrente_cinetica_best_v1';
  function loadBestScore() {
    try { return Number(localStorage.getItem(STORAGE_KEY) || 0); } catch { return 0; }
  }
  function saveBestScore(val) {
    try { localStorage.setItem(STORAGE_KEY, String(val)); } catch {}
  }
  let bestScore = loadBestScore();
  menuBestEl.textContent = bestScore.toLocaleString('pt-BR');

  // Arena & Viewport
  const MARGIN = 18;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // Helpers
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const rand = (min, max) => min + Math.random() * (max - min);
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  function distPointToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    return Math.hypot(px - cx, py - cy);
  }

  // Upgrade Catalog
  const UPGRADES = [
    {
      id: 'second_orb',
      icon: '🔮',
      tag: 'MULTI-ESFERA',
      title: 'Esfera Gêmea',
      desc: 'Adiciona mais uma esfera de plasma presa à sua corrente.',
      max: 2,
      apply: (s) => {
        s.orbCount += 1;
        spawnOrb(s.player.x + rand(-50, 50), s.player.y + rand(-50, 50));
      }
    },
    {
      id: 'electric_tether',
      icon: '⚡',
      tag: 'CORRENTE',
      title: 'Arco Voltaico',
      desc: 'A própria corrente eletrificada causa dano contínuo aos inimigos que a tocam.',
      max: 3,
      apply: (s) => { s.upgrades.electric += 1; }
    },
    {
      id: 'critical_mass',
      icon: '💥',
      tag: 'IMPACTO',
      title: 'Massa Crítica',
      desc: '+22% tamanho da esfera, +25% dano e acertos críticos geram onda de choque.',
      max: 3,
      apply: (s) => {
        s.upgrades.critMass += 1;
        s.orbs.forEach(o => { o.radius = 16 * (1 + 0.22 * s.upgrades.critMass); });
      }
    },
    {
      id: 'lightning_whip',
      icon: '🧲',
      tag: 'ESTALO',
      title: 'Estalo Relâmpago',
      desc: 'Recarga do Estalo -25% e +35% força magnética no disparo.',
      max: 3,
      apply: (s) => { s.upgrades.whip += 1; }
    },
    {
      id: 'dash_nova',
      icon: '🌀',
      tag: 'ESQUIVA',
      title: 'Supernova no Dash',
      desc: 'Usar Dash libera um anel de plasma que fere e empurra inimigos próximos.',
      max: 3,
      apply: (s) => { s.upgrades.dashNova += 1; }
    },
    {
      id: 'satellites',
      icon: '⚙️',
      tag: 'ÓRBITA',
      title: 'Lâminas Satélites',
      desc: 'Adiciona 2 lâminas cortantes girando ao redor de cada esfera.',
      max: 3,
      apply: (s) => { s.upgrades.satellites += 1; }
    },
    {
      id: 'vampire',
      icon: '❤️‍🔥',
      tag: 'SOBREVIVÊNCIA',
      title: 'Vampiro Cinético',
      desc: '+1 Vida Máxima (e cura +1 agora). A cada 10 críticos, recupera 1 de Vida.',
      max: 2,
      apply: (s) => {
        s.upgrades.vampire += 1;
        s.player.maxHp += 1;
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + 1);
      }
    },
    {
      id: 'ricochet_boom',
      icon: '💣',
      tag: 'CADÊNCIA',
      title: 'Ricochete Explosivo',
      desc: 'Inimigos derrotados explodem, causando dano em área aos vizinhos.',
      max: 3,
      apply: (s) => { s.upgrades.boom += 1; }
    },
    {
      id: 'quantum_magnet',
      icon: '✨',
      tag: 'ENERGIA',
      title: 'Ímã Quântico',
      desc: '+75% alcance de coleta e +30% carga de Vórtice por acerto.',
      max: 3,
      apply: (s) => { s.upgrades.magnet += 1; }
    },
    {
      id: 'hyper_engine',
      icon: '🚀',
      tag: 'MOBILIDADE',
      title: 'Motor Hiperativo',
      desc: '+15% velocidade da nave e -22% recarga do Dash.',
      max: 3,
      apply: (s) => { s.upgrades.engine += 1; }
    }
  ];

  // Input State
  const keys = Object.create(null);
  const mouse = { x: width / 2, y: height / 2, down: false };

  // Game State
  let state = null;
  let animId = null;
  let lastTime = 0;

  function createInitialState() {
    return {
      mode: 'playing', // menu | playing | upgrade | paused | gameover
      time: 0,
      wave: 1,
      score: 0,
      combo: 1.0,
      comboTimer: 0,
      maxCombo: 1.0,
      critCounter: 0,
      hitStop: 0,
      shake: 0,
      orbCount: 1,
      vortexEnergy: 35,
      vortexActive: null,
      whipCooldown: 0,
      dashCooldown: 0,
      waveSpawnQueue: [],
      spawnTimer: 0,
      waveClearDelay: 0,
      hintTimer: 11,
      upgrades: {
        electric: 0,
        critMass: 0,
        whip: 0,
        dashNova: 0,
        satellites: 0,
        vampire: 0,
        boom: 0,
        magnet: 0,
        engine: 0
      },
      upgradeCounts: {},
      player: {
        x: width / 2,
        y: height / 2,
        vx: 0,
        vy: 0,
        radius: 15,
        hp: 5,
        maxHp: 5,
        invuln: 0,
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0,
        angle: 0,
        afterimages: []
      },
      orbs: [],
      enemies: [],
      projectiles: [],
      pickups: [],
      particles: [],
      rings: [],
      texts: [],
      gridPulses: []
    };
  }

  function spawnOrb(x, y) {
    const idx = state.orbs.length;
    state.orbs.push({
      id: idx,
      x,
      y,
      vx: rand(-180, 180),
      vy: rand(-180, 180),
      radius: 16 * (1 + 0.22 * state.upgrades.critMass),
      restLength: 120 + idx * 24,
      hyperTimer: 0,
      satAngle: idx * 2.1,
      trail: []
    });
  }

  function startGame() {
    window.soundEngine.ensure();
    state = createInitialState();
    spawnOrb(width / 2 + 120, height / 2);
    setupWave(1);

    startScreen.classList.add('hidden');
    upgradeScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    hudEl.classList.remove('hidden');
    upgradesStripEl.classList.remove('hidden');
    renderUpgradesStrip();
    updateHud();
  }

  function setupWave(waveNum) {
    state.wave = waveNum;
    state.waveClearDelay = 0;
    const queue = [];

    const isBossWave = waveNum % 3 === 0;
    if (isBossWave) {
      queue.push({ type: 'boss', delay: 0.9 });
      const escortCount = 4 + waveNum;
      for (let i = 0; i < escortCount; i++) {
        queue.push({ type: i % 3 === 0 ? 'sniper' : 'chaser', delay: 2.2 + i * 0.9 });
      }
    } else {
      const total = 8 + Math.floor(waveNum * 3.2);
      for (let i = 0; i < total; i++) {
        let type = 'chaser';
        const r = Math.random();
        if (waveNum >= 2 && r < 0.24) type = 'dasher';
        if (waveNum >= 3 && r >= 0.24 && r < 0.42) type = 'sniper';
        if (waveNum >= 4 && r >= 0.42 && r < 0.56) type = 'splitter';
        if (waveNum >= 5 && r >= 0.56 && r < 0.68) type = 'tank';

        const spacing = Math.max(0.24, 0.88 - waveNum * 0.045);
        queue.push({ type, delay: i === 0 ? 0.5 : spacing });
      }
    }

    state.waveSpawnQueue = queue;
    state.spawnTimer = 0.4;
    addRing(state.player.x, state.player.y, 180, '#4de8ff', 0.45);
    addFloatingText(width / 2, height * 0.28, isBossWave ? `ONDA ${waveNum} — CHEFE!` : `ONDA ${waveNum}`, isBossWave ? '#ff4b6b' : '#4de8ff', 22);
  }

  function spawnEnemy(type, customX, customY) {
    let x = customX;
    let y = customY;
    if (x === undefined || y === undefined) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) { x = rand(MARGIN + 20, width - MARGIN - 20); y = MARGIN - 20; }
      else if (side === 1) { x = width - MARGIN + 20; y = rand(MARGIN + 20, height - MARGIN - 20); }
      else if (side === 2) { x = rand(MARGIN + 20, width - MARGIN - 20); y = height - MARGIN + 20; }
      else { x = MARGIN - 20; y = rand(MARGIN + 20, height - MARGIN - 20); }
    }

    const scale = 1 + (state.wave - 1) * 0.16;
    const base = {
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      flash: 0,
      hitCooldowns: {},
      zapTimer: 0,
      aiTimer: rand(0.4, 1.3),
      aiState: 'move',
      aimAngle: 0
    };

    switch (type) {
      case 'chaser':
        return state.enemies.push({ ...base, radius: 14, hp: 36 * scale, maxHp: 36 * scale, speed: 155 + state.wave * 4, color: '#ff3e9d', score: 45 });
      case 'mini':
        return state.enemies.push({ ...base, radius: 10, hp: 20 * scale, maxHp: 20 * scale, speed: 215 + state.wave * 5, color: '#4effa1', score: 25 });
      case 'dasher':
        return state.enemies.push({ ...base, radius: 15, hp: 48 * scale, maxHp: 48 * scale, speed: 135, color: '#ffd15c', score: 70 });
      case 'sniper':
        return state.enemies.push({ ...base, radius: 16, hp: 44 * scale, maxHp: 44 * scale, speed: 105, color: '#b46bff', score: 85 });
      case 'tank':
        return state.enemies.push({ ...base, radius: 24, hp: 135 * scale, maxHp: 135 * scale, speed: 78, color: '#ff8a3d', score: 130 });
      case 'splitter':
        return state.enemies.push({ ...base, radius: 20, hp: 78 * scale, maxHp: 78 * scale, speed: 112, color: '#4effa1', score: 95 });
      case 'boss': {
        const tier = Math.floor(state.wave / 3);
        const names = ['COLOSSO DO NÚCLEO', 'HIDRA ORBITAL', 'SINGULARIDADE ÔMEGA'];
        const bossHp = (760 + tier * 520);
        bossNameEl.textContent = names[(tier - 1) % names.length];
        return state.enemies.push({
          ...base,
          x: width / 2,
          y: MARGIN + 80,
          radius: 42,
          hp: bossHp,
          maxHp: bossHp,
          speed: 95 + tier * 10,
          color: '#ff4b6b',
          score: 800 * tier,
          phase: 0,
          shieldAngle: 0
        });
      }
    }
  }

  // Abilities
  function triggerWhip() {
    if (!state || state.mode !== 'playing') return;
    if (state.whipCooldown > 0) return;

    const cdMult = Math.pow(0.75, state.upgrades.whip);
    state.whipCooldown = 0.85 * cdMult;
    const force = 960 * (1 + 0.35 * state.upgrades.whip);

    const count = state.orbs.length;
    state.orbs.forEach((orb, i) => {
      const dx = mouse.x - orb.x;
      const dy = mouse.y - orb.y;
      const baseAngle = Math.atan2(dy, dx);
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.22 : 0;
      const ang = baseAngle + spread;

      orb.vx = Math.cos(ang) * force + orb.vx * 0.25;
      orb.vy = Math.sin(ang) * force + orb.vy * 0.25;
      orb.hyperTimer = 0.58;
      addRing(orb.x, orb.y, 44, '#ffd15c', 0.22);
    });

    state.shake = Math.max(state.shake, 4);
    window.soundEngine.playWhip();
  }

  function triggerDash() {
    if (!state || state.mode !== 'playing') return;
    if (state.dashCooldown > 0) return;

    const p = state.player;
    const cdMult = Math.pow(0.78, state.upgrades.engine);
    state.dashCooldown = 1.35 * cdMult;

    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

    if (dx === 0 && dy === 0) {
      const ang = Math.atan2(mouse.y - p.y, mouse.x - p.x);
      dx = Math.cos(ang);
      dy = Math.sin(ang);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    p.dashTimer = 0.16;
    p.invuln = Math.max(p.invuln, 0.26);
    p.dashVx = dx * 880;
    p.dashVy = dy * 880;

    spawnParticles(p.x, p.y, '#4de8ff', 14, 240);
    window.soundEngine.playDash();

    if (state.upgrades.dashNova > 0) {
      const novaRadius = 125 + state.upgrades.dashNova * 35;
      const novaDmg = 34 + state.upgrades.dashNova * 22;
      addRing(p.x, p.y, novaRadius, '#4de8ff', 0.35);
      addGridPulse(p.x, p.y, 180);
      for (const e of state.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < novaRadius + e.radius) {
          damageEnemy(e, novaDmg, (e.x - p.x) / (d || 1) * 420, (e.y - p.y) / (d || 1) * 420, false);
        }
      }
    }
  }

  function triggerVortex() {
    if (!state || state.mode !== 'playing') return;
    if (state.vortexEnergy < 100 || state.vortexActive) return;

    state.vortexEnergy = 0;
    const anchor = state.orbs[0] || state.player;
    state.vortexActive = {
      x: clamp(anchor.x, MARGIN + 60, width - MARGIN - 60),
      y: clamp(anchor.y, MARGIN + 60, height - MARGIN - 60),
      timer: 2.3,
      maxTimer: 2.3,
      tick: 0
    };
    addRing(state.vortexActive.x, state.vortexActive.y, 260, '#b46bff', 0.45);
    addFloatingText(state.vortexActive.x, state.vortexActive.y - 24, 'VÓRTICE ATIVADO!', '#b46bff', 16);
    window.soundEngine.playVortex();
  }

  // Damage & VFX
  function addFloatingText(x, y, text, color = '#fff', size = 14) {
    state.texts.push({ x, y, vy: -48, text, color, size, life: 0.78, maxLife: 0.78 });
  }

  function addRing(x, y, maxRadius, color, duration = 0.3) {
    state.rings.push({ x, y, maxRadius, color, life: duration, maxLife: duration });
  }

  function addGridPulse(x, y, strength = 140) {
    state.gridPulses.push({ x, y, r: 10, strength, life: 0.5, maxLife: 0.5 });
  }

  function spawnParticles(x, y, color, count = 10, speed = 200) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: rand(2, 4.5),
        color,
        life: rand(0.22, 0.5),
        maxLife: 0.5
      });
    }
  }

  function damageEnemy(enemy, amount, knockVx = 0, knockVy = 0, isCrit = false, sourceX = enemy.x, sourceY = enemy.y) {
    if (enemy.hp <= 0) return;
    let finalDmg = amount;
    if (enemy.type === 'tank' && !isCrit) {
      finalDmg *= 0.65;
    }

    enemy.hp -= finalDmg;
    enemy.flash = 0.12;
    enemy.vx += knockVx * (enemy.type === 'boss' ? 0.12 : enemy.type === 'tank' ? 0.4 : 1);
    enemy.vy += knockVy * (enemy.type === 'boss' ? 0.12 : enemy.type === 'tank' ? 0.4 : 1);

    // Combo & Vortex energy
    state.comboTimer = 2.6;
    state.combo = Math.min(5.0, +(state.combo + (isCrit ? 0.2 : 0.1)).toFixed(1));
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    const energyGain = (isCrit ? 8 : 4.5) * (1 + 0.3 * state.upgrades.magnet);
    state.vortexEnergy = Math.min(100, state.vortexEnergy + energyGain);

    addFloatingText(
      enemy.x + rand(-10, 10),
      enemy.y - enemy.radius - 6,
      isCrit ? `${Math.round(finalDmg)}!` : `${Math.round(finalDmg)}`,
      isCrit ? '#ffd15c' : '#eef4ff',
      isCrit ? 18 : 13
    );

    if (isCrit) {
      state.hitStop = Math.max(state.hitStop, 0.028);
      state.shake = Math.max(state.shake, 7);
      spawnParticles(sourceX, sourceY, '#ffd15c', 12, 310);

      if (state.upgrades.vampire > 0) {
        state.critCounter += 1;
        if (state.critCounter >= 10) {
          state.critCounter = 0;
          if (state.player.hp < state.player.maxHp) {
            state.player.hp += 1;
            addFloatingText(state.player.x, state.player.y - 24, '+1 VIDA', '#4effa1', 15);
          }
        }
      }

      if (state.upgrades.critMass > 0) {
        const aoer = 70 + state.upgrades.critMass * 22;
        addRing(enemy.x, enemy.y, aoer, '#ffd15c', 0.25);
        for (const other of state.enemies) {
          if (!other.dead && other !== enemy && dist(enemy.x, enemy.y, other.x, other.y) < aoer + other.radius) {
            other.hp -= finalDmg * 0.45;
            other.flash = 0.1;
            if (other.hp <= 0) killEnemy(other);
          }
        }
      }
    } else {
      spawnParticles(sourceX, sourceY, enemy.color, 6, 170);
    }

    if (enemy.hp <= 0) {
      killEnemy(enemy);
    }
  }

  function killEnemy(enemy) {
    if (enemy.dead) return;
    enemy.dead = true;

    const pts = Math.round(enemy.score * state.combo);
    state.score += pts;
    spawnParticles(enemy.x, enemy.y, enemy.color, enemy.type === 'boss' ? 45 : 18, enemy.type === 'boss' ? 380 : 250);
    addRing(enemy.x, enemy.y, enemy.radius * 2.6, enemy.color, 0.32);
    addGridPulse(enemy.x, enemy.y, enemy.type === 'boss' ? 260 : 110);
    window.soundEngine.playExplosion(enemy.type === 'boss' || enemy.type === 'tank');

    // Splitter spawns minis
    if (enemy.type === 'splitter') {
      spawnEnemy('mini', enemy.x - 14, enemy.y - 10);
      spawnEnemy('mini', enemy.x + 14, enemy.y + 10);
    }

    // Ricochet explosion upgrade
    if (state.upgrades.boom > 0) {
      const boomR = 85 + state.upgrades.boom * 25;
      const boomD = 30 + state.upgrades.boom * 20;
      addRing(enemy.x, enemy.y, boomR, '#ff8a3d', 0.26);
      for (const other of state.enemies) {
        if (!other.dead && other !== enemy && dist(enemy.x, enemy.y, other.x, other.y) < boomR + other.radius) {
          damageEnemy(other, boomD, 0, 0, false);
        }
      }
    }

    // Energy / Heal drops
    const dropCount = enemy.type === 'boss' ? 8 : Math.random() < 0.55 ? 1 : 0;
    for (let i = 0; i < dropCount; i++) {
      state.pickups.push({
        x: enemy.x + rand(-12, 12),
        y: enemy.y + rand(-12, 12),
        vx: rand(-90, 90),
        vy: rand(-90, 90),
        kind: enemy.type === 'boss' && i === 0 ? 'heal' : 'energy',
        life: 12
      });
    }
  }

  function damagePlayer() {
    const p = state.player;
    if (p.invuln > 0 || state.mode !== 'playing') return;

    p.hp -= 1;
    p.invuln = 1.25;
    state.combo = Math.max(1.0, +(state.combo * 0.5).toFixed(1));
    state.shake = 14;
    state.hitStop = 0.05;
    addRing(p.x, p.y, 130, '#ff4b6b', 0.38);
    spawnParticles(p.x, p.y, '#ff4b6b', 24, 300);
    window.soundEngine.playHurt();

    if (p.hp <= 0) {
      triggerGameOver();
    }
  }

  function triggerGameOver() {
    state.mode = 'gameover';
    if (state.score > bestScore) {
      bestScore = state.score;
      saveBestScore(bestScore);
    }
    finalScoreEl.textContent = state.score.toLocaleString('pt-BR');
    finalWaveEl.textContent = String(state.wave);
    finalComboEl.textContent = `x${state.maxCombo.toFixed(1)}`;
    finalBestEl.textContent = bestScore.toLocaleString('pt-BR');
    menuBestEl.textContent = bestScore.toLocaleString('pt-BR');
    gameoverScreen.classList.remove('hidden');
  }

  function openUpgradeDraft() {
    state.mode = 'upgrade';
    window.soundEngine.playLevelUp();

    const available = UPGRADES.filter(u => (state.upgradeCounts[u.id] || 0) < u.max);
    if (available.length === 0) {
      // Fallback: heal + score bonus
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
      state.score += 500;
      state.mode = 'playing';
      setupWave(state.wave + 1);
      return;
    }

    // Shuffle and pick up to 3
    const pool = [...available].sort(() => Math.random() - 0.5).slice(0, 3);
    upgradeCardsEl.innerHTML = '';
    pool.forEach((up) => {
      const level = (state.upgradeCounts[up.id] || 0) + 1;
      const card = document.createElement('button');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="up-icon">${up.icon}</div>
        <div class="up-tag">${up.tag} • NV ${level}/${up.max}</div>
        <div class="up-title">${up.title}</div>
        <div class="up-desc">${up.desc}</div>
      `;
      card.addEventListener('click', () => {
        state.upgradeCounts[up.id] = level;
        up.apply(state);
        renderUpgradesStrip();
        upgradeScreen.classList.add('hidden');
        state.mode = 'playing';
        setupWave(state.wave + 1);
      });
      upgradeCardsEl.appendChild(card);
    });

    upgradeScreen.classList.remove('hidden');
  }

  function renderUpgradesStrip() {
    upgradesStripEl.innerHTML = '';
    for (const up of UPGRADES) {
      const lvl = state.upgradeCounts[up.id];
      if (!lvl) continue;
      const badge = document.createElement('div');
      badge.className = 'up-badge';
      badge.innerHTML = `${up.icon} ${up.title} <strong>x${lvl}</strong>`;
      upgradesStripEl.appendChild(badge);
    }
  }

  // Update Step
  function update(dt) {
    if (!state || state.mode !== 'playing') return;

    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return;
    }

    state.time += dt;
    if (state.hintTimer > 0) state.hintTimer -= dt;
    if (state.whipCooldown > 0) state.whipCooldown = Math.max(0, state.whipCooldown - dt);
    if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1.0;
    }

    // Spawning wave enemies
    if (state.waveSpawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const next = state.waveSpawnQueue.shift();
        spawnEnemy(next.type);
        state.spawnTimer = state.waveSpawnQueue.length > 0 ? state.waveSpawnQueue[0].delay : 0;
      }
    }

    // Player movement
    const p = state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashVx * dt;
      p.y += p.dashVy * dt;
      p.afterimages.push({ x: p.x, y: p.y, angle: p.angle, life: 0.18 });
    } else {
      let ix = 0;
      let iy = 0;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
      }
      const maxSpeed = 335 * (1 + 0.15 * state.upgrades.engine);
      const accel = 2400;
      p.vx += ix * accel * dt;
      p.vy += iy * accel * dt;

      const damp = Math.exp(-7.5 * dt);
      p.vx *= damp;
      p.vy *= damp;

      const curSpd = Math.hypot(p.vx, p.vy);
      if (curSpd > maxSpeed) {
        p.vx = (p.vx / curSpd) * maxSpeed;
        p.vy = (p.vy / curSpd) * maxSpeed;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    p.x = clamp(p.x, MARGIN + p.radius, width - MARGIN - p.radius);
    p.y = clamp(p.y, MARGIN + p.radius, height - MARGIN - p.radius);
    p.angle = Math.atan2(mouse.y - p.y, mouse.x - p.x);

    for (let i = p.afterimages.length - 1; i >= 0; i--) {
      p.afterimages[i].life -= dt;
      if (p.afterimages[i].life <= 0) p.afterimages.splice(i, 1);
    }

    // Vortex active
    if (state.vortexActive) {
      const v = state.vortexActive;
      v.timer -= dt;
      v.tick += dt;
      for (const e of state.enemies) {
        if (e.dead) continue;
        const dx = v.x - e.x;
        const dy = v.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 340) {
          const pull = (1 - d / 340) * 650;
          e.vx += (dx / d) * pull * dt;
          e.vy += (dy / d) * pull * dt;
        }
      }
      for (const orb of state.orbs) {
        const dx = v.x - orb.x;
        const dy = v.y - orb.y;
        const d = Math.hypot(dx, dy) || 1;
        // Tangential swirl + pull
        orb.vx += ((dx / d) * 620 - (dy / d) * 860) * dt;
        orb.vy += ((dy / d) * 620 + (dx / d) * 860) * dt;
        orb.hyperTimer = Math.max(orb.hyperTimer, 0.15);
      }
      if (v.timer <= 0) {
        addRing(v.x, v.y, 260, '#4de8ff', 0.42);
        addGridPulse(v.x, v.y, 250);
        window.soundEngine.playExplosion(true);
        state.shake = Math.max(state.shake, 11);
        for (const e of state.enemies) {
          if (!e.dead && dist(v.x, v.y, e.x, e.y) < 250 + e.radius) {
            damageEnemy(e, 95, (e.x - v.x) * 2.2, (e.y - v.y) * 2.2, true);
          }
        }
        state.vortexActive = null;
      }
    }

    // Orbs & Tether Physics
    for (const orb of state.orbs) {
      if (orb.hyperTimer > 0) orb.hyperTimer = Math.max(0, orb.hyperTimer - dt);
      orb.satAngle += dt * 4.5;

      const dx = p.x - orb.x;
      const dy = p.y - orb.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const nx = dx / d;
      const ny = dy / d;

      // Elastic tether spring when stretched beyond restLength
      if (d > orb.restLength) {
        const stretch = d - orb.restLength;
        const springF = stretch * 22;
        orb.vx += nx * springF * dt;
        orb.vy += ny * springF * dt;
      } else if (d < 44) {
        // Gentle repulsion so orb orbits cleanly instead of collapsing on player
        orb.vx -= nx * 360 * dt;
        orb.vy -= ny * 360 * dt;
      }

      // Subtle angular sustain so orb stays lively in motion
      const tangX = -ny;
      const tangY = nx;
      const tangSpeed = orb.vx * tangX + orb.vy * tangY;
      if (Math.abs(tangSpeed) < 140) {
        const dir = tangSpeed >= 0 ? 1 : -1;
        orb.vx += tangX * dir * 130 * dt;
        orb.vy += tangY * dir * 130 * dt;
      }

      // Air drag
      const orbDrag = Math.exp(-0.85 * dt);
      orb.vx *= orbDrag;
      orb.vy *= orbDrag;

      // Clamp max velocity
      const spd = Math.hypot(orb.vx, orb.vy);
      if (spd > 1350) {
        orb.vx = (orb.vx / spd) * 1350;
        orb.vy = (orb.vy / spd) * 1350;
      }

      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      // Bounce off arena walls (ricochet!)
      if (orb.x < MARGIN + orb.radius) {
        orb.x = MARGIN + orb.radius;
        orb.vx = Math.abs(orb.vx) * 0.88;
        spawnParticles(orb.x, orb.y, '#4de8ff', 4, 120);
      } else if (orb.x > width - MARGIN - orb.radius) {
        orb.x = width - MARGIN - orb.radius;
        orb.vx = -Math.abs(orb.vx) * 0.88;
        spawnParticles(orb.x, orb.y, '#4de8ff', 4, 120);
      }
      if (orb.y < MARGIN + orb.radius) {
        orb.y = MARGIN + orb.radius;
        orb.vy = Math.abs(orb.vy) * 0.88;
        spawnParticles(orb.x, orb.y, '#4de8ff', 4, 120);
      } else if (orb.y > height - MARGIN - orb.radius) {
        orb.y = height - MARGIN - orb.radius;
        orb.vy = -Math.abs(orb.vy) * 0.88;
        spawnParticles(orb.x, orb.y, '#4de8ff', 4, 120);
      }

      orb.trail.push({ x: orb.x, y: orb.y, hyper: orb.hyperTimer > 0 });
      if (orb.trail.length > 16) orb.trail.shift();

      // Deflect enemy projectiles
      for (let j = state.projectiles.length - 1; j >= 0; j--) {
        const proj = state.projectiles[j];
        if (dist(orb.x, orb.y, proj.x, proj.y) < orb.radius + proj.radius + 4) {
          spawnParticles(proj.x, proj.y, '#4de8ff', 7, 160);
          state.score += 15;
          state.vortexEnergy = Math.min(100, state.vortexEnergy + 4);
          state.projectiles.splice(j, 1);
          window.soundEngine.playPickup();
        }
      }
    }

    // Update Enemies & Collisions
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.dead) {
        state.enemies.splice(i, 1);
        continue;
      }

      if (e.flash > 0) e.flash -= dt;
      if (e.zapTimer > 0) e.zapTimer -= dt;
      for (const k of Object.keys(e.hitCooldowns)) {
        e.hitCooldowns[k] -= dt;
        if (e.hitCooldowns[k] <= 0) delete e.hitCooldowns[k];
      }

      updateEnemyAI(e, dt);

      // Enemy-enemy soft separation
      for (let j = i - 1; j >= 0; j--) {
        const o = state.enemies[j];
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const minD = e.radius + o.radius;
        if (d < minD) {
          const push = (minD - d) * 4;
          e.vx += (dx / d) * push * dt;
          e.vy += (dy / d) * push * dt;
          o.vx -= (dx / d) * push * dt;
          o.vy -= (dy / d) * push * dt;
        }
      }

      e.vx *= Math.exp(-3.5 * dt);
      e.vy *= Math.exp(-3.5 * dt);
      e.x = clamp(e.x + e.vx * dt, MARGIN + e.radius, width - MARGIN - e.radius);
      e.y = clamp(e.y + e.vy * dt, MARGIN + e.radius, height - MARGIN - e.radius);

      // Check Orb collisions
      for (const orb of state.orbs) {
        if (e.hitCooldowns[orb.id] > 0) continue;
        const d = dist(orb.x, orb.y, e.x, e.y);
        if (d < orb.radius + e.radius) {
          e.hitCooldowns[orb.id] = 0.16;
          const orbSpeed = Math.hypot(orb.vx, orb.vy);
          const speedRatio = clamp((orbSpeed - 90) / 720, 0, 1.85);
          const isCrit = orbSpeed > 560 || orb.hyperTimer > 0;
          const massMult = 1 + 0.25 * state.upgrades.critMass;
          const dmg = (18 + speedRatio * 48) * (isCrit ? 1.45 : 1) * massMult;

          const nx = (e.x - orb.x) / (d || 1);
          const ny = (e.y - orb.y) / (d || 1);

          // Bounce orb back slightly unless hyper
          if (orb.hyperTimer <= 0) {
            const vn = orb.vx * nx + orb.vy * ny;
            if (vn > 0) {
              orb.vx -= 1.25 * vn * nx;
              orb.vy -= 1.25 * vn * ny;
            }
          }

          window.soundEngine.playImpact(Math.min(1, speedRatio), isCrit);
          damageEnemy(e, dmg, nx * (220 + orbSpeed * 0.45), ny * (220 + orbSpeed * 0.45), isCrit, (orb.x + e.x) / 2, (orb.y + e.y) / 2);
          if (e.dead) break;
        }

        // Satellite blade hits
        if (!e.dead && state.upgrades.satellites > 0) {
          const satCount = state.upgrades.satellites * 2;
          const satDist = orb.radius + 18;
          for (let s = 0; s < satCount; s++) {
            const ang = orb.satAngle + (s * Math.PI * 2) / satCount;
            const sx = orb.x + Math.cos(ang) * satDist;
            const sy = orb.y + Math.sin(ang) * satDist;
            if (!e.hitCooldowns[`sat_${orb.id}`] && dist(sx, sy, e.x, e.y) < 8 + e.radius) {
              e.hitCooldowns[`sat_${orb.id}`] = 0.28;
              damageEnemy(e, 16 + state.upgrades.satellites * 6, 0, 0, false, sx, sy);
              break;
            }
          }
        }
      }

      // Electric tether beam damage
      if (!e.dead && state.upgrades.electric > 0 && e.zapTimer <= 0) {
        for (const orb of state.orbs) {
          if (distPointToSegment(e.x, e.y, p.x, p.y, orb.x, orb.y) < e.radius + 7) {
            e.zapTimer = 0.24;
            damageEnemy(e, 14 + state.upgrades.electric * 10, 0, 0, false);
            break;
          }
        }
      }

      // Player collision
      if (!e.dead && dist(p.x, p.y, e.x, e.y) < p.radius + e.radius - 3) {
        damagePlayer();
      }
    }

    // Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const proj = state.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;
      if (proj.life <= 0 || proj.x < MARGIN || proj.x > width - MARGIN || proj.y < MARGIN || proj.y > height - MARGIN) {
        state.projectiles.splice(i, 1);
        continue;
      }
      if (dist(p.x, p.y, proj.x, proj.y) < p.radius + proj.radius - 2) {
        state.projectiles.splice(i, 1);
        damagePlayer();
      }
    }

    // Pickups
    const magRadius = 95 * (1 + 0.75 * state.upgrades.magnet);
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      pk.life -= dt;
      pk.vx *= Math.exp(-5 * dt);
      pk.vy *= Math.exp(-5 * dt);
      const d = dist(p.x, p.y, pk.x, pk.y);
      if (d < magRadius) {
        const pull = (1 - d / magRadius) * 680 + 220;
        pk.vx += ((p.x - pk.x) / (d || 1)) * pull * dt * 8;
        pk.vy += ((p.y - pk.y) / (d || 1)) * pull * dt * 8;
      }
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;

      if (d < p.radius + 14) {
        if (pk.kind === 'heal') {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          addFloatingText(p.x, p.y - 20, '+1 VIDA', '#4effa1', 15);
        } else {
          state.vortexEnergy = Math.min(100, state.vortexEnergy + 14 * (1 + 0.3 * state.upgrades.magnet));
          state.score += 25;
        }
        window.soundEngine.playPickup();
        state.pickups.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) state.pickups.splice(i, 1);
    }

    // Particles, Rings, Texts, Grid Pulses
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-4 * dt);
      pt.vy *= Math.exp(-4 * dt);
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.rings.length - 1; i >= 0; i--) {
      state.rings[i].life -= dt;
      if (state.rings[i].life <= 0) state.rings.splice(i, 1);
    }

    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      t.y += t.vy * dt;
      t.life -= dt;
      if (t.life <= 0) state.texts.splice(i, 1);
    }

    for (let i = state.gridPulses.length - 1; i >= 0; i--) {
      const g = state.gridPulses[i];
      g.r += 520 * dt;
      g.life -= dt;
      if (g.life <= 0) state.gridPulses.splice(i, 1);
    }

    // Wave completion check
    if (state.waveSpawnQueue.length === 0 && state.enemies.length === 0) {
      state.waveClearDelay += dt;
      if (state.waveClearDelay >= 0.9) {
        openUpgradeDraft();
      }
    }

    updateHud();
  }

  function updateEnemyAI(e, dt) {
    const p = state.player;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;

    if (e.type === 'chaser' || e.type === 'mini' || e.type === 'tank' || e.type === 'splitter') {
      e.vx += nx * e.speed * 4 * dt;
      e.vy += ny * e.speed * 4 * dt;
      e.angle = Math.atan2(dy, dx);
    } else if (e.type === 'dasher') {
      e.aiTimer -= dt;
      if (e.aiState === 'move') {
        e.vx += nx * e.speed * 3.5 * dt;
        e.vy += ny * e.speed * 3.5 * dt;
        e.angle = Math.atan2(dy, dx);
        if (e.aiTimer <= 0 && d < 420) {
          e.aiState = 'charge';
          e.aiTimer = 0.65;
          e.aimAngle = Math.atan2(dy, dx);
        }
      } else if (e.aiState === 'charge') {
        e.vx *= 0.85;
        e.vy *= 0.85;
        e.angle = e.aimAngle;
        if (e.aiTimer <= 0) {
          e.aiState = 'lunge';
          e.aiTimer = 0.38;
          e.vx = Math.cos(e.aimAngle) * 620;
          e.vy = Math.sin(e.aimAngle) * 620;
        }
      } else {
        if (e.aiTimer <= 0) {
          e.aiState = 'move';
          e.aiTimer = rand(1.4, 2.2);
        }
      }
    } else if (e.type === 'sniper') {
      e.aiTimer -= dt;
      const desired = 290;
      if (d > desired + 40) {
        e.vx += nx * e.speed * 3 * dt;
        e.vy += ny * e.speed * 3 * dt;
      } else if (d < desired - 40) {
        e.vx -= nx * e.speed * 3 * dt;
        e.vy -= ny * e.speed * 3 * dt;
      } else {
        e.vx += -ny * e.speed * 2 * dt;
        e.vy += nx * e.speed * 2 * dt;
      }
      e.angle = Math.atan2(dy, dx);
      if (e.aiState === 'move' && e.aiTimer <= 0) {
        e.aiState = 'aim';
        e.aiTimer = 0.75;
        e.aimAngle = e.angle;
      } else if (e.aiState === 'aim') {
        e.aimAngle = Math.atan2(dy, dx);
        if (e.aiTimer <= 0) {
          e.aiState = 'move';
          e.aiTimer = rand(1.8, 2.6);
          state.projectiles.push({
            x: e.x + Math.cos(e.aimAngle) * 18,
            y: e.y + Math.sin(e.aimAngle) * 18,
            vx: Math.cos(e.aimAngle) * 390,
            vy: Math.sin(e.aimAngle) * 390,
            radius: 6,
            color: '#d27bff',
            life: 3.5
          });
        }
      }
    } else if (e.type === 'boss') {
      e.shieldAngle += dt * 1.4;
      e.aiTimer -= dt;
      e.angle = Math.atan2(dy, dx);

      // Keep mid-range pressure
      if (d > 190) {
        e.vx += nx * e.speed * 2.5 * dt;
        e.vy += ny * e.speed * 2.5 * dt;
      } else {
        e.vx += -ny * e.speed * 2.5 * dt;
        e.vy += nx * e.speed * 2.5 * dt;
      }

      if (e.aiTimer <= 0) {
        e.phase = (e.phase + 1) % 3;
        if (e.phase === 0) {
          // Radial burst
          const bullets = 10 + Math.floor(state.wave / 3) * 4;
          for (let k = 0; k < bullets; k++) {
            const ang = (k / bullets) * Math.PI * 2 + e.shieldAngle;
            state.projectiles.push({
              x: e.x + Math.cos(ang) * e.radius,
              y: e.y + Math.sin(ang) * e.radius,
              vx: Math.cos(ang) * 260,
              vy: Math.sin(ang) * 260,
              radius: 7,
              color: '#ff4b6b',
              life: 4.5
            });
          }
          e.aiTimer = 1.9;
        } else if (e.phase === 1) {
          // Dash lunge
          e.vx = nx * 560;
          e.vy = ny * 560;
          addRing(e.x, e.y, 90, '#ff4b6b', 0.3);
          e.aiTimer = 1.5;
        } else {
          // Aimed 5-way fan
          for (let k = -2; k <= 2; k++) {
            const ang = e.angle + k * 0.16;
            state.projectiles.push({
              x: e.x + Math.cos(ang) * e.radius,
              y: e.y + Math.sin(ang) * e.radius,
              vx: Math.cos(ang) * 340,
              vy: Math.sin(ang) * 340,
              radius: 7,
              color: '#ffd15c',
              life: 4.0
            });
          }
          e.aiTimer = 1.8;
        }
      }
    }
  }

  // HUD Sync
  function updateHud() {
    const p = state.player;
    if (hpBarEl.children.length !== p.maxHp) {
      hpBarEl.innerHTML = '';
      for (let i = 0; i < p.maxHp; i++) {
        const pip = document.createElement('div');
        pip.className = 'hp-pip';
        hpBarEl.appendChild(pip);
      }
    }
    Array.from(hpBarEl.children).forEach((el, i) => {
      el.classList.toggle('active', i < p.hp);
    });

    vortexFillEl.style.width = `${state.vortexEnergy}%`;
    vortexFillEl.classList.toggle('ready', state.vortexEnergy >= 100);

    const whipMax = 0.85 * Math.pow(0.75, state.upgrades.whip);
    const whipPct = 1 - state.whipCooldown / whipMax;
    whipFillEl.style.width = `${clamp(whipPct, 0, 1) * 100}%`;
    cdWhipEl.classList.toggle('ready', state.whipCooldown <= 0);

    const dashMax = 1.35 * Math.pow(0.78, state.upgrades.engine);
    const dashPct = 1 - state.dashCooldown / dashMax;
    dashFillEl.style.width = `${clamp(dashPct, 0, 1) * 100}%`;
    cdDashEl.classList.toggle('ready', state.dashCooldown <= 0);

    waveLabelEl.textContent = `ONDA ${state.wave}`;
    const remaining = state.enemies.length + state.waveSpawnQueue.length;
    enemiesLeftEl.textContent = `${remaining} ${remaining === 1 ? 'inimigo' : 'inimigos'}`;

    const boss = state.enemies.find(e => e.type === 'boss');
    if (boss) {
      bossHudEl.classList.remove('hidden');
      bossHpFillEl.style.width = `${clamp((boss.hp / boss.maxHp) * 100, 0, 100)}%`;
    } else {
      bossHudEl.classList.add('hidden');
    }

    scoreValEl.textContent = state.score.toLocaleString('pt-BR');
    comboValEl.textContent = `x${state.combo.toFixed(1)}`;
    comboBoxEl.classList.toggle('hot', state.combo >= 2.5);
  }

  // Rendering
  function render() {
    ctx.save();
    ctx.fillStyle = '#070913';
    ctx.fillRect(0, 0, width, height);

    // Screen Shake
    if (state && state.shake > 0) {
      ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    }

    drawGrid();

    // Arena boundary
    ctx.strokeStyle = 'rgba(77, 232, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(MARGIN, MARGIN, width - MARGIN * 2, height - MARGIN * 2);

    if (!state) {
      ctx.restore();
      return;
    }

    // Vortex field
    if (state.vortexActive) {
      const v = state.vortexActive;
      const pct = v.timer / v.maxTimer;
      const grad = ctx.createRadialGradient(v.x, v.y, 10, v.x, v.y, 240);
      grad.addColorStop(0, 'rgba(180, 107, 255, 0.45)');
      grad.addColorStop(0.5, 'rgba(77, 232, 255, 0.14)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 240, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(180, 107, 255, ${0.4 + 0.4 * pct})`;
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        const rad = 40 + r * 55 + Math.sin(state.time * 8 + r) * 8;
        ctx.arc(v.x, v.y, rad, state.time * (3 + r), state.time * (3 + r) + Math.PI * 1.3);
        ctx.stroke();
      }
    }

    // Rings
    for (const r of state.rings) {
      const p = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.maxRadius * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pickups
    for (const pk of state.pickups) {
      ctx.save();
      ctx.translate(pk.x, pk.y);
      ctx.fillStyle = pk.kind === 'heal' ? '#4effa1' : '#4de8ff';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      if (pk.kind === 'heal') {
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillRect(-2, -6, 4, 12);
      } else {
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Tether lines
    const p = state.player;
    for (const orb of state.orbs) {
      const d = dist(p.x, p.y, orb.x, orb.y);
      const tension = clamp((d - orb.restLength) / 140, 0, 1);

      ctx.save();
      if (state.upgrades.electric > 0) {
        // Jagged electric arc
        ctx.strokeStyle = '#7cf6ff';
        ctx.lineWidth = 2.5 + state.upgrades.electric * 0.6;
        ctx.shadowColor = '#4de8ff';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const segs = 9;
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const bx = p.x + (orb.x - p.x) * t + rand(-8, 8);
          const by = p.y + (orb.y - p.y) * t + rand(-8, 8);
          ctx.lineTo(bx, by);
        }
        ctx.lineTo(orb.x, orb.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = orb.hyperTimer > 0
          ? '#ffd15c'
          : `rgba(${Math.round(77 + tension * 178)}, ${Math.round(232 - tension * 110)}, ${Math.round(255 - tension * 100)}, 0.78)`;
        ctx.lineWidth = 2.5 + tension * 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(orb.x, orb.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Orb Trails & Orbs
    for (const orb of state.orbs) {
      for (let i = 1; i < orb.trail.length; i++) {
        const a = orb.trail[i - 1];
        const b = orb.trail[i];
        const ratio = i / orb.trail.length;
        ctx.strokeStyle = b.hyper
          ? `rgba(255, 209, 92, ${ratio * 0.65})`
          : `rgba(77, 232, 255, ${ratio * 0.45})`;
        ctx.lineWidth = orb.radius * 1.15 * ratio;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Orb Body
      ctx.save();
      ctx.translate(orb.x, orb.y);
      const isHyper = orb.hyperTimer > 0;
      const orbColor = isHyper ? '#ffd15c' : '#4de8ff';
      ctx.shadowColor = orbColor;
      ctx.shadowBlur = isHyper ? 26 : 16;

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, orb.radius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, orbColor);
      grad.addColorStop(1, isHyper ? '#ff6b3d' : '#1b5eff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
      ctx.fill();

      // Satellites
      if (state.upgrades.satellites > 0) {
        const satCount = state.upgrades.satellites * 2;
        const satDist = orb.radius + 18;
        ctx.fillStyle = '#eef4ff';
        ctx.shadowColor = '#4effa1';
        ctx.shadowBlur = 10;
        for (let s = 0; s < satCount; s++) {
          const ang = orb.satAngle + (s * Math.PI * 2) / satCount;
          const sx = Math.cos(ang) * satDist;
          const sy = Math.sin(ang) * satDist;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(ang + Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -5);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // Player afterimages & Player Ship
    for (const img of p.afterimages) {
      ctx.save();
      ctx.globalAlpha = img.life / 0.18 * 0.45;
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle);
      ctx.fillStyle = '#4de8ff';
      drawShipPath(p.radius);
      ctx.fill();
      ctx.restore();
    }

    if (p.invuln <= 0 || Math.floor(state.time * 20) % 2 === 0) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.shadowColor = '#4de8ff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#eef4ff';
      ctx.strokeStyle = '#4de8ff';
      ctx.lineWidth = 2.5;
      drawShipPath(p.radius);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Enemies
    for (const e of state.enemies) {
      drawEnemy(e);
    }

    // Projectiles
    for (const proj of state.projectiles) {
      ctx.save();
      ctx.fillStyle = proj.color;
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Texts
    for (const t of state.texts) {
      ctx.save();
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = `800 ${t.size}px 'Segoe UI', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // Onboarding hint on Wave 1
    if (state.wave === 1 && state.hintTimer > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(state.hintTimer / 2, 0, 0.85);
      ctx.font = '600 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9bb2db';
      ctx.fillText('Dica: Mova-se para girar a esfera • Clique Esq. para dar o Estalo Magnético na direção do cursor!', width / 2, height - 34);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawShipPath(r) {
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r * 0.8, -r * 0.85);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.8, r * 0.85);
    ctx.closePath();
  }

  function drawEnemy(e) {
    ctx.save();

    // Telegraph lines
    if ((e.type === 'dasher' && e.aiState === 'charge') || (e.type === 'sniper' && e.aiState === 'aim')) {
      ctx.strokeStyle = e.type === 'dasher' ? 'rgba(255, 209, 92, 0.5)' : 'rgba(210, 123, 255, 0.55)';
      ctx.lineWidth = e.type === 'dasher' ? 2 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.aimAngle) * 520, e.y + Math.sin(e.aimAngle) * 520);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    const col = e.flash > 0 ? '#ffffff' : e.color;
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : 'rgba(12, 16, 32, 0.85)';
    ctx.strokeStyle = col;
    ctx.lineWidth = e.type === 'tank' || e.type === 'boss' ? 3.5 : 2.5;
    ctx.shadowColor = e.color;
    ctx.shadowBlur = e.type === 'boss' ? 22 : 12;

    const sides =
      e.type === 'chaser' || e.type === 'mini' ? 4 :
      e.type === 'dasher' ? 3 :
      e.type === 'splitter' ? 5 :
      e.type === 'sniper' ? 6 : 8;

    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rad = i === 0 && e.type === 'dasher' ? e.radius * 1.25 : e.radius;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Boss rotating ring
    if (e.type === 'boss') {
      ctx.rotate(-e.angle + e.shieldAngle);
      ctx.strokeStyle = 'rgba(255, 209, 92, 0.75)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 11, i * Math.PI / 2 + 0.15, i * Math.PI / 2 + 0.95);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Small HP bar for damaged tanks/splitters
    if (e.hp < e.maxHp && e.type !== 'boss') {
      const w = e.radius * 1.8;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(e.x - w / 2, e.y + e.radius + 6, w, 4);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - w / 2, e.y + e.radius + 6, w * clamp(e.hp / e.maxHp, 0, 1), 4);
    }
  }

  function drawGrid() {
    const step = 52;
    ctx.strokeStyle = 'rgba(77, 232, 255, 0.055)';
    ctx.lineWidth = 1;

    for (let x = MARGIN; x < width - MARGIN; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, MARGIN);
      ctx.lineTo(x, height - MARGIN);
      ctx.stroke();
    }
    for (let y = MARGIN; y < height - MARGIN; y += step) {
      ctx.beginPath();
      ctx.moveTo(MARGIN, y);
      ctx.lineTo(width - MARGIN, y);
      ctx.stroke();
    }

    if (state) {
      for (const g of state.gridPulses) {
        const alpha = (g.life / g.maxLife) * 0.22;
        ctx.strokeStyle = `rgba(77, 232, 255, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function togglePause() {
    if (!state) return;
    if (state.mode === 'playing') {
      state.mode = 'paused';
      pauseScreen.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseScreen.classList.add('hidden');
    }
  }

  function toggleMute() {
    const muted = window.soundEngine.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  }

  // Loop
  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    render();
    animId = requestAnimationFrame(loop);
  }

  // Event Listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      if (!state) return;
      if (state.mode === 'playing') triggerDash();
    } else if (e.code === 'KeyE') {
      triggerVortex();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ') {
      triggerWhip();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
    } else if (e.code === 'KeyM') {
      toggleMute();
    } else if (e.code === 'Enter') {
      if (!startScreen.classList.contains('hidden')) startGame();
      else if (!gameoverScreen.classList.contains('hidden')) startGame();
    } else if (state && state.mode === 'upgrade' && (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')) {
      const idx = Number(e.code.slice(-1)) - 1;
      const cards = upgradeCardsEl.querySelectorAll('.upgrade-card');
      if (cards[idx]) cards[idx].click();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      mouse.down = true;
      triggerWhip();
    } else if (e.button === 2) {
      triggerVortex();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  btnStart.addEventListener('click', startGame);
  btnRetry.addEventListener('click', startGame);
  btnResume.addEventListener('click', togglePause);
  btnRestartPause.addEventListener('click', startGame);
  btnMute.addEventListener('click', toggleMute);
  btnPause.addEventListener('click', togglePause);

  lastTime = performance.now();
  animId = requestAnimationFrame(loop);
})();
