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
const groundGeometry = new THREE.PlaneGeometry(1200, 1200, 120, 120);
const ground = new THREE.Mesh(groundGeometry, material(0x647a55));
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);
const terrainPositions = groundGeometry.attributes.position;
function deformTerrainAt(worldX, worldZ, depth = 0.08, radius = 2.8) {
  // Heightfield groundwork: dents are stored in the ground mesh's local Z (world Y after rotation).
  for (let i = 0; i < terrainPositions.count; i++) {
    const dx = terrainPositions.getX(i) - worldX;
    const dz = -terrainPositions.getY(i) - worldZ;
    const distance = Math.hypot(dx, dz);
    if (distance >= radius) continue;
    const falloff = 1 - distance / radius;
    const current = terrainPositions.getZ(i);
    terrainPositions.setZ(i, Math.min(current, -depth * falloff * falloff));
  }
  terrainPositions.needsUpdate = true;
  groundGeometry.computeVertexNormals();
}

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

const vehicleVisuals = new THREE.Group();
scene.add(vehicleVisuals);
let bodyMesh;
let bodyMaterial;
let wheels = [];
let freeCam = false;
let dragging = false;
let lastPointer = { x: 0, y: 0 };
let freeYaw = 0;
let freePitch = -0.2;
const freePosition = new THREE.Vector3(0, 12, 18);
const clock = new THREE.Clock();
const FIXED_STEP = 1 / 120;
const GRAVITY = 19.2;
const WHEEL_RADIUS = 0.46;
let wheelRadius = WHEEL_RADIUS;
const HALF_WIDTH = 0.98;
const HALF_LENGTH = 1.82;


const chassis = [];
const wheelNodes = [];
const beams = [];
const components = [];
let chassisGeometry;
let chassisMaterial;
let engineRPM = 900;
let currentGear = 1;
let shiftTimer = 0;
let damageLevel = 0;
let steeringAngle = 0;
let vehicleYaw = 0;
let vehicleSpeed = 0;
let terrainDeformEnabled = false;

function particle(x, y, z, mass = 1) {
  return {
    pos: new THREE.Vector3(x, y, z),
    prev: new THREE.Vector3(x, y, z),
    force: new THREE.Vector3(),
    invMass: 1 / mass
  };
}

function addBeam(a, b, stiffness = 0.92, breakRatio = 1.75, kind = "structure") {
  beams.push({
    a, b,
    rest: chassisOrWheel(a).pos.distanceTo(chassisOrWheel(b).pos),
    stiffness,
    breakRatio,
    kind,
    broken: false
  });
}

function chassisOrWheel(index) {
  return index < 8 ? chassis[index] : wheelNodes[index - 8];
}

function buildChassis() {
  chassis.length = 0;
  wheelNodes.length = 0;
  beams.length = 0;
  const x = HALF_WIDTH;
  const z = HALF_LENGTH;
  const yBottom = 0.98;
  const yTop = 1.55;
  const points = [
    [-x,yBottom,-z],[x,yBottom,-z],[-x,yBottom,z],[x,yBottom,z],
    [-x,yTop,-z],[x,yTop,-z],[-x,yTop,z],[x,yTop,z]
  ];
  points.forEach(p => chassis.push(particle(p[0],p[1],p[2],1.5)));

  // Perimeter rails, vertical pillars, roof rails and diagonal bracing.
  const structural = [
    [0,1],[0,2],[1,3],[2,3],[4,5],[4,6],[5,7],[6,7],
    [0,4],[1,5],[2,6],[3,7],
    [0,3],[1,2],[4,7],[5,6],
    [0,5],[1,4],[2,7],[3,6],
    [0,7],[1,6],[2,5],[3,4]
  ];
  structural.forEach(([a,b]) => addBeam(a,b,0.94,1.72,"chassis"));

  // Four independent wheel masses: rear-left, rear-right, front-left, front-right.
  const wheelPositions = [
    [-1.05,0.48,-1.28],[1.05,0.48,-1.28],
    [-1.05,0.48,1.28],[1.05,0.48,1.28]
  ];
  wheelPositions.forEach(p => wheelNodes.push(particle(p[0],p[1],p[2],1.0)));

  // Suspension links are compliant beams, separate for every wheel.
  const anchors = [0,1,2,3];
  wheelNodes.forEach((node, i) => {
    const anchor = anchors[i];
    const initialLength = chassis[anchor].pos.distanceTo(node.pos);
    const beam = {
      a: anchor,
      b: i + 8,
      rest: initialLength,
      baseRest: initialLength,
      stiffness: 0.24,
      breakRatio: 2.7,
      kind: "suspension",
      broken: false
    };
    beams.push(beam);
  });

}

function disposeVehicleVisuals() {
  components.forEach(component => { if (component.mesh.parent) component.mesh.parent.remove(component.mesh); });
  vehicleVisuals.traverse(object => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach(m => m.dispose());
    else object.material?.dispose();
  });
  vehicleVisuals.clear();
  components.forEach(component => {
    component.mesh.geometry.dispose();
    component.mesh.material.dispose();
  });
  components.length = 0;
}

function createBodyMesh() {
  chassisGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(8 * 3);
  chassisGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  chassisGeometry.setIndex([
    0,2,1, 1,2,3, // floor
    4,5,6, 5,7,6, // roof
    0,1,4, 1,5,4,
    2,6,3, 3,6,7,
    0,4,2, 2,4,6,
    1,3,5, 3,7,5
  ]);
  chassisGeometry.computeVertexNormals();
  bodyMaterial = new THREE.MeshStandardMaterial({
    color: $("#paint").value,
    roughness: 0.42,
    metalness: 0.12,
    side: THREE.DoubleSide
  });
  bodyMesh = new THREE.Mesh(chassisGeometry, bodyMaterial);
  vehicleVisuals.add(bodyMesh);
}

function addBreakablePart(name, geometry, color, position, threshold) {
  const mesh = new THREE.Mesh(geometry, material(color, 0.55));
  mesh.position.copy(position);
  vehicleVisuals.add(mesh);
  components.push({
    name, mesh, threshold, detached: false,
    localPosition: position.clone(),
    velocity: new THREE.Vector3(),
    angularVelocity: new THREE.Vector3()
  });
}

function makeCar(type = "coupe") {
  disposeVehicleVisuals();
  buildChassis();
  createBodyMesh();

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.64, 1.45),
    material(0x27343c, 0.3)
  );
  cabin.position.set(0, 1.66, -0.12);
  vehicleVisuals.add(cabin);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.42, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x66818e, metalness: 0.2, roughness: 0.2 })
  );
  glass.position.set(0, 1.69, -0.12);
  vehicleVisuals.add(glass);

  // Separate hood and bumpers can break away under sufficiently hard impacts.
  addBreakablePart("hood", new THREE.BoxGeometry(1.72, 0.16, 0.82), $("#paint").value, new THREE.Vector3(0,0.075,1.13), 0.9);
  addBreakablePart("front bumper", new THREE.BoxGeometry(1.9, 0.18, 0.18), 0x343a3d, new THREE.Vector3(0,-0.505,1.92), 1.35);
  addBreakablePart("rear bumper", new THREE.BoxGeometry(1.9, 0.18, 0.18), 0x343a3d, new THREE.Vector3(0,-0.505,-1.92), 1.55);

  wheels = [];
  for (let i = 0; i < 4; i++) {
    const wheelGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.34, 16),
      material(0x171a1c, 0.96)
    );
    // Cylinder's native axis is Y; rotate it so the axle lies across the car on X.
    tire.rotation.z = Math.PI / 2;
    spinGroup.add(tire);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.36, 12),
      material(0x92999b, 0.45)
    );
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);
    wheelGroup.add(spinGroup);
    vehicleVisuals.add(wheelGroup);
    wheels.push({ group: wheelGroup, spinGroup, spin: 0, front: i >= 2, side: i % 2 === 0 ? -1 : 1 });
  }

  engineRPM = 900;
  wheelRadius = WHEEL_RADIUS;
  currentGear = 1;
  shiftTimer = 0;
  damageLevel = 0;
  steeringAngle = 0;
  vehicleYaw = 0;
  vehicleSpeed = 0;
  $("#wheel-size").value = "1";
  $("#wheel-value").value = "1.00×";
  $("#suspension").value = "1";
  $("#susp-value").value = "1.00×";
  $("#speed").textContent = "000";
  $("#gear").textContent = "1";
  updateVisuals();
  drawMap();
}

function toast(message) {
  const toastEl = $("#toast");
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}
let toastTimer;

function resetCar() {
  makeCar($("#vehicle-select").value);
  toast("Vehicle reset");
}

function toggleFree() {
  freeCam = !freeCam;
  $("#freecam").textContent = freeCam ? "◎ Return to vehicle" : "◎ Free camera";
  if (freeCam) freePosition.copy(camera.position);
  toast(freeCam ? "Free camera enabled" : "Vehicle camera enabled");
}

function toggleMap() {
  $("#map").classList.toggle("hidden");
  drawMap();
}

function drawMap() {
  const canvas = $("#map-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  context.fillStyle = "#34483d";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#87918a";
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(150, 0); context.lineTo(150, 220);
  context.moveTo(0, 110); context.lineTo(300, 110);
  context.stroke();
  context.fillStyle = "#c2bca5";
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.399;
    const radius = 75 + (i % 7) * 24;
    context.fillRect(150 + Math.cos(angle) * radius * 0.22 - 3, 110 + Math.sin(angle) * radius * 0.22 - 3, 6, 6);
  }
  const center = getCenter();
  context.fillStyle = "#f06a52";
  context.beginPath();
  context.arc(
    THREE.MathUtils.clamp(150 + center.x * 0.22, 4, 296),
    THREE.MathUtils.clamp(110 + center.z * 0.22, 4, 216),
    5, 0, Math.PI * 2
  );
  context.fill();
}

function getForward() {
  const front = new THREE.Vector3();
  const rear = new THREE.Vector3();
  [2,3,6,7].forEach(i => front.add(chassis[i].pos));
  [0,1,4,5].forEach(i => rear.add(chassis[i].pos));
  front.multiplyScalar(0.25);
  rear.multiplyScalar(0.25);
  return front.sub(rear).setY(0).normalize();
}

function getCenter() {
  const center = new THREE.Vector3();
  chassis.forEach(node => center.add(node.pos));
  return center.multiplyScalar(1 / chassis.length);
}

function integrateNode(node, dt) {
  const velocity = node.pos.clone().sub(node.prev).multiplyScalar(0.995);
  const acceleration = node.force.clone().multiplyScalar(node.invMass);
  const next = node.pos.clone().add(velocity).addScaledVector(acceleration, dt * dt);
  node.prev.copy(node.pos);
  node.pos.copy(next);
  node.force.set(0, -GRAVITY / node.invMass, 0);
}

function applySuspensionForces(dt) {
  for (const beam of beams) {
    if (beam.kind !== "suspension" || beam.broken) continue;
    const anchorNode = chassisOrWheel(beam.a);
    const wheelNode = chassisOrWheel(beam.b);
    const delta = wheelNode.pos.clone().sub(anchorNode.pos);
    const length = delta.length();
    if (length < 1e-5) continue;
    if (length > beam.rest * beam.breakRatio || length < beam.rest * 0.22) {
      beam.broken = true;
      damageLevel += 0.2;
      continue;
    }
    const direction = delta.multiplyScalar(1 / length);
    const anchorVelocity = anchorNode.pos.clone().sub(anchorNode.prev).multiplyScalar(1 / dt);
    const wheelVelocity = wheelNode.pos.clone().sub(wheelNode.prev).multiplyScalar(1 / dt);
    const relativeSpeed = wheelVelocity.sub(anchorVelocity).dot(direction);
    const springForce = -185 * (length - beam.rest) - 25 * relativeSpeed;
    const force = direction.multiplyScalar(springForce);
    wheelNode.force.add(force);
    anchorNode.force.sub(force);
  }
}

function solveBeams() {
  for (let iteration = 0; iteration < 8; iteration++) {
    for (const beam of beams) {
      if (beam.broken) continue;
      if (beam.kind === "suspension") continue; // suspension is solved as a spring-damper, not a rigid beam
      const a = chassisOrWheel(beam.a);
      const b = chassisOrWheel(beam.b);
      const delta = b.pos.clone().sub(a.pos);
      const length = delta.length();
      if (length < 1e-6) continue;
      const strain = length / Math.max(beam.rest, 0.001);
      if (strain > beam.breakRatio) {
        beam.broken = true;
        damageLevel += beam.kind === "suspension" ? 0.2 : 0.08;
        if (beam.kind === "chassis") {
          const impactPoint = a.pos.clone().add(b.pos).multiplyScalar(0.5);
          deformTerrainAt(impactPoint.x, impactPoint.z, 0.035, 1.8);
        }
        continue;
      }
      const correction = delta.multiplyScalar((length - beam.rest) / length * beam.stiffness);
      const totalInvMass = a.invMass + b.invMass;
      if (totalInvMass <= 0) continue;
      a.pos.addScaledVector(correction, a.invMass / totalInvMass);
      b.pos.addScaledVector(correction, -b.invMass / totalInvMass);
    }
  }
}

function applyTerrainAndObstacleCollision(node, radius = 0.05) {
  if (node.pos.y < radius) {
    node.pos.y = radius;
    // Ground friction is applied separately to wheel contacts.
  }
  for (const obstacle of obstacles) {
    const dx = node.pos.x - obstacle.x;
    const dz = node.pos.z - obstacle.z;
    const insideX = Math.abs(dx) < obstacle.w * 0.5 + radius;
    const insideZ = Math.abs(dz) < obstacle.d * 0.5 + radius;
    if (!insideX || !insideZ || node.pos.y > obstacle.h + 0.2) continue;
    const pushX = obstacle.w * 0.5 + radius - Math.abs(dx);
    const pushZ = obstacle.d * 0.5 + radius - Math.abs(dz);
    if (pushX < pushZ) node.pos.x += Math.sign(dx || 1) * pushX;
    else node.pos.z += Math.sign(dz || 1) * pushZ;
  }
}

function updateTireForces(dt, throttle, brake, steer) {
  const forward = getForward();
  if (forward.lengthSq() < 0.5) forward.set(Math.sin(vehicleYaw), 0, Math.cos(vehicleYaw));
  const right = new THREE.Vector3(forward.z, 0, -forward.x);
  const speedAlong = wheelNodes.reduce((sum, node) => {
    return sum + node.pos.clone().sub(node.prev).dot(forward) / dt;
  }, 0) / 4;

  // Automatic gearbox with a simple RPM/ratio model.
  const absSpeed = Math.abs(speedAlong);
  const ratios = [0, 3.1, 2.05, 1.42, 1.0, 0.78];
  const maxGears = ratios.length - 1;
  shiftTimer = Math.max(0, shiftTimer - dt);
  engineRPM = THREE.MathUtils.clamp(900 + absSpeed * ratios[currentGear] * 155, 850, 6800);
  if (shiftTimer === 0 && engineRPM > 6100 && currentGear < maxGears) {
    currentGear++;
    shiftTimer = 0.28;
  } else if (shiftTimer === 0 && engineRPM < 1900 && currentGear > 1) {
    currentGear--;
    shiftTimer = 0.32;
  }

  const gearRatio = ratios[currentGear] || 1;
  const torqueFactor = 1 - Math.min(engineRPM / 8200, 0.72);
  const driveAcceleration = throttle * 13.5 * gearRatio * 0.42 * torqueFactor;
  const brakeStrength = brake ? 11 : 0;

  wheelNodes.forEach((node, i) => {
    const velocity = node.pos.clone().sub(node.prev).multiplyScalar(1 / dt);
    const longitudinal = velocity.dot(forward);
    const lateral = velocity.dot(right);
    const isFront = i >= 2;
    const steering = isFront ? steer : 0;
    const tireForward = forward.clone().applyAxisAngle(new THREE.Vector3(0,1,0), -steering * 0.52);
    const tireRight = new THREE.Vector3(tireForward.z, 0, -tireForward.x);
    const tireLong = velocity.dot(tireForward);
    const tireSide = velocity.dot(tireRight);

    // Lateral grip removes sideways slip; longitudinal grip transfers engine/brake force.
    const lateralGrip = 1 - Math.min(0.96, Math.abs(tireSide) * 0.075);
    const corrected = velocity.clone().addScaledVector(tireRight, -tireSide * (0.68 + lateralGrip * 0.22));
    if (node.pos.y <= wheelRadius + 0.025) {
      if (i < 2) corrected.addScaledVector(forward, driveAcceleration * dt);
      else corrected.addScaledVector(forward, driveAcceleration * dt * 0.08);
      if (brake) corrected.addScaledVector(forward, -Math.sign(longitudinal) * Math.min(Math.abs(longitudinal), brakeStrength * dt));
      corrected.addScaledVector(forward, -tireLong * 0.012);
    }
    node.prev.copy(node.pos).addScaledVector(corrected, -dt);
  });
}

function detachDamagedParts(impact, alreadyCounted = false) {
  if (!alreadyCounted) damageLevel += impact;
  for (const component of components) {
    if (component.detached || damageLevel < component.threshold) continue;
    component.detached = true;
    vehicleVisuals.remove(component.mesh);
    scene.add(component.mesh);
    const center = getCenter();
    const offset = component.localPosition.clone().applyAxisAngle(new THREE.Vector3(0,1,0), vehicleYaw);
    component.mesh.position.copy(center).add(offset);
    component.velocity.set((Math.random() - 0.5) * 3, 2 + impact, 2 + Math.random() * 2);
    component.angularVelocity.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    toast(component.name + " detached");
  }
}

function updateDetachedParts(dt) {
  for (const component of components) {
    if (!component.detached) continue;
    component.velocity.y -= GRAVITY * dt;
    component.mesh.position.addScaledVector(component.velocity, dt);
    component.mesh.rotation.x += component.angularVelocity.x * dt;
    component.mesh.rotation.y += component.angularVelocity.y * dt;
    component.mesh.rotation.z += component.angularVelocity.z * dt;
    if (component.mesh.position.y < 0.1) {
      component.mesh.position.y = 0.1;
      component.velocity.multiplyScalar(0.35);
      component.angularVelocity.multiplyScalar(0.45);
    }
  }
}

function physicsStep(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const steerInput = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  const brake = keys.Space ? 1 : 0;
  steeringAngle = THREE.MathUtils.damp(steeringAngle, steerInput, 7.5, dt);

  const damageBeforeBeams = damageLevel;
  updateTireForces(dt, throttle, brake, steeringAngle);
  applySuspensionForces(dt);

  chassis.forEach(node => integrateNode(node, dt));
  wheelNodes.forEach(node => integrateNode(node, dt));

  solveBeams();
  const beamDamage = damageLevel - damageBeforeBeams;
  if (beamDamage > 0) detachDamagedParts(beamDamage, true);

  chassis.forEach(node => applyTerrainAndObstacleCollision(node, 0.12));
  wheelNodes.forEach(node => applyTerrainAndObstacleCollision(node, wheelRadius));

  // Keep the wheel contact patches from sinking through the ground and add tire rolling resistance.
  wheelNodes.forEach((node, i) => {
    if (node.pos.y <= wheelRadius + 0.001) {
      node.pos.y = wheelRadius;
      const velocity = node.pos.clone().sub(node.prev);
      velocity.x *= 0.985;
      velocity.z *= 0.985;
      node.prev.copy(node.pos).sub(velocity);
    }
  });

  const forward = getForward();
  vehicleYaw = Math.atan2(forward.x, forward.z);
  wheelNodes.forEach((node, i) => {
    wheels[i].spin += node.pos.clone().sub(node.prev).dot(forward) / Math.max(0.2, wheelRadius);
  });
  const center = getCenter();
  vehicleSpeed = wheelNodes.reduce((sum, node) => {
    return sum + node.pos.clone().sub(node.prev).dot(forward) / dt;
  }, 0) / 4;

  // Collision severity is estimated from chassis compression and sudden velocity change.
  const chassisBottom = chassis.slice(0,4).reduce((sum, node) => sum + node.pos.y, 0) / 4;
  if (chassisBottom < 0.54) {
    detachDamagedParts(Math.min(0.035, (0.54 - chassisBottom) * 0.05));
    if (chassisBottom < 0.32) deformTerrainAt(center.x, center.z, 0.045, 2.2);
  }
  updateDetachedParts(dt);
}

function updateVisuals() {
  const position = chassisGeometry.attributes.position;
  for (let i = 0; i < 8; i++) {
    const p = chassis[i].pos;
    position.setXYZ(i, p.x, p.y, p.z);
  }
  position.needsUpdate = true;
  chassisGeometry.computeVertexNormals();
  chassisGeometry.computeBoundingSphere();

  const center = getCenter();
  const forward = getForward();
  vehicleYaw = Math.atan2(forward.x, forward.z);
  vehicleVisuals.children.forEach(child => {
    if (child === bodyMesh) return;
    if (child.isMesh && !components.some(part => part.mesh === child)) {
      child.position.set(center.x, center.y + 0.42, center.z - 0.12);
      child.rotation.y = vehicleYaw;
    }
  });
  components.forEach(component => {
    if (component.detached) return;
    const offset = component.localPosition.clone().applyAxisAngle(new THREE.Vector3(0,1,0), vehicleYaw);
    component.mesh.position.copy(center).add(offset);
    component.mesh.rotation.y = vehicleYaw;
  });

  wheels.forEach((wheel, i) => {
    const node = wheelNodes[i];
    wheel.group.position.copy(node.pos);
    // Steering pivot turns around world-up; the nested wheel spins independently around its axle.
    wheel.group.rotation.set(0, vehicleYaw + (wheel.front ? -steeringAngle * 0.52 : 0), 0);
    wheel.spinGroup.rotation.set(wheel.spin, 0, 0);
    // Wheel spin is advanced in the fixed physics step below.
  });

  $("#speed").textContent = String(Math.round(Math.abs(vehicleSpeed) * 3.6)).padStart(3, "0");
  $("#gear").textContent = throttleGearLabel();
  const rpmDisplay = $("#rpm");
  if (rpmDisplay) rpmDisplay.textContent = String(Math.round(engineRPM)).padStart(4, "0");
}

function throttleGearLabel() {
  if (vehicleSpeed < -0.5 || ((keys.KeyS || keys.ArrowDown) && Math.abs(vehicleSpeed) < 1)) return "R";
  return String(currentGear);
}

function updateFreeCamera(dt) {
  const direction = new THREE.Vector3(Math.sin(freeYaw), 0, Math.cos(freeYaw));
  const right = new THREE.Vector3(direction.z, 0, -direction.x);
  const boost = keys.ShiftLeft || keys.ShiftRight ? 3 : 1;
  freePosition.addScaledVector(direction, ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) * 35 * dt * boost);
  freePosition.addScaledVector(right, ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * 35 * dt * boost);
  freePosition.y += ((keys.Space ? 1 : 0) - (keys.ControlLeft ? 1 : 0)) * 25 * dt;
  camera.position.copy(freePosition);
  camera.rotation.order = "YXZ";
  camera.rotation.set(freePitch, freeYaw, 0);
}

function updateCamera(dt) {
  if (freeCam) {
    updateFreeCamera(dt);
    return;
  }
  const center = getCenter();
  const offset = new THREE.Vector3(0, 5.2, -10).applyAxisAngle(new THREE.Vector3(0,1,0), vehicleYaw);
  camera.position.lerp(center.clone().add(offset), 1 - Math.pow(0.001, dt));
  camera.lookAt(center.clone().add(new THREE.Vector3(0, 0.8, 0)));
}

$("#spawn").addEventListener("click", () => {
  makeCar($("#vehicle-select").value);
  toast("Vehicle spawned");
});
$("#reset-car").addEventListener("click", resetCar);
$("#freecam").addEventListener("click", toggleFree);
$("#map-toggle").addEventListener("click", toggleMap);
$("#paint").addEventListener("input", event => {
  bodyMaterial.color.set(event.target.value);
  components.find(part => part.name === "hood")?.mesh.material.color.set(event.target.value);
});
$("#wheel-size").addEventListener("input", event => {
  const scale = Number(event.target.value);
  $("#wheel-value").value = scale.toFixed(2) + "×";
  wheelRadius = WHEEL_RADIUS * scale;
  wheels.forEach(wheel => wheel.group.scale.setScalar(scale));
});
$("#suspension").addEventListener("input", event => {
  const scale = Number(event.target.value);
  $("#susp-value").value = scale.toFixed(2) + "×";
  beams.filter(beam => beam.kind === "suspension").forEach(beam => {
    beam.rest = beam.baseRest * scale;
  });
});
$("#menu-toggle").addEventListener("click", () => $("#panel").classList.toggle("closed"));
$("#close-panel").addEventListener("click", () => $("#panel").classList.add("closed"));

addEventListener("keydown", event => {
  if (["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.code)) event.preventDefault();
  keys[event.code] = true;
  if (event.repeat) return;
  if (event.code === "KeyV") toggleFree();
  if (event.code === "KeyM") toggleMap();
  if (event.code === "KeyR") resetCar();
});
addEventListener("keyup", event => { keys[event.code] = false; });
addEventListener("blur", () => { Object.keys(keys).forEach(key => { keys[key] = false; }); });

renderer.domElement.addEventListener("pointerdown", event => {
  if (!freeCam) return;
  dragging = true;
  lastPointer = { x: event.clientX, y: event.clientY };
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener("pointerup", () => { dragging = false; });
renderer.domElement.addEventListener("pointercancel", () => { dragging = false; });
renderer.domElement.addEventListener("pointermove", event => {
  if (!dragging) return;
  freeYaw -= (event.clientX - lastPointer.x) * 0.004;
  freePitch = THREE.MathUtils.clamp(freePitch - (event.clientY - lastPointer.y) * 0.003, -1.35, 1.1);
  lastPointer = { x: event.clientX, y: event.clientY };
});

makeCar();
let fpsElapsed = 0;
let fpsFrames = 0;
let accumulator = 0;

function loop() {
  requestAnimationFrame(loop);
  const frameDt = Math.min(clock.getDelta(), 0.05);
  if (!freeCam) {
    accumulator = Math.min(accumulator + frameDt, 0.12);
    while (accumulator >= FIXED_STEP) {
      physicsStep(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
    updateVisuals();
  }
  updateCamera(frameDt);
  renderer.render(scene, camera);
  fpsElapsed += frameDt;
  fpsFrames++;
  if (fpsElapsed >= 0.5) {
    $("#fps").textContent = Math.round(fpsFrames / fpsElapsed) + " FPS";
    fpsElapsed = 0;
    fpsFrames = 0;
  }
}
loop();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
});
