import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const config = {
  totalItems: 10,
  itemCount: 18,
  aspectRatio: 7 / 5,
  orbitRadius: 8.5,
  minItemSize: 1,
  maxItemSize: 1.5,
  depthScaleBack: 0.35,
  depthScaleFront: 1.5,
  CameraDistance: 18,
  dragSensitivity: 0.0035,
  wheelSensitivity: 0.0025,
  rotationEase: 0.12,
  momentumFriction: 0.92,
  parallaxStrength: 1.2,
  parallaxEase: 0.05,
};

const gallery = document.querySelector(".gallery");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = config.CameraDistance;

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
gallery.appendChild(renderer.domElement);

const textureLoader = new THREE.TextureLoader();
const textures = [];

const imageFiles = [
  "img/mountain-img1.jpg",
  "img/nature-img2.jpg",
  "img/nature-img3.jpg",
  "img/nature-img4.jpg",
  "img/nature-img5.jpg",
  "img/nature-img6.jpg",
  "img/nature-img7.jpg",
  "img/nature-img8.jpg",
  "img/nature-img9.jpg",
  "img/nature-img10.jpg",
];

imageFiles.forEach((file) => {
  const texture = textureLoader.load(file);
  texture.colorSpace = THREE.SRGBColorSpace;
  textures.push(texture);
});

/* for (let i = 0; i < config.itemCount; i++) {
  const texture = textureLoader.load(`img/nature-img${i + 1}.jpg`, () => {
    const imageAspect = texture.image.width / texture.image.height;
  
  
  if (imageAspect > config.aspectRatio) {
    texture.repeat.set(config.aspectRatio / imageAspect, 1);
  } else {
    texture.repeat.set(1, imageAspect / config.aspectRatio);
  }

  texture.offset.x = (1 - texture.repeat.x) / 2;
  texture.offset.y = (1 - texture.repeat.y) / 2;
});

texture.colorSpace = THREE.SRGBColorSpace;
textures.push(texture);
}
*/

const orb = new THREE.Group();
scene.add(orb);

const itemGeometry = new THREE.PlaneGeometry(config.aspectRatio, 1);
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

for (let i = 0; i < config.itemCount; i++) {
  const material = new THREE.MeshBasicMaterial({
    map: textures[i % config.totalItems],
  });
  const item = new THREE.Mesh(itemGeometry, material);

  const height = 1 - (i / (config.itemCount - 1)) * 2;
  const ringRadius = Math.sqrt(1 - height * height);
  const angle = goldenAngle * i;

  item.position.x = Math.cos(angle) * ringRadius * config.orbitRadius;
  item.position.y = height * config.orbitRadius;
  item.position.z = Math.sin(angle) * ringRadius * config.orbitRadius;

  item.userData.baseSize = THREE.MathUtils.randFloat(
    config.minItemSize,
    config.maxItemSize,
  );

  orb.add(item); 
}

let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;

const dragMovement = { x: 0, y: 0 };
const momentum = { x: 0, y: 0 };
const wheelMovement = { x: 0, y: 0 };
const cursor = { x: 0, y: 0 };
const parallax = { x: 0, y: 0 };

gallery.addEventListener("pointerdown", (event) => {
  isDragging = true;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  momentum.x = 0;
  momentum.y = 0;
});

window.addEventListener("pointermove", (event) => {
  cursor.x = (event.clientX / window.innerWidth) * 2 - 1;
  cursor.y = (event.clientY / window.innerHeight) * 2 - 1;

  if (!isDragging) return;

  dragMovement.x += event.clientX - lastPointerX;
  dragMovement.y += event.clientY - lastPointerY;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
});

window.addEventListener("pointerup", () => {
  isDragging = false;
});

gallery.addEventListener (
  "wheel",
  (event) => {
    event.preventDefault();
    wheelMovement.x -= event.deltaX;
    wheelMovement.y -= event.deltaY;
  },
  { passive: false }
);

const targetRotation = new THREE.Quaternion();
const frameRotation = new THREE.Quaternion();
const frameAngles = new THREE.Euler();
const itemRotation = new THREE.Quaternion();
const itemPosition = new THREE.Vector3();

function animate() {
  if (isDragging) {
    momentum.x = THREE.MathUtils.lerp(momentum.x, dragMovement.x, 0.5);
    momentum.y = THREE.MathUtils.lerp(momentum.y, dragMovement.y, 0.5);
  } else {
    momentum.x *= config.momentumFriction;
    momentum.y *= config.momentumFriction;
  }

  const moveX = isDragging ? dragMovement.x : momentum.x;
  const moveY = isDragging ? dragMovement.y : momentum.y;

  const rotateX =
  moveY * config.dragSensitivity * wheelMovement.y * config.wheelSensitivity;
  const rotateY =
  moveX * config.dragSensitivity * wheelMovement.x * config.wheelSensitivity;

frameAngles.set(rotateX, rotateY, 0);
frameRotation.setFromEuler(frameAngles);
targetRotation.premultiply(frameRotation);
orb.quaternion.slerp(targetRotation, config.rotationEase);

dragMovement.x = 0;
dragMovement.y = 0;
wheelMovement.x = 0;
wheelMovement.y = 0;


/* parallax.x = THREE.MathUtils.lerp(parallax.x, cursor.x, config.parallaxEase);
parallax.y = THREE.MathUtils.lerp(parallax.y, cursor.y, config.parallaxEase);

camera.position.x = parallax.x * config.parallaxStrength;
camera.position.y = -parallax.y * config.parallaxStrength;
camera.lookAt(0, 0, 0);

itemRotation.copy(orb.quaternion).invert().multiply(camera.quaternion);

orb.children.forEach((item) => {
  item.quaternion.copy(itemRotation);

  itemPosition.copy(item.position).applyQuaternion(orb.quaternion);
  const depth = (itemPosition.z / config.orbitRadius * 1) / 2;

  const depthScale = THREE.MathUtils.lerp(
    config.depthScaleBack,
    config.depthScaleFront,
    depth,
  );
  const size = item.userData.baseSize * depthScale;
  item.scale.set(size, size, 1);
});

renderer.render(scene, camera);
requestAnimationFrame(animation);
}

*/

  parallax.x = THREE.MathUtils.lerp(
    parallax.x,
    cursor.x,
    config.parallaxEase
  );
  parallax.y = THREE.MathUtils.lerp(
    parallax.y,
    cursor.y,
    config.parallaxEase
  );

  camera.position.x = parallax.x * config.parallaxStrength;
  camera.position.y = -parallax.y * config.parallaxStrength;
  camera.lookAt(0, 0, 0);

  itemRotation
    .copy(orb.quaternion)
    .invert()
    .multiply(camera.quaternion);

  orb.children.forEach((item) => {
    item.quaternion.copy(itemRotation);

    itemPosition.copy(item.position).applyQuaternion(orb.quaternion);

    const depth = itemPosition.z / config.orbitRadius;
    const normalizedDepth = (depth + 1) / 2;

    const depthScale = THREE.MathUtils.lerp(
      config.depthScaleBack,
      config.depthScaleFront,
      normalizedDepth
    );

    const size = item.userData.baseSize * depthScale;
    item.scale.set(size, size, 1);
  });

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


 


