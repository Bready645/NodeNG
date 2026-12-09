import * as THREE from 'three';

const $ = (selector) => document.querySelector(selector);
const mount = $('#game');
const toastEl = $('#toast');
const keys = Object.create(null);

if (!mount) throw new Error('NodeNG could not find its game container.');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb6c8);
scene.fog = new THREE.Fog(0x9bb6c8, 220, 1050);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 1800);
camera.position.set(0, 6, 13);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
} catch (error) {
  mount.innerHTML = '<div class="fatal-error"><h2>WebGL is unavailable</h2><p>Try updating your browser or enabling hardware acceleration.</p></div>';
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe5f3ff, 0x59634c, 2.1));
const sun = new THREE.DirectionalLight(0xffedcf, 1.5);
sun.position.set(-90, 150, 80);
scene.add(sun);

const material = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), material(0x647a55));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
scene.add(ground);

const roadMat = material(0x30383d);
const roadLineMat = material(0xd4d0b9);
function addRoad(x, z, width, depth) {
  const road = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), roadMat);
  road.position.set(x, 0, z);
  scene.add(road);
}
addRoad(0, 0, 15, 600);
addRoad(0, 0, 600, 15);

// Instancing keeps the environment to a small number of draw calls.
const dashGeometry = new THREE.BoxGeometry(0.18, 0.1, 5);
const dashCount = 100;
const dashes = new THREE.InstancedMesh(dashGeometry, roadLineMat, dashCount);
const dashDummy = new THREE.Object3D();
let dashIndex = 0;
for (let p = -295; p <= 295; p += 12) {
  dashDummy.position.set(0, 0.06, p);
  dashDummy.updateMatrix();
  dashes.setMatrixAt(dashIndex++, dashDummy.matrix);
}
for (let p = -295; p <= 295; p += 12) {
  dashDummy.position.set(p, 0.06, 0);
  dashDummy.rotation.y = Math.PI / 2;
  dashDummy.updateMatrix();
  dashes.setMatrixAt(dashIndex++, dashDummy.matrix);
}
dashes.count = dashIndex;
dashes.instanceMatrix.needsUpdate = true;
scene.add(dashes);

let seed = 8271;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const obstacles = [];
const buildingColors = [0x858b88, 0x777f83, 0x9b978c];
const buildingGeometry = new THREE.BoxGeometry(1, 1, 1);
const buildingMeshes = buildingColors.map((color) =>
  new THREE.InstancedMesh(buildingGeometry, material(color), 12)
);
const buildingCounts = [0, 0, 0];
for (let i = 0; i < 34; i++) {
  const angle = i * 2.399;
  const radius = 75 + (i % 7) * 24;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  if (Math.abs(x) < 30 || Math.abs(z) < 30) continue;
  const w = 12 + (i % 3) * 5;
  const h = 8 + (i % 5) * 5;
  const d = 12 + (i % 4) * 4;
  const colorIndex = i % 3;
  const mesh = buildingMeshes[colorIndex];
  const index = buildingCounts[colorIndex]++;
  const dummy = new THREE.Object3D();
  dummy.position.set(x, h / 2, z);
  dummy.scale.set(w, h, d);
  dummy.updateMatrix();
  mesh.setMatrixAt(index, dummy.matrix);
  obstacles.push({ x, z, w, d });
}
buildingMeshes.forEach((mesh, i) => {
  mesh.count = buildingCounts[i];
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
});

const treeCount = 430;
const trunkMesh = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.25, 0.38, 3, 6),
  material(0x594434),
  treeCount
);
const crownMesh = new THREE.InstancedMesh(
  new THREE.ConeGeometry(2.1, 5, 7),
  material(0x385b3d),
  treeCount
);
const treeDummy = new THREE.Object3D();
let treesPlaced = 0;
for (let i = 0; i < treeCount; i++) {
  const x = (rand() - 0.5) * 1000;
  const z = (rand() - 0.5) * 1000;
  if (Math.abs(x) < 24 || Math.abs(z) < 24) continue;
  const scale = 0.65 + rand() * 0.8;
  treeDummy.position.set(x, 1.5 * scale, z);
  treeDummy.scale.setScalar(scale);
  treeDummy.updateMatrix();
  trunkMesh.setMatrixAt(treesPlaced, treeDummy.matrix);
  treeDummy.position.set(x, 5 * scale, z);
  treeDummy.updateMatrix();
  crownMesh.setMatrixAt(treesPlaced, treeDummy.matrix);
  treesPlaced++;
}
trunkMesh.count = treesPlaced;
crownMesh.count = treesPlaced;
trunkMesh.instanceMatrix.needsUpdate = true;
crownMesh.instanceMatrix.needsUpdate = true;
scene.add(trunkMesh, crownMesh);

const hillMesh = new THREE.InstancedMesh(
  new THREE.ConeGeometry(1, 1, 7),
  material(0x718576),
  22
);
for (let i = 0; i < 22; i++) {
  const angle = (i / 22) * Math.PI * 2;
  const radius = 430 + rand() * 70;
  const height = 35 + rand() * 70;
  const dummy = new THREE.Object3D();
  dummy.position.set(Math.cos(angle) * radius, height / 2 - 3, Math.sin(angle) * radius);
  dummy.scale.set(45 + rand() * 35, height, 45 + rand() * 35);
  dummy.updateMatrix();
  hillMesh.setMatrixAt(i, dummy.matrix);
}
hillMesh.instanceMatrix.needsUpdate = true;
scene.add(hillMesh);

const vehicle = new THREE.Group();
scene.add(vehicle);
let bodyMesh;
let bodyMaterial;
let wheels = [];
let wheelRadius = 0.48;
let freeCam = false;
let dragging = false;
let lastPointer = { x: 0, y: 0 };
let freeYaw = 0;
let freePitch = -0.2;
const freePosition = new THREE.Vector3(0, 12, 18);
const car = {
  pos: new THREE.Vector3(0, 0.9, 0),
  yaw: 0,
  speed: 0,
  steer: 0,
  vertical: 0,
  verticalSpeed: 0,
  damage: 0
};

function makeCar(type = 'coupe') {
  vehicle.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
    else object.material?.dispose();
  });
  vehicle.clear();
  wheels = [];
  car.pos.set(0, 0.9, 0);
  car.yaw = 0;
  car.speed = 0;
  car.steer = 0;
  car.vertical = 0;
  car.verticalSpeed = 0;
  car.damage = 0;
  wheelRadius = 0.48;

  const dimensions = type === 'pickup'
    ? [2.05, 1.05, 4.5]
    : type === 'rally'
      ? [1.9, 0.85, 3.8]
      : [1.9, 0.85, 3.7];
  const [width, height, length] = dimensions;

  bodyMaterial = material($('#paint').value, 0.42);
  bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, length, 5, 3, 9), bodyMaterial);
  bodyMesh.position.y = 1.02;
  vehicle.add(bodyMesh);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.82, 0.72, length * 0.42),
    material(0x27343c, 0.3)
  );
  cabin.position.set(0, 1.72, -0.15);
  vehicle.add(cabin);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.84, 0.46, length * 0.34),
    new THREE.MeshStandardMaterial({ color: 0x66818e, metalness: 0.2, roughness: 0.2 })
  );
  glass.position.set(0, 1.77, -0.15);
  vehicle.add(glass);

  for (const x of [-width * 0.53, width * 0.53]) {
    for (const z of [-length * 0.34, length * 0.34]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.55, z);
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 12),
        material(0x171a1c, 0.95)
      );
      tire.rotation.z = Math.PI / 2;
      pivot.add(tire);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.36, 10),
        material(0x92999b, 0.45)
      );
      hub.rotation.z = Math.PI / 2;
      pivot.add(hub);
      vehicle.add(pivot);
      wheels.push({ pivot, z, front: z > 0 });
    }
  }
  vehicle.position.copy(car.pos);
  vehicle.rotation.y = car.yaw;
  $('#wheel-size').value = '1';
  $('#wheel-value').value = '1.00×';
  $('#suspension').value = '1';
  $('#susp-value').value = '1.00×';
  drawMap();
}

let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

function resetCar() {
  car.pos.set(0, 0.9, 0);
  car.yaw = 0;
  car.speed = 0;
  car.steer = 0;
  car.vertical = 0;
  car.verticalSpeed = 0;
  car.damage = 0;
  if (bodyMesh) {
    bodyMesh.scale.set(1, 1, 1);
    bodyMesh.rotation.set(0, 0, 0);
  }
  vehicle.position.copy(car.pos);
  vehicle.rotation.set(0, 0, 0);
  toast('Vehicle reset');
}

function toggleFree() {
  freeCam = !freeCam;
  $('#freecam').textContent = freeCam ? '◎ Return to vehicle' : '◎ Free camera';
  if (freeCam) freePosition.copy(camera.position);
  toast(freeCam ? 'Free camera enabled' : 'Vehicle camera enabled');
}

function toggleMap() {
  $('#map').classList.toggle('hidden');
  drawMap();
}

function drawMap() {
  const canvas = $('#map-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.fillStyle = '#34483d';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#87918a';
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(150, 0);
  context.lineTo(150, 220);
  context.moveTo(0, 110);
  context.lineTo(300, 110);
  context.stroke();
  context.fillStyle = '#c2bca5';
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.399;
    const radius = 75 + (i % 7) * 24;
    context.fillRect(150 + Math.cos(angle) * radius * 0.22 - 3, 110 + Math.sin(angle) * radius * 0.22 - 3, 6, 6);
  }
  context.fillStyle = '#f06a52';
  context.beginPath();
  context.arc(150 + car.pos.x * 0.22, 110 + car.pos.z * 0.22, 5, 0, Math.PI * 2);
  context.fill();
}

makeCar();

$('#spawn').addEventListener('click', () => {
  makeCar($('#vehicle-select').value);
  toast('Vehicle spawned');
});
$('#reset-car').addEventListener('click', resetCar);
$('#freecam').addEventListener('click', toggleFree);
$('#map-toggle').addEventListener('click', toggleMap);
$('#paint').addEventListener('input', (event) => bodyMaterial.color.set(event.target.value));
$('#wheel-size').addEventListener('input', (event) => {
  const size = Number(event.target.value);
  wheelRadius = 0.48 * size;
  $('#wheel-value').value = size.toFixed(2) + '×';
  wheels.forEach(({ pivot }) => pivot.scale.setScalar(size));
});
$('#suspension').addEventListener('input', (event) => {
  const height = Number(event.target.value);
  $('#susp-value').value = height.toFixed(2) + '×';
  wheels.forEach(({ pivot }) => { pivot.position.y = 0.55 * height; });
});
$('#menu-toggle').addEventListener('click', () => $('#panel').classList.toggle('closed'));
$('#close-panel').addEventListener('click', () => $('#panel').classList.add('closed'));

addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  keys[event.code] = true;
  if (event.repeat) return;
  if (event.code === 'KeyV') toggleFree();
  if (event.code === 'KeyM') toggleMap();
  if (event.code === 'KeyR') resetCar();
});
addEventListener('keyup', (event) => { keys[event.code] = false; });
addEventListener('blur', () => {
  for (const key of Object.keys(keys)) keys[key] = false;
});

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (!freeCam) return;
  dragging = true;
  lastPointer = { x: event.clientX, y: event.clientY };
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  freeYaw -= (event.clientX - lastPointer.x) * 0.004;
  freePitch = THREE.MathUtils.clamp(freePitch - (event.clientY - lastPointer.y) * 0.003, -1.35, 1.1);
  lastPointer = { x: event.clientX, y: event.clientY };
});

function deform(amount) {
  if (car.damage > 1.4) return;
  car.damage += amount;
  bodyMesh.scale.x = Math.max(0.78, 1 - car.damage * 0.018);
  bodyMesh.scale.z = Math.max(0.86, 1 - car.damage * 0.009);
  bodyMesh.rotation.x = Math.min(0.12, car.damage * 0.006);
}

function updatePhysics(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const steerInput = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  const handbrake = keys.Space ? 1 : 0;

  const acceleration = throttle * (car.speed < -0.5 ? 13 : 17);
  car.speed += acceleration * dt;
  car.speed *= Math.pow(handbrake ? 0.88 : 0.992, dt * 60);
  if (!throttle && Math.abs(car.speed) < 0.18) car.speed = 0;
  car.speed = THREE.MathUtils.clamp(car.speed, -16, 48);

  car.steer = THREE.MathUtils.damp(car.steer, steerInput, 7, dt);
  const steeringStrength = 0.62 * (0.25 + Math.min(Math.abs(car.speed) / 12, 1));
  car.yaw += car.steer * steeringStrength * Math.sign(car.speed || 1) * dt;

  const forward = new THREE.Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw));
  car.pos.addScaledVector(forward, car.speed * dt);

  car.verticalSpeed -= 19 * dt;
  car.vertical += car.verticalSpeed * dt;
  if (car.vertical < 0) {
    if (car.verticalSpeed < -7) deform(Math.min(0.4, Math.abs(car.verticalSpeed) * 0.012));
    car.vertical = 0;
    car.verticalSpeed = Math.max(0, -car.verticalSpeed * 0.16);
  }
  car.pos.y = 0.9 + car.vertical;

  const halfX = 1.15;
  const halfZ = 1.85;
  const sin = Math.abs(Math.sin(car.yaw));
  const cos = Math.abs(Math.cos(car.yaw));
  const extentX = halfX * cos + halfZ * sin;
  const extentZ = halfX * sin + halfZ * cos;
  for (const obstacle of obstacles) {
    const dx = car.pos.x - obstacle.x;
    const dz = car.pos.z - obstacle.z;
    const overlapX = obstacle.w / 2 + extentX - Math.abs(dx);
    const overlapZ = obstacle.d / 2 + extentZ - Math.abs(dz);
    if (overlapX > 0 && overlapZ > 0) {
      if (overlapX < overlapZ) car.pos.x += Math.sign(dx || 1) * overlapX;
      else car.pos.z += Math.sign(dz || 1) * overlapZ;
      const impact = Math.abs(car.speed);
      car.speed *= -0.22;
      if (impact > 5) deform(Math.min(0.7, impact * 0.018));
      break;
    }
  }

  vehicle.position.copy(car.pos);
  vehicle.rotation.y = car.yaw;
  wheels.forEach(({ pivot, front }) => {
    pivot.rotation.y = front ? -car.steer * 0.38 : 0;
    pivot.rotation.x -= car.speed * dt / Math.max(0.2, wheelRadius * 2);
  });
  $('#speed').textContent = String(Math.round(Math.abs(car.speed) * 3.6)).padStart(3, '0');
  $('#gear').textContent = car.speed < -0.5 ? 'R' : car.speed < 0.5 ? 'N' : 'D';
}

function updateFreeCamera(dt) {
  const direction = new THREE.Vector3(Math.sin(freeYaw), 0, Math.cos(freeYaw));
  const right = new THREE.Vector3(direction.z, 0, -direction.x);
  const boost = keys.ShiftLeft || keys.ShiftRight ? 3 : 1;
  freePosition.addScaledVector(direction, ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) * 35 * dt * boost);
  freePosition.addScaledVector(right, ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * 35 * dt * boost);
  freePosition.y += ((keys.Space ? 1 : 0) - (keys.ControlLeft ? 1 : 0)) * 25 * dt;
  camera.position.copy(freePosition);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(freePitch, freeYaw, 0);
}

function updateCamera(dt) {
  if (freeCam) {
    updateFreeCamera(dt);
    return;
  }
  const offset = new THREE.Vector3(0, 5.2, -10).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.yaw);
  const target = car.pos.clone().add(new THREE.Vector3(0, 1, 0));
  camera.position.lerp(car.pos.clone().add(offset), 1 - Math.pow(0.001, dt));
  camera.lookAt(target);
}

const clock = new THREE.Clock();
let fpsElapsed = 0;
let fpsFrames = 0;
let physicsAccumulator = 0;
const fixedStep = 1 / 60;

function loop() {
  requestAnimationFrame(loop);
  const frameDt = Math.min(clock.getDelta(), 0.05);
  if (!freeCam) {
    physicsAccumulator = Math.min(physicsAccumulator + frameDt, 0.1);
    while (physicsAccumulator >= fixedStep) {
      updatePhysics(fixedStep);
      physicsAccumulator -= fixedStep;
    }
  }
  updateCamera(frameDt);
  renderer.render(scene, camera);
  fpsElapsed += frameDt;
  fpsFrames++;
  if (fpsElapsed >= 0.5) {
    $('#fps').textContent = Math.round(fpsFrames / fpsElapsed) + ' FPS';
    fpsElapsed = 0;
    fpsFrames = 0;
  }
}
loop();
drawMap();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
});
