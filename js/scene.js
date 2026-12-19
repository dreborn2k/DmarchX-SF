window.SceneEngine = (() => {
  const container = document.getElementById('viewport');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f19);
  scene.fog = new THREE.Fog(0x0b0f19, 24, 58);

  const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    120
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Lighting setup
  const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
  dirLight.position.set(10, 16, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 45;
  dirLight.shadow.camera.left = -14;
  dirLight.shadow.camera.right = 14;
  dirLight.shadow.camera.top = 12;
  dirLight.shadow.camera.bottom = -12;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.45);
  rimLight.position.set(-10, 6, -10);
  scene.add(rimLight);

  // Floor Grid
  const grid = new THREE.GridHelper(34, 34, 0x1e293b, 0x131c31);
  grid.position.y = -0.02;
  scene.add(grid);

  // Shared Materials
  const matAlu = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.32 });
  const matDarkAlu = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const matBelt = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.85, metalness: 0.05 });
  const matPanel = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });

  // Base Aluminium Extrusion 2020/2040 Frame
  const frameGroup = new THREE.Group();
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 6.2), matAlu);
  tableTop.position.set(0, 0.14, 0);
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  frameGroup.add(tableTop);

  const legGeo = new THREE.BoxGeometry(0.32, 1.4, 0.32);
  [[-7.4, -2.7], [7.4, -2.7], [-7.4, 2.7], [7.4, 2.7]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, matDarkAlu);
    leg.position.set(x, -0.7, z);
    frameGroup.add(leg);
  });
  scene.add(frameGroup);

  // Collinear datum alignment lines (Station 1 & Station 2)
  const datumMatRed = new THREE.LineDashedMaterial({ color: 0xef4444, dashSize: 0.2, gapSize: 0.12 });
  [-1.4, 1.2].forEach(x => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0.31, -2.6),
      new THREE.Vector3(x, 0.31, 2.6)
    ]);
    const line = new THREE.Line(geo, datumMatRed);
    line.computeLineDistances();
    scene.add(line);
  });

  // Modular 3D Assemblies
  const partGroups = {};
  const animRefs = {
    feederArm: null,
    pusher1: null,
    pusher2: null,
    swapArm: null,
    ledS0: null,
    ledS1: null,
    ledS2: null,
    towerGreen: null,
    towerYellow: null
  };

  // 1. Conveyor Mini
  const gConv = new THREE.Group();
  const belt = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 1.6), matBelt);
  belt.position.set(-0.2, 1.0, 0);
  belt.castShadow = true;
  belt.receiveShadow = true;
  gConv.add(belt);
  const railF = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.28, 0.14), matAlu);
  railF.position.set(-0.2, 1.02, 0.87);
  const railB = railF.clone();
  railB.position.z = -0.87;
  gConv.add(railF, railB);
  [-3.8, -0.2, 3.4].forEach(x => {
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), matDarkAlu);
    s1.position.set(x, 0.64, 0.82);
    const s2 = s1.clone();
    s2.position.z = -0.82;
    gConv.add(s1, s2);
  });
  partGroups.conveyor = gConv;

  // 2. Rotary Pick-and-Place Feeder (Station 1 - Left)
  const gFeed = new THREE.Group();
  const feedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.35, 24), matDarkAlu);
  feedBase.position.set(-5.6, 0.45, -1.1);
  gFeed.add(feedBase);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.5, 16), matAlu);
  mast.position.set(-5.6, 1.7, -1.1);
  mast.castShadow = true;
  gFeed.add(mast);
  const armPivot = new THREE.Group();
  armPivot.position.set(-5.6, 2.65, -1.1);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.26), matAlu);
  boom.position.set(0.9, 0, 0);
  armPivot.add(boom);
  const gripper = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.55, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.4, roughness: 0.3 })
  );
  gripper.position.set(1.85, -0.35, 0);
  armPivot.add(gripper);
  gFeed.add(armPivot);
  animRefs.feederArm = armPivot;
  const magTray = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.5), matPanel);
  magTray.position.set(-6.0, 0.38, 1.15);
  gFeed.add(magTray);
  partGroups.feeder = gFeed;

  // 3. Sensor Homing S0 (E18-D80NK)
  const gS0 = new THREE.Group();
  const s0Post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), matDarkAlu);
  s0Post.position.set(-3.3, 0.85, 1.08);
  const s0Body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b })
  );
  s0Body.rotation.x = Math.PI / 2;
  s0Body.position.set(-3.3, 1.28, 0.96);
  const led0 = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  led0.position.set(-3.3, 1.38, 1.08);
  animRefs.ledS0 = led0;
  gS0.add(s0Post, s0Body, led0);
  partGroups.sensor_s0 = gS0;

  // 4. Station 1: Metal Sorting (Collinear LJ12A3 + Pusher TN16x50 + Chute)
  const gSt1 = new THREE.Group();
  const s1Body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x2563eb })
  );
  s1Body.rotation.x = Math.PI / 2;
  s1Body.position.set(-1.4, 1.28, 1.02);
  const led1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  led1.position.set(-1.4, 1.42, 1.08);
  animRefs.ledS1 = led1;
  const p1Cyl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 1.15), matAlu);
  p1Cyl.position.set(-1.4, 1.25, -1.52);
  const p1Rod = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.25, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
  );
  p1Rod.position.set(-1.4, 1.25, -1.05);
  animRefs.pusher1 = p1Rod;
  const chute1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.12, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 })
  );
  chute1.position.set(-1.4, 0.72, 1.55);
  chute1.rotation.x = 0.25;
  const bin1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.42, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  bin1.position.set(-1.4, 0.48, 2.35);
  gSt1.add(s1Body, led1, p1Cyl, p1Rod, chute1, bin1);
  partGroups.st1_metal = gSt1;

  // 5. Station 2: White Sorting (Collinear E3X-NA11 + Pusher 2 + Chute)
  const gSt2 = new THREE.Group();
  const s2Body = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4 })
  );
  s2Body.position.set(1.2, 1.28, 1.02);
  const led2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  led2.position.set(1.2, 1.48, 1.02);
  animRefs.ledS2 = led2;
  const p2Cyl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 1.15), matAlu);
  p2Cyl.position.set(1.2, 1.25, -1.52);
  const p2Rod = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.25, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
  );
  p2Rod.position.set(1.2, 1.25, -1.05);
  animRefs.pusher2 = p2Rod;
  const chute2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.12, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 })
  );
  chute2.position.set(1.2, 0.72, 1.55);
  chute2.rotation.x = 0.25;
  const bin2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.42, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 })
  );
  bin2.position.set(1.2, 0.48, 2.35);
  gSt2.add(s2Body, led2, p2Cyl, p2Rod, chute2, bin2);
  partGroups.st2_white = gSt2;

  // 6. Station 3: End Bin (Black / OK)
  const gSt3 = new THREE.Group();
  const bin3 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.5), matPanel);
  bin3.position.set(4.1, 0.55, 0);
  bin3.castShadow = true;
  gSt3.add(bin3);
  partGroups.st3_bin = gSt3;

  // 7. Rotary Tray Swapper (End-of-Line)
  const gSwap = new THREE.Group();
  const swapMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.3, 16), matAlu);
  swapMast.position.set(4.8, 1.45, -1.45);
  gSwap.add(swapMast);
  const swapPivot = new THREE.Group();
  swapPivot.position.set(4.8, 2.35, -1.45);
  const swapBoom = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.22), matAlu);
  swapBoom.position.set(-0.6, 0, 0.3);
  const swapHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.22, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xa855f7 })
  );
  swapHead.position.set(-1.3, -0.18, 0.3);
  swapPivot.add(swapBoom, swapHead);
  gSwap.add(swapPivot);
  animRefs.swapArm = swapPivot;
  const emptyStack = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.35, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x64748b })
  );
  emptyStack.position.set(5.6, 0.45, -0.35);
  const fullStack = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.35, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  fullStack.position.set(5.6, 0.45, 1.1);
  gSwap.add(emptyStack, fullStack);
  partGroups.tray_swap = gSwap;

  // 8. Control Panel (PLC + PSU + ESP32 IIoT + Tower Light)
  const gPanel = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 2.8), matPanel);
  box.position.set(6.55, 1.38, 0);
  box.castShadow = true;
  gPanel.add(box);
  const plc = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.7, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  plc.position.set(5.48, 1.85, -0.6);
  const esp = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.55, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x0284c7 })
  );
  esp.position.set(5.48, 1.85, 0.6);
  const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), matAlu);
  tPole.position.set(6.6, 2.78, -1.0);
  const tGreen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  tGreen.position.set(6.6, 3.18, -1.0);
  const tYellow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12),
    new THREE.MeshBasicMaterial({ color: 0x334155 })
  );
  tYellow.position.set(6.6, 3.4, -1.0);
  animRefs.towerGreen = tGreen;
  animRefs.towerYellow = tYellow;
  gPanel.add(plc, esp, tPole, tGreen, tYellow);
  partGroups.panel = gPanel;

  Object.values(partGroups).forEach(g => {
    g.visible = false;
    scene.add(g);
  });

  // Camera orbit with smooth damping + touch pinch-to-zoom + auto-fit
  let targetTheta = 0.62;
  let targetPhi = 0.95;
  let targetRadius = 17.5;
  let theta = 0.62;
  let phi = 0.95;
  let radius = 17.5;
  const targetLook = new THREE.Vector3(0.2, 0.9, 0);
  const currentLook = new THREE.Vector3(0.2, 0.9, 0);

  let isPointerDown = false;
  let px = 0;
  let py = 0;
  let isPinching = false;
  let prevPinchDist = 0;
  let prevMidX = 0;
  let prevMidY = 0;

  function applyCameraImmediate() {
    camera.position.set(
      currentLook.x + radius * Math.sin(phi) * Math.sin(theta),
      currentLook.y + radius * Math.cos(phi),
      currentLook.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(currentLook);
  }

  function updateDamping() {
    const ease = 0.12;
    theta += (targetTheta - theta) * ease;
    phi += (targetPhi - phi) * ease;
    radius += (targetRadius - radius) * ease;
    currentLook.lerp(targetLook, ease);
    applyCameraImmediate();
  }

  // Autofit camera to full SF-03 assembly based on viewport aspect ratio
  function fitCameraToScene() {
    const bounds = new THREE.Box3(
      new THREE.Vector3(-7.8, 0, -3.2),
      new THREE.Vector3(7.8, 3.6, 3.2)
    );
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);

    const fitH = (size.y * 0.5) / Math.tan(fovRad * 0.5);
    const fitW = (size.x * 0.5) / (Math.tan(fovRad * 0.5) * Math.max(aspect, 0.45));
    const dist = Math.max(fitH, fitW) * 1.32;

    targetLook.copy(center);
    targetTheta = aspect < 1 ? 0.45 : 0.62;
    targetPhi = aspect < 1 ? 0.88 : 0.95;
    targetRadius = Math.max(10, Math.min(36, dist));
  }

  // Desktop Mouse Orbit & Wheel Zoom
  const el = renderer.domElement;
  el.addEventListener('mousedown', e => {
    isPointerDown = true;
    px = e.clientX;
    py = e.clientY;
  });
  window.addEventListener('mouseup', () => {
    isPointerDown = false;
  });
  window.addEventListener('mousemove', e => {
    if (!isPointerDown) return;
    targetTheta -= (e.clientX - px) * 0.0065;
    targetPhi = Math.max(0.22, Math.min(1.42, targetPhi - (e.clientY - py) * 0.0065));
    px = e.clientX;
    py = e.clientY;
  });
  el.addEventListener('wheel', e => {
    e.preventDefault();
    targetRadius = Math.max(7, Math.min(38, targetRadius + e.deltaY * 0.015));
  }, { passive: false });

  // Mobile Touch: 1-Finger Smooth Orbit & 2-Finger Pinch Zoom + Pan
  function getTouchDist(t1, t2) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  el.addEventListener('touchstart', e => {
    if (e.touches.length === 1) {
      isPinching = false;
      isPointerDown = true;
      px = e.touches[0].clientX;
      py = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      isPointerDown = false;
      isPinching = true;
      prevPinchDist = getTouchDist(e.touches[0], e.touches[1]);
      prevMidX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
      prevMidY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
    }
  }, { passive: true });

  el.addEventListener('touchmove', e => {
    if (e.touches.length === 1 && isPointerDown) {
      e.preventDefault();
      const dx = e.touches[0].clientX - px;
      const dy = e.touches[0].clientY - py;
      targetTheta -= dx * 0.0075;
      targetPhi = Math.max(0.22, Math.min(1.42, targetPhi - dy * 0.0075));
      px = e.touches[0].clientX;
      py = e.touches[0].clientY;
    } else if (e.touches.length === 2 && isPinching) {
      e.preventDefault();
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      const deltaDist = prevPinchDist - dist;
      targetRadius = Math.max(7, Math.min(38, targetRadius + deltaDist * 0.045));
      prevPinchDist = dist;

      const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
      const panSpeed = radius * 0.0012;
      targetLook.x -= (midX - prevMidX) * panSpeed * Math.cos(theta);
      targetLook.z += (midX - prevMidX) * panSpeed * Math.sin(theta);
      targetLook.y += (midY - prevMidY) * panSpeed * 0.6;
      prevMidX = midX;
      prevMidY = midY;
    }
  }, { passive: false });

  el.addEventListener('touchend', e => {
    if (e.touches.length === 0) {
      isPointerDown = false;
      isPinching = false;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    fitCameraToScene();
  });

  // Initial autofit on load
  fitCameraToScene();
  applyCameraImmediate();

  return {
    scene,
    camera,
    renderer,
    partGroups,
    animRefs,
    updateDamping,
    resetCamera: fitCameraToScene
  };
})();
