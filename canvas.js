// 3D WebGL Campus Walking Simulator using Three.js

import * as THREE from 'three';

let scene, camera, renderer, player, clock;
let buildings = [];
let keys = { w: false, a: false, s: false, d: false, ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false };
let joystickVector = { x: 0, y: 0 }; // Mobile touch velocity
let activeProximityCallback = null;
let currentNearBuilding = null;

// Campus Landmarks coordinates
export const landmarks = [
  {
    id: "admin",
    name: "Admin Block",
    color: 0xff007f, // Neon Pink
    position: { x: -15, z: -15 },
    size: { w: 8, h: 5, d: 8 },
    info: "Click to view Survival Checklist & guides",
    panelId: "modal-guide"
  },
  {
    id: "auditorium",
    name: "Silver Jubilee Auditorium",
    color: 0x00f3ff, // Neon Cyan
    position: { x: 15, z: -15 },
    size: { w: 10, h: 6, d: 10 },
    info: "Click to check orientation schedules & events",
    panelId: "modal-guide" // Maps to guides
  },
  {
    id: "csg",
    name: "CSG & Library",
    color: 0x9d00ff, // Neon Purple
    position: { x: -15, z: 15 },
    size: { w: 9, h: 5, d: 9 },
    info: "Click to check CSG labs and library hacks",
    panelId: "modal-dept"
  },
  {
    id: "canteen",
    name: "Canteen & Hostels",
    color: 0xfffb00, // Neon Yellow
    position: { x: 15, z: 15 },
    size: { w: 9, h: 4, d: 9 },
    info: "Click to view canteen prices and hostel mess menu",
    panelId: "modal-canteen"
  },
  {
    id: "ngl",
    name: "NGL Anonymous Mailbox",
    color: 0x39ff14, // Neon Green
    position: { x: 0, z: 0 },
    size: { w: 3, h: 3, d: 3 },
    info: "Click to send or view anonymous messages!",
    panelId: "modal-ngl"
  }
];

export function initCampus(containerOrId, onNearBuilding) {
  activeProximityCallback = onNearBuilding;
  const container = typeof containerOrId === 'string'
    ? document.getElementById(containerOrId)
    : containerOrId;
  if (!container) return;

  // Scene setup
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050212);
  scene.fog = new THREE.FogExp2(0x050212, 0.015);

  // Camera setup
  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  // Position camera for 3rd person perspective
  camera.position.set(0, 18, 25);
  camera.lookAt(0, 0, 0);

  // Renderer setup
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  // Lights
  const ambientLight = new THREE.AmbientLight(0x0f0b2a, 1.5);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xff007f, 0.8);
  dirLight.position.set(10, 30, 20);
  scene.add(dirLight);

  const secondaryLight = new THREE.DirectionalLight(0x00f3ff, 0.6);
  secondaryLight.position.set(-10, 30, -20);
  scene.add(secondaryLight);

  // Neon Grid Ground Plane
  const gridHelper = new THREE.GridHelper(100, 50, 0x9d00ff, 0x140d34);
  gridHelper.position.y = -0.01;
  scene.add(gridHelper);

  // Thin floor mesh to catch shadows
  const floorGeo = new THREE.PlaneGeometry(100, 100);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x050212,
    roughness: 0.8,
    metalness: 0.2
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Create Pathways
  createPathways();

  // Create Landmarks (Buildings)
  createLandmarks();

  // Create Player
  createPlayer();

  // Setup Key Listeners
  setupInputListeners();

  // Resize Handler
  window.addEventListener('resize', onWindowResize);

  // Start Loop
  animate();
}

function createPathways() {
  const pathMat = new THREE.MeshStandardMaterial({
    color: 0x110a30,
    roughness: 0.5
  });

  // Cross pathways
  const pathH = new THREE.Mesh(new THREE.PlaneGeometry(100, 6), pathMat);
  pathH.rotation.x = -Math.PI / 2;
  pathH.position.y = 0.01;
  scene.add(pathH);

  const pathV = new THREE.Mesh(new THREE.PlaneGeometry(6, 100), pathMat);
  pathV.rotation.x = -Math.PI / 2;
  pathV.position.y = 0.01;
  scene.add(pathV);

  // Diagonal pathways linking corners
  const pathD1 = new THREE.Mesh(new THREE.PlaneGeometry(6, 60), pathMat);
  pathD1.rotation.x = -Math.PI / 2;
  pathD1.rotation.z = Math.PI / 4;
  pathD1.position.y = 0.01;
  scene.add(pathD1);

  const pathD2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 60), pathMat);
  pathD2.rotation.x = -Math.PI / 2;
  pathD2.rotation.z = -Math.PI / 4;
  pathD2.position.y = 0.01;
  scene.add(pathD2);
}

function createTextSprite(text, colorHex) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = 300;
  canvas.height = 80;

  // Background box
  context.fillStyle = 'rgba(13, 6, 43, 0.85)';
  context.strokeStyle = colorHex;
  context.lineWidth = 4;
  context.beginPath();
  context.roundRect(10, 10, 280, 60, 12);
  context.fill();
  context.stroke();

  // Text
  context.fillStyle = '#f5f2ff';
  context.font = 'bold 16px Courier New'; // retro styling font
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 150, 40);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(7, 2, 1);
  return sprite;
}

function createLandmarks() {
  buildings = [];

  landmarks.forEach(lm => {
    // Building Geometry
    const geo = new THREE.BoxGeometry(lm.size.w, lm.size.h, lm.size.d);
    
    // Glowing neon wireframe + transparent body
    const mat = new THREE.MeshStandardMaterial({
      color: lm.color,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(lm.position.x, lm.size.h / 2, lm.position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Add Wireframe overlay
    const edges = new THREE.EdgesGeometry(geo);
    const lineMat = new THREE.LineBasicMaterial({ color: lm.color, linewidth: 2 });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    mesh.add(wireframe);

    // Save Bounding Box for Collisions
    mesh.geometry.computeBoundingBox();
    const bbox = new THREE.Box3().setFromObject(mesh);

    // Floating text label
    const hexColorStr = '#' + lm.color.toString(16).padStart(6, '0');
    const label = createTextSprite(lm.name, hexColorStr);
    label.position.set(lm.position.x, lm.size.h + 2.5, lm.position.z);
    scene.add(label);

    buildings.push({
      id: lm.id,
      name: lm.name,
      mesh: mesh,
      bbox: bbox,
      position: lm.position,
      panelId: lm.panelId
    });
  });
}

function createPlayer() {
  // We represent the player as a 3D avatar container
  player = new THREE.Group();
  player.position.set(0, 0, 8); // Start slightly in front of the mailbox
  scene.add(player);

  // Custom retro billboard style avatar: facing the camera (or sprite sheets)
  // To look extremely stylized and vaporwave: we'll create a neon-cyan cylinder/mesh with a backpack
  const bodyGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.8, 16);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x00f3ff,
    emissive: 0x005577,
    roughness: 0.2
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.9;
  body.castShadow = true;
  player.add(body);

  // Head
  const headGeo = new THREE.SphereGeometry(0.4, 16, 16);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xff007f, roughness: 0.2 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 2.0;
  head.castShadow = true;
  player.add(head);

  // Backpack
  const packGeo = new THREE.BoxGeometry(0.7, 1.0, 0.4);
  const packMat = new THREE.MeshStandardMaterial({ color: 0x9d00ff });
  const pack = new THREE.Mesh(packGeo, packMat);
  pack.position.set(0, 1.0, -0.5);
  pack.castShadow = true;
  player.add(pack);

  // Save collision bounding box for player
  player.bbox = new THREE.Box3();
}

function setupInputListeners() {
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) keys[key] = true;
    if (e.key in keys) keys[e.key] = true;
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) keys[key] = false;
    if (e.key in keys) keys[e.key] = false;
  });
}

export function setJoystickValue(x, y) {
  joystickVector.x = x;
  joystickVector.y = y;
}

function onWindowResize() {
  const container = renderer.domElement.parentElement;
  if (!container) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

function checkCollisions(newPos) {
  // Update player bbox
  player.bbox.setFromCenterAndSize(
    new THREE.Vector3(newPos.x, 0.9, newPos.z),
    new THREE.Vector3(1.2, 1.8, 1.2) // slightly wider than player geometry
  );

  // Check against buildings
  for (let i = 0; i < buildings.length; i++) {
    if (player.bbox.intersectsBox(buildings[i].bbox)) {
      return true; // Collision detected!
    }
  }

  // Border boundaries
  if (Math.abs(newPos.x) > 48 || Math.abs(newPos.z) > 48) {
    return true; // Hit boundaries
  }

  return false;
}

function animate() {
  if (!renderer) return;
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const speed = 15; // movement units per second

  // Calculate move direction
  let moveX = 0;
  let moveZ = 0;

  // Keyboard controls
  if (keys.w || keys.ArrowUp) moveZ -= 1;
  if (keys.s || keys.ArrowDown) moveZ += 1;
  if (keys.a || keys.ArrowLeft) moveX -= 1;
  if (keys.d || keys.ArrowRight) moveX += 1;

  // Normalize keyboard vector
  if (moveX !== 0 || moveZ !== 0) {
    const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
    moveX /= length;
    moveZ /= length;
  }

  // Combine with touch controls (joystick values range from -1 to 1)
  if (joystickVector.x !== 0 || joystickVector.y !== 0) {
    moveX = joystickVector.x;
    moveZ = joystickVector.y;
  }

  // Apply speed and delta
  const vx = moveX * speed * delta;
  const vz = moveZ * speed * delta;

  if (vx !== 0 || vz !== 0) {
    // Test X movement
    const testPosX = player.position.clone();
    testPosX.x += vx;
    if (!checkCollisions(testPosX)) {
      player.position.x += vx;
    }

    // Test Z movement
    const testPosZ = player.position.clone();
    testPosZ.z += vz;
    if (!checkCollisions(testPosZ)) {
      player.position.z += vz;
    }

    // Rotate player to face movement direction
    const angle = Math.atan2(-moveX, -moveZ);
    player.rotation.y = angle;
  }

  // Keep camera behind player
  const targetCamPos = new THREE.Vector3(
    player.position.x,
    player.position.y + 12,
    player.position.z + 18
  );
  camera.position.lerp(targetCamPos, 0.08); // smooth follow
  camera.lookAt(player.position.x, player.position.y + 1, player.position.z);

  // Check proximity for interactions
  checkProximity();

  renderer.render(scene, camera);
}

function checkProximity() {
  let nearBuilding = null;
  const threshold = 5.0; // proximity radius

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    // Calculate 2D distance on ground plane
    const dx = player.position.x - b.position.x;
    const dz = player.position.z - b.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < threshold) {
      nearBuilding = b;
      break;
    }
  }

  if (nearBuilding !== currentNearBuilding) {
    currentNearBuilding = nearBuilding;
    if (activeProximityCallback) {
      activeProximityCallback(nearBuilding);
    }
  }
}

// Interactive activation handler (when player presses 'E' or clicks 'Enter' in proximity)
export function handleActionPress() {
  if (currentNearBuilding) {
    return currentNearBuilding;
  }
  return null;
}

export function cleanupCanvas() {
  window.removeEventListener('resize', onWindowResize);
  if (renderer) {
    renderer.dispose();
    renderer = null;
  }
}
