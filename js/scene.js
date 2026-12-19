```javascript
window.SceneEngine = (() => {
  const container = document.getElementById('viewport');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f19);
  scene.fog = new THREE.Fog(0x0b0f19, 22, 55);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
  dirLight.position.set(10, 16, 12);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const grid = new THREE.GridHelper(32, 32, 0x1e293b, 0x131c31);
  grid.position.y = -0.02;
  scene.add(grid);

  const matAlu = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.32 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const matBelt = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.85 });
  const matPanel = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });

  // Base table
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 6.2), matAlu);
  tableTop.position.set(0, 0.14, 0);
  tableTop.receiveShadow = true;
  scene.add(tableTop);

  // Red collinear datum lines
  const datumMat = new THREE.LineDashedMaterial({ color: 0xef4444, dashSize: 0.2, gapSize: 0.12 });
  [-1.4, 1.2].forEach(x => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0.31, -2.6), new THREE.Vector3(x, 0.31, 2.6)]);
    const line = new THREE.Line(geo, datumMat);
    line.computeLineDistances();
    scene.add(line);
  });

  const partGroups = {};
  const animRefs = {};

  function buildModules() {
    // Conveyor
    const gConv = new THREE.Group();
    const belt = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 1.6), matBelt);
    belt.position.set(-0.2, 1.0, 0);
    gConv.add(belt);
    const railF = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.28, 0.14), matAlu);
    railF.position.set(-0.2, 1.02, 0.87);
    const railB = railF.clone(); railB.position.z = -0.87;
    gConv.add(railF, railB);
    partGroups.conveyor = gConv;

    // Rotary Feeder
    const gFeed = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.5, 16), matAlu);
    mast.position.set(-5.6, 1.7, -1.1);
    const arm = new THREE.Group(); arm.position.set(-5.6, 2.65, -1.1);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.26), matAlu); boom.position.set(0.9, 0, 0);
    arm.add(boom);
    gFeed.add(mast, arm);
    animRefs.feederArm = arm;
    partGroups.feeder = gFeed;

    // Sensor S0
    const gS0 = new THREE.Group();
    const s0 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    s0.rotation.x = Math.PI / 2; s0.position.set(-3.3, 1.28, 0.96);
    gS0.add(s0);
    partGroups.sensor_s0 = gS0;

    // ST1 Metal
    const gSt1 = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.65), matAlu);
    p1.position.set(-1.4, 1.25, -1.05);
    const bin1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.9), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    bin1.position.set(-1.4, 0.48, 2.35);
    gSt1.add(p1, bin1);
    animRefs.pusher1 = p1;
    partGroups.st1_metal = gSt1;

    // ST2 White
    const gSt2 = new THREE.Group();
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.65), matAlu);
    p2.position.set(1.2, 1.25, -1.05);
    const bin2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
    bin2.position.set(1.2, 0.48, 2.35);
    gSt2.add(p2, bin2);
    animRefs.pusher2 = p2;
    partGroups.st2_white = gSt2;

    // ST3 End Bin
    const gSt3 = new THREE.Group();
    const bin3 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.5), matPanel);
    bin3.position.set(4.1, 0.55, 0);
    gSt3.add(bin3);
    partGroups.st3_bin = gSt3;

    // Rotary Tray Swapper
    const gSwap = new THREE.Group();
    const sMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.3, 16), matAlu);
    sMast.position.set(4.8, 1.45, -1.45);
    const sArm = new THREE.Group(); sArm.position.set(4.8, 2.35, -1.45);
    const sBoom = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.22), matAlu); sBoom.position.set(-0.6, 0, 0.3);
    sArm.add(sBoom);
    gSwap.add(sMast, sArm);
    animRefs.swapArm = sArm;
    partGroups.tray_swap = gSwap;

    // Panel PLC + ESP32
    const gPanel = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 2.8), matPanel);
    box.position.set(6.55, 1.38, 0);
    gPanel.add(box);
    partGroups.panel = gPanel;

    Object.values(partGroups).forEach(g => { g.visible = false; scene.add(g); });
  }
  buildModules();

  // Camera orbit
  let theta = 0.62, phi = 0.95, radius = 17.5, dragging = false, px = 0, py = 0;
  function updateCam() {
    camera.position.set(
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(0.2, 0.9, 0);
  }
  updateCam();

  renderer.domElement.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; });
  window.addEventListener('pointerup', () => dragging = false);
  window.addEventListener('pointermove', e => {
    if (!dragging) return;
    theta -= (e.clientX - px) * 0.006;
    phi = Math.max(0.22, Math.min(1.42, phi - (e.clientY - py) * 0.006));
    px = e.clientX; py = e.clientY;
    updateCam();
  });
  renderer.domElement.addEventListener('wheel', e => {
    e.preventDefault();
    radius = Math.max(7, Math.min(30, radius + e.deltaY * 0.012));
    updateCam();
  }, { passive: false });

  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  return {
    scene, camera, renderer, partGroups, animRefs,
    resetCamera: () => { theta = 0.62; phi = 0.95; radius = 17.5; updateCam(); }
  };
})();
```
