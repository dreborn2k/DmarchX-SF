window.App = (() => {
  const { PART_DEFS, INITIAL_STATS } = window.DMARCHX_CONFIG;
  const { scene, camera, renderer, partGroups, animRefs, updateDamping, resetCamera } = window.SceneEngine;


  const state = {
    installed: new Set(),
    running: false,
    nextType: 'METAL',
    stats: { ...INITIAL_STATS },
    trayCount: 0,
    lastEvent: 'SYSTEM_INIT'
  };

  const workpieces = [];
  let spawnTimer = 0, p1Anim = 0, p2Anim = 0, swapAnim = 0;

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.style.opacity = '0', 2200);
  }

  // Exclusive mobile drawers (Zero Overlap)
  function openPanel(side) {
    renderUI(); // Ensure panel content is always freshly rendered when opened
    const left = document.getElementById('leftPanel');
    const right = document.getElementById('rightPanel');
    const backdrop = document.getElementById('drawerBackdrop');
    if (side === 'left') {
      left.classList.add('is-open');
      right.classList.remove('is-open');
    } else {
      right.classList.add('is-open');
      left.classList.remove('is-open');
    }
    backdrop.classList.remove('hidden');
  }

  function closePanels() {
    document.getElementById('leftPanel').classList.remove('is-open');
    document.getElementById('rightPanel').classList.remove('is-open');
    document.getElementById('drawerBackdrop').classList.add('hidden');
  }

  function renderUI() {
    document.getElementById('partsList').innerHTML = PART_DEFS.map(p => {
      const ok = state.installed.has(p.id);
      return `<button onclick="App.togglePart('${p.id}')" class="w-full text-left p-2.5 rounded-xl border flex justify-between items-center ${ok ? 'bg-cyan-500/15 border-cyan-500/50 text-white' : 'bg-slate-900/70 border-slate-700 text-slate-300'}">
        <div class="min-w-0 pr-2"><div class="text-[11px] font-semibold truncate">${p.name}</div><div class="text-[9px] text-slate-400 truncate">${p.desc}</div></div>
        <span class="text-[9px] font-mono px-1.5 py-0.5 rounded ${ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${ok ? 'OK' : 'ADD'}</span>
      </button>`;
    }).join('');

    document.getElementById('assemblyCount').textContent = `${state.installed.size}/${PART_DEFS.length}`;

    const checks = [
      ['Konveyor & S0', state.installed.has('conveyor') && state.installed.has('sensor_s0')],
      ['ST1 Sejajar (Pusher ↔ Bak)', state.installed.has('st1_metal')],
      ['ST2 Sejajar (Pusher ↔ Bak)', state.installed.has('st2_white')],
      ['Panel PLC + ESP32', state.installed.has('panel')]
    ];
    document.getElementById('validationChecklist').innerHTML = checks.map(([lbl, ok]) =>
      `<div class="flex justify-between"><span>${lbl}</span><span class="${ok ? 'text-emerald-400' : 'text-amber-500'}">${ok ? '✓' : '•'}</span></div>`
    ).join('');

    document.getElementById('kpiTotal').textContent = state.stats.total;
    document.getElementById('kpiMetal').textContent = state.stats.metal;
    document.getElementById('kpiWhite').textContent = state.stats.white;
    document.getElementById('kpiBlack').textContent = state.stats.black;
    document.getElementById('kpiTrays').textContent = state.stats.trays;

    document.getElementById('jsonStream').textContent = JSON.stringify({
      device: 'DMARCHX-SF-03',
      status: state.running ? 'RUNNING' : 'STANDBY',
      count_total: state.stats.total,
      count_metal: state.stats.metal,
      count_white: state.stats.white,
      count_black: state.stats.black,
      tray_swaps: state.stats.trays,
      event: state.lastEvent
    }, null, 2);
  }

  function autoAssemble() {
    PART_DEFS.forEach(p => { state.installed.add(p.id); partGroups[p.id].visible = true; });
    state.lastEvent = 'ASSEMBLY_COMPLETE';
    showToast('Seluruh 8 modul SF-03 terakit!');
    renderUI();
  }

  function togglePart(id) {
    if (state.installed.has(id)) { state.installed.delete(id); partGroups[id].visible = false; }
    else { state.installed.add(id); partGroups[id].visible = true; }
    renderUI();
  }

  function clearAssembly() {
    state.running = false;
    state.installed.clear();
    Object.values(partGroups).forEach(g => g.visible = false);
    workpieces.forEach(w => scene.remove(w.mesh));
    workpieces.length = 0;
    renderUI();
  }

  function setMode(mode) {
    document.getElementById('btnModeAssembly').className = mode === 'assembly' ? 'px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-600 text-white' : 'px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold text-slate-400';
    document.getElementById('btnModeSim').className = mode === 'simulate' ? 'px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white' : 'px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold text-slate-400';
    if (mode === 'simulate' && state.installed.size < PART_DEFS.length) autoAssemble();
  }

  function toggleSimulation() {
    if (state.installed.size < PART_DEFS.length) autoAssemble();
    state.running = !state.running;
    document.getElementById('btnRunSim').textContent = state.running ? '⏸ STOP' : '▶ RUN';
    document.getElementById('simStateLabel').textContent = state.running ? 'RUNNING' : 'STANDBY';
    renderUI();
  }

  function spawnWorkpiece(forced) {
    const type = forced || state.nextType;
    const color = type === 'METAL' ? 0xcbd5e1 : type === 'WHITE' ? 0xf8fafc : 0x1e293b;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16), new THREE.MeshStandardMaterial({ color }));
    mesh.position.set(-3.7, 1.24, 0);
    scene.add(mesh);
    workpieces.push({ mesh, type, sorted: false });
    if (!forced) state.nextType = type === 'METAL' ? 'WHITE' : type === 'WHITE' ? 'BLACK' : 'METAL';
    state.lastEvent = `FEED_${type}`;
    renderUI();
  }

  function setNextType(t) { state.nextType = t; showToast(`Next: ${t}`); }

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Smooth damped orbit, pan & pinch zoom
    if (typeof updateDamping === 'function') updateDamping();

    if (animRefs.feederArm && state.running) animRefs.feederArm.rotation.y = Math.sin(t * 2.1) * 0.55 - 0.15;
    if (p1Anim > 0 && animRefs.pusher1) { p1Anim = Math.max(0, p1Anim - dt * 3); animRefs.pusher1.position.z = -1.05 + Math.sin(p1Anim * Math.PI) * 0.95; }
    if (p2Anim > 0 && animRefs.pusher2) { p2Anim = Math.max(0, p2Anim - dt * 3); animRefs.pusher2.position.z = -1.05 + Math.sin(p2Anim * Math.PI) * 0.95; }
    if (swapAnim > 0 && animRefs.swapArm) { swapAnim = Math.max(0, swapAnim - dt); animRefs.swapArm.rotation.y = Math.sin(swapAnim * Math.PI) * 1.2; }

    if (state.running) {
      spawnTimer += dt;
      if (spawnTimer > 2.4) { spawnTimer = 0; spawnWorkpiece(); }
    }

    for (let i = workpieces.length - 1; i >= 0; i--) {
      const w = workpieces[i];
      if (!w.sorted) {
        w.mesh.position.x += dt * 1.65;
        if (w.type === 'METAL' && w.mesh.position.x >= -1.4) { w.sorted = true; p1Anim = 1; state.stats.total++; state.stats.metal++; state.trayCount++; renderUI(); }
        else if (w.type === 'WHITE' && w.mesh.position.x >= 1.2) { w.sorted = true; p2Anim = 1; state.stats.total++; state.stats.white++; state.trayCount++; renderUI(); }
        else if (w.type === 'BLACK' && w.mesh.position.x >= 3.85) { w.sorted = true; state.stats.total++; state.stats.black++; state.trayCount++; scene.remove(w.mesh); workpieces.splice(i, 1); renderUI(); continue; }
        if (state.trayCount >= 4) { state.trayCount = 0; state.stats.trays++; swapAnim = 1; renderUI(); }
      } else {
        w.mesh.position.z += dt * 3.0;
        if (w.mesh.position.z > 2.3) { scene.remove(w.mesh); workpieces.splice(i, 1); }
      }
    }
    renderer.render(scene, camera);
  }

  // Ensure initial UI & autofit run cleanly after DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      autoAssemble();
      resetCamera();
      renderUI();
    });
  } else {
    autoAssemble();
    resetCamera();
    renderUI();
  }
  animate();

  return { openPanel, closePanels, autoAssemble, togglePart, clearAssembly, setMode, toggleSimulation, spawnWorkpiece, setNextType };
})();
