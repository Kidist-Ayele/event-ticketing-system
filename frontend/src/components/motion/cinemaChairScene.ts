import * as THREE from 'three';

function roundedBox(w: number, h: number, d: number, radius = 0.09, segs = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = w / 2 - radius;
  const hh = h / 2 - radius;
  shape.moveTo(-hw, -hh - radius);
  shape.lineTo(hw, -hh - radius);
  shape.quadraticCurveTo(hw + radius, -hh - radius, hw + radius, -hh);
  shape.lineTo(hw + radius, hh);
  shape.quadraticCurveTo(hw + radius, hh + radius, hw, hh + radius);
  shape.lineTo(-hw, hh + radius);
  shape.quadraticCurveTo(-hw - radius, hh + radius, -hw - radius, hh);
  shape.lineTo(-hw - radius, -hh);
  shape.quadraticCurveTo(-hw - radius, -hh - radius, -hw, -hh - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: segs,
    steps: 1,
    bevelSize: radius * 0.55,
    bevelThickness: radius * 0.55,
  });
  geo.center();
  return geo;
}

/** Builds the golden embossed film-reel medallion placed on the headrest. */
function buildReelEmblem(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#783c00',
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.72,
  });
  const holeMat = new THREE.MeshStandardMaterial({ color: '#450c10', roughness: 0.9 });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 28), goldMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.038, 16), holeMat);
  center.rotation.x = Math.PI / 2;
  group.add(center);

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.038, 14), holeMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(Math.cos(angle) * 0.095, Math.sin(angle) * 0.095, 0);
    group.add(hole);
  }
  return group;
}

/** Builds the procedural 3D plush red velvet cinema armchair with cupholders. */
export function buildVelvetArmchair(): THREE.Group {
  const chair = new THREE.Group();

  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#9e1920',
    roughness: 0.88,
    metalness: 0.06,
    emissive: '#220204',
    emissiveIntensity: 0.35,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#171515', roughness: 0.42, metalness: 0.38 });
  const holderMat = new THREE.MeshStandardMaterial({ color: '#1f1c1c', roughness: 0.35, metalness: 0.48 });

  // Pedestal base & feet
  const baseFrame = new THREE.Mesh(roundedBox(1.42, 0.38, 1.32, 0.07), baseMat);
  baseFrame.position.set(0, 0.34, 0);
  chair.add(baseFrame);

  [-0.58, 0.58].forEach((x) => {
    const foot = new THREE.Mesh(roundedBox(0.2, 0.14, 1.15, 0.04), baseMat);
    foot.position.set(x, 0.08, 0);
    chair.add(foot);
  });

  // Plush seat cushion
  const seat = new THREE.Mesh(roundedBox(1.46, 0.34, 1.34, 0.14), velvetMat);
  seat.position.set(0, 0.72, 0.06);
  chair.add(seat);

  // Segmented plush backrest (3 cushions matching the cinema recliner silhouette)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.9, -0.52);
  backGroup.rotation.x = -0.17;

  const backShell = new THREE.Mesh(roundedBox(1.42, 1.88, 0.36, 0.14), velvetMat);
  backShell.position.set(0, 0.92, -0.06);
  backGroup.add(backShell);

  const lower = new THREE.Mesh(roundedBox(1.18, 0.54, 0.24, 0.11), velvetMat);
  lower.position.set(0, 0.32, 0.12);
  backGroup.add(lower);

  const mid = new THREE.Mesh(roundedBox(1.18, 0.54, 0.24, 0.11), velvetMat);
  mid.position.set(0, 0.89, 0.12);
  backGroup.add(mid);

  const headrest = new THREE.Mesh(roundedBox(1.24, 0.62, 0.28, 0.15), velvetMat);
  headrest.position.set(0, 1.5, 0.14);
  backGroup.add(headrest);

  const emblem = buildReelEmblem();
  // Headrest front face sits at z = 0.14 + 0.14 + bevel(0.0825) = 0.3625.
  emblem.position.set(0, 1.5, 0.39);
  backGroup.add(emblem);
  chair.add(backGroup);

  // Armrests + cupholders
  [-0.9, 0.9].forEach((x) => {
    const armBody = new THREE.Mesh(roundedBox(0.36, 0.92, 1.36, 0.11), velvetMat);
    armBody.position.set(x, 0.78, 0.04);
    chair.add(armBody);

    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.24, 24), holderMat);
    holder.position.set(x, 1.15, 0.56);
    chair.add(holder);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 10, 24), baseMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(x, 1.27, 0.56);
    chair.add(lip);
  });

  return chair;
}

/** Builds warm floating golden projector dust particles. */
export function buildDustMotes(count = 48): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 1] = Math.random() * 4.5 - 0.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: '#ffc66e',
    size: 0.055,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}
