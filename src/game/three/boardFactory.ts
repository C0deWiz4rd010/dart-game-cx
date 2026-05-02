import * as THREE from 'three';
import type { DartConfig, FlightShape } from '../state/types';

const segmentValues = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

const createWedgeShape = (inner: number, outer: number, start: number, end: number): THREE.Shape => {
  const shape = new THREE.Shape();
  shape.moveTo(Math.cos(start) * inner, Math.sin(start) * inner);
  shape.lineTo(Math.cos(start) * outer, Math.sin(start) * outer);
  shape.absarc(0, 0, outer, start, end, false);
  shape.lineTo(Math.cos(end) * inner, Math.sin(end) * inner);
  shape.absarc(0, 0, inner, end, start, true);
  return shape;
};

const createFlightShape = (shape: FlightShape): THREE.Shape => {
  const flight = new THREE.Shape();

  if (shape === 'slim') {
    flight.moveTo(0, 0);
    flight.lineTo(0.3, 0.14);
    flight.lineTo(0.1, 0.5);
    flight.lineTo(-0.1, 0.5);
    flight.lineTo(-0.3, 0.14);
  } else if (shape === 'delta') {
    flight.moveTo(0, 0);
    flight.lineTo(0.42, 0.16);
    flight.lineTo(0.16, 0.52);
    flight.lineTo(-0.16, 0.52);
    flight.lineTo(-0.42, 0.16);
  } else {
    flight.moveTo(0, 0);
    flight.lineTo(0.38, 0.1);
    flight.lineTo(0.28, 0.5);
    flight.lineTo(0, 0.62);
    flight.lineTo(-0.28, 0.5);
    flight.lineTo(-0.38, 0.1);
  }

  flight.closePath();
  return flight;
};

export const createBoardGroup = (): THREE.Group => {
  const board = new THREE.Group();

  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(2.08, 2.08, 0.22, 64),
    new THREE.MeshStandardMaterial({ color: '#32231f', roughness: 0.94, metalness: 0.05 })
  );
  back.rotation.x = Math.PI / 2;
  back.position.z = -0.12;
  board.add(back);

  const radii = [
    { inner: 0, outer: 0.18, colors: ['#152f22', '#a2362a'] },
    { inner: 0.18, outer: 0.36, colors: ['#d6c5a2', '#1c1d23'] },
    { inner: 0.36, outer: 1.05, colors: ['#d9d1bb', '#18191f'] },
    { inner: 1.05, outer: 1.18, colors: ['#1b6540', '#d34d3c'] },
    { inner: 1.18, outer: 1.76, colors: ['#ece4d1', '#111217'] },
    { inner: 1.76, outer: 1.92, colors: ['#1b6540', '#d34d3c'] }
  ];

  for (const ring of radii) {
    for (let i = 0; i < 20; i += 1) {
      const start = Math.PI / 2 - ((i + 1) * Math.PI * 2) / 20;
      const end = Math.PI / 2 - (i * Math.PI * 2) / 20;
      const geometry = new THREE.ExtrudeGeometry(createWedgeShape(ring.inner, ring.outer, start, end), {
        depth: 0.08,
        bevelEnabled: false,
        curveSegments: 20
      });
      const material = new THREE.MeshStandardMaterial({
        color: ring.colors[i % 2],
        roughness: 0.86,
        metalness: 0.08
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.z = -0.04;
      board.add(mesh);
    }
  }

  const wireMaterial = new THREE.MeshStandardMaterial({ color: '#c9b17d', metalness: 0.75, roughness: 0.25 });
  const ringRadii = [0.18, 0.36, 1.05, 1.18, 1.76, 1.92];

  for (const radius of ringRadii) {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 10, 90), wireMaterial);
    torus.position.z = 0.05;
    board.add(torus);
  }

  for (let i = 0; i < 20; i += 1) {
    const angle = Math.PI / 2 - (i * Math.PI * 2) / 20;
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 1.6, 0.03),
      wireMaterial
    );
    line.position.set(Math.cos(angle) * 0.76, Math.sin(angle) * 0.76, 0.05);
    line.rotation.z = -angle;
    board.add(line);
  }

  const fontCanvas = document.createElement('canvas');
  fontCanvas.width = 1024;
  fontCanvas.height = 1024;
  const ctx = fontCanvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 1024, 1024);
    ctx.fillStyle = '#f8f4e9';
    ctx.font = '700 62px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    segmentValues.forEach((value, index) => {
      const angle = (-Math.PI / 2) + ((index + 0.5) * Math.PI * 2) / 20;
      const x = 512 + Math.cos(angle) * 420;
      const y = 512 + Math.sin(angle) * 420;
      ctx.fillText(String(value), x, y);
    });
  }

  const texture = new THREE.CanvasTexture(fontCanvas);
  const numbers = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 64),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  );
  numbers.position.z = 0.07;
  board.add(numbers);

  board.rotation.x = -0.06;
  return board;
};

export const createDartGroup = (config: DartConfig): THREE.Group => {
  const dart = new THREE.Group();

  const metal = new THREE.MeshStandardMaterial({
    color: config.tipColor,
    metalness: 0.92,
    roughness: config.tipShape === 'needle' ? 0.18 : 0.28
  });

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, config.tipLength, 18), metal);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = config.tipLength * 0.5;
  dart.add(tip);

  const barrelRadius =
    config.barrelShape === 'torpedo'
      ? config.barrelThickness * 0.62
      : config.barrelShape === 'tapered'
        ? config.barrelThickness * 0.52
        : config.barrelThickness * 0.5;
  const barrelGeom =
    config.barrelShape === 'straight'
      ? new THREE.CylinderGeometry(barrelRadius, barrelRadius, config.barrelLength, 24)
      : config.barrelShape === 'torpedo'
        ? new THREE.CylinderGeometry(barrelRadius * 0.82, barrelRadius * 1.15, config.barrelLength, 24)
        : new THREE.CylinderGeometry(barrelRadius * 1.1, barrelRadius * 0.78, config.barrelLength, 24);

  const barrel = new THREE.Mesh(
    barrelGeom,
    new THREE.MeshStandardMaterial({
      color: config.barrelColor,
      metalness: config.barrelColor.includes('#') ? 0.75 : 0.55,
      roughness: 0.32
    })
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.x = config.tipLength + config.barrelLength * 0.5 - 0.03;
  dart.add(barrel);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.04, config.shaftLength, 16),
    new THREE.MeshPhysicalMaterial({
      color: config.shaftColor,
      metalness: 0.18,
      roughness: 0.3,
      transparent: config.shaftTransparency > 0,
      opacity: 1 - config.shaftTransparency * 0.55,
      transmission: config.shaftTransparency > 0 ? 0.25 : 0
    })
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = config.tipLength + config.barrelLength + config.shaftLength * 0.5 - 0.08;
  dart.add(shaft);

  const flightGeometry = new THREE.ExtrudeGeometry(createFlightShape(config.flightShape), {
    depth: 0.02,
    bevelEnabled: false
  });
  const flightMaterial = new THREE.MeshStandardMaterial({
    color: config.flightColor,
    metalness: config.flightPattern === 'pulse' ? 0.6 : 0.22,
    roughness: config.flightPattern === 'pulse' ? 0.18 : 0.48,
    emissive: config.flightPattern === 'pulse' ? new THREE.Color(config.flightColor).multiplyScalar(0.18) : undefined
  });

  for (let i = 0; i < 4; i += 1) {
    const flight = new THREE.Mesh(flightGeometry, flightMaterial);
    flight.position.x = config.tipLength + config.barrelLength + config.shaftLength - 0.1;
    flight.position.y = i < 2 ? 0.18 : 0;
    flight.position.z = i % 2 === 0 ? 0.02 : -0.02;
    flight.rotation.x = i < 2 ? Math.PI / 2 : 0;
    flight.rotation.z = Math.PI / 2;
    dart.add(flight);
  }

  dart.scale.setScalar(0.9);
  return dart;
};
