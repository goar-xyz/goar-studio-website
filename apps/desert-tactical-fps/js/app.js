import { createProceduralTextures } from './textures.js';
import { AudioEngine } from './audio.js';
import { buildWorld } from './world.js';
import { createViewmodel } from './entities.js';
import { setupControls } from './controls.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 50, 220);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1.6, 0);
scene.add(camera);

document.getElementById('loading').style.display = 'none';
const textures = createProceduralTextures();
const audio = new AudioEngine();

const world = buildWorld(scene, textures);
const viewmodel = createViewmodel(scene, camera, textures);
const controls = setupControls(camera, canvas, viewmodel, audio, world);

// Expose hooks for controls
window.__fireShot = fireShot;
window.__reloadWeapon = reloadWeapon;

// HUD
const ammoEl = document.getElementById('ammo');
const healthEl = document.getElementById('health');
const modeEl = document.getElementById('mode');

let ammo = 30;
const maxAmmo = 30;
let reserve = 120;
let health = 100;
let reloading = false;

function updateHUD() {
  ammoEl.textContent = `${ammo} / ${reserve}`;
  healthEl.textContent = `${health} HP`;
  modeEl.textContent = viewmodel.getAds() ? 'ADS' : 'HIP';
  if (health <= 0) healthEl.textContent = 'KIA';
}

// Raycast from camera center
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

function fireShot() {
  if (reloading || ammo <= 0) return;
  ammo--;
  updateHUD();
  audio.playGunfire();
  viewmodel.kick();

  raycaster.setFromCamera(center, camera);
  const hits = raycaster.intersectObjects(world.enemies, true);
  if (hits.length > 0) {
    let soldier = hits[0].object;
    while (soldier && !soldier.isSoldier) soldier = soldier.parent;
    if (soldier && soldier.isSoldier) {
      soldier.takeDamage(40);
    }
  }
}

function reloadWeapon() {
  if (reloading) return;
  if (ammo >= maxAmmo || reserve <= 0) return;
  reloading = true;
  viewmodel.startReload();
  const need = maxAmmo - ammo;
  const take = Math.min(need, reserve);
  setTimeout(() => {
    reserve -= take;
    ammo = maxAmmo - (maxAmmo - ammo) + take; // set to maxAmmo if enough
    ammo = Math.min(maxAmmo, ammo + take);
    reloading = false;
    updateHUD();
  }, 1100);
}

window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r') {
    reloadWeapon();
    audio.playReload();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  controls.update(dt);

  const moveSpeed = controls.moveSpeed || 0;
  viewmodel.update(dt, viewmodel.getAds(), moveSpeed);

  // Sync ADS from viewmodel for HUD (controls.ads may not exist; use viewmodel getter)
  updateHUD();

  renderer.render(scene, camera);
}

animate();
