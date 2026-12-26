import * as THREE from 'three';

/** Creates a classic red-and-cream striped popcorn bucket filled with golden kernels. */
export function buildPopcornBucket(): THREE.Group {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const stripeCount = 10;
    const w = canvas.width / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#a91d24' : '#f3e9d8';
      ctx.fillRect(i * w, 0, w + 1, canvas.height);
    }
  }
  const stripeTex = new THREE.CanvasTexture(canvas);
  stripeTex.colorSpace = THREE.SRGBColorSpace;

  const bucketGeo = new THREE.CylinderGeometry(0.24, 0.17, 0.42, 24, 1, false);
  const bucketMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.65,
    metalness: 0.05,
  });
  const bucket = new THREE.Mesh(bucketGeo, bucketMat);
  bucket.position.y = 0.21;
  group.add(bucket);

  // Subtle rim ring
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.018, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#f3e9d8', roughness: 0.5 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  group.add(rim);

  // Puffy golden popcorn mound
  const kernelMatA = new THREE.MeshStandardMaterial({ color: '#f7c96b', roughness: 0.85 });
  const kernelMatB = new THREE.MeshStandardMaterial({ color: '#ffdf9a', roughness: 0.8 });
  const kernelGeo = new THREE.DodecahedronGeometry(0.068, 1);

  const offsets: Array<[number, number, number, number]> = [
    [0, 0.5, 0, 1.25],
    [0.09, 0.47, 0.06, 1.0],
    [-0.1, 0.47, 0.04, 1.05],
    [0.04, 0.48, -0.1, 0.95],
    [-0.06, 0.46, -0.09, 1.0],
    [0.14, 0.43, -0.03, 0.9],
    [-0.15, 0.43, -0.02, 0.9],
    [0.02, 0.44, 0.14, 0.92],
    [-0.06, 0.44, 0.12, 0.88],
    [0.08, 0.54, -0.02, 0.85],
    [-0.04, 0.56, 0.03, 0.86],
    [0.01, 0.53, 0.09, 0.82],
    [-0.1, 0.51, -0.05, 0.8],
    [0.12, 0.49, 0.07, 0.78],
  ];

  offsets.forEach(([x, y, z, s], idx) => {
    const k = new THREE.Mesh(kernelGeo, idx % 2 === 0 ? kernelMatA : kernelMatB);
    k.position.set(x, y, z);
    k.scale.setScalar(s);
    k.rotation.set(idx * 0.7, idx * 1.1, idx * 0.3);
    group.add(k);
  });

  return group;
}

/** Creates a dark cinema soda cup with lid and amber-tinted straw. */
export function buildSodaCup(): THREE.Group {
  const group = new THREE.Group();

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.105, 0.42, 24),
    new THREE.MeshStandardMaterial({ color: '#1b1818', roughness: 0.4, metalness: 0.2 })
  );
  cup.position.y = 0.21;
  group.add(cup);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.122, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45, metalness: 0.25 })
  );
  stripe.position.y = 0.24;
  group.add(stripe);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: '#2c2727', roughness: 0.35 })
  );
  lid.position.y = 0.43;
  group.add(lid);

  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: '#e59d3a', roughness: 0.3 })
  );
  straw.position.set(0.02, 0.56, 0);
  straw.rotation.z = -0.18;
  group.add(straw);

  return group;
}
