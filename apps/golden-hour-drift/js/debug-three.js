// Debug Three.js loading
console.log('debug-three.js start');
console.log('window.THREE:', window.THREE);
console.log('typeof THREE:', typeof THREE);

if (typeof THREE !== 'undefined') {
  console.log('THREE.REVISION:', THREE.REVISION);
  console.log('THREE.Scene:', THREE.Scene);
  const testScene = new THREE.Scene();
  console.log('Test scene created:', testScene);
} else {
  console.error('THREE is undefined!');
}