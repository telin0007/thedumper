// Animação 3D decorativa da página inicial do The Dumper.
// Carrega o three.js vendorizado em ./vendor (sem CDN) e desenha uma cena
// leve: núcleo icosaédrico, anéis, pequenos "arquivos" orbitando e partículas.
// Se o WebGL não estiver disponível (ou o JS falhar), o CSS do palco mostra
// um orbe estático como fallback — o conteúdo textual nunca depende disso.
import * as THREE from './vendor/three.module.min.js';

const stage = document.getElementById('hero3d');
const canvas = document.getElementById('hero-canvas');

if (stage && canvas) {
  try {
    initHero(stage, canvas);
  } catch (err) {
    // Mantém o fallback CSS visível e registra apenas em modo debug.
    stage.classList.add('no-webgl');
    if (globalThis.location && globalThis.location.search.includes('debug3d')) {
      console.error('[hero3d]', err);
    }
  }
}

function initHero(stageEl, canvasEl) {
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.15, 8.4);
  camera.lookAt(0, 0, 0);

  // Luzes: tom quente (âmbar) na frente, luz fria azulada no fundo, ambiente suave.
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));

  const keyLight = new THREE.DirectionalLight(0xffd28a, 3.0);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x7fa6ff, 26, 20);
  rimLight.position.set(-4.8, -2.2, 4.5);
  scene.add(rimLight);

  const warmLight = new THREE.PointLight(0xf2b84b, 18, 16);
  warmLight.position.set(2.8, -3.2, -2.5);
  scene.add(warmLight);

  const root = new THREE.Group();
  scene.add(root);

  // ---------- Núcleo: icosaedro facetado com arestas âmbar ----------
  const core = new THREE.Group();
  const coreGeo = new THREE.IcosahedronGeometry(1.42, 1);
  const coreMesh = new THREE.Mesh(
    coreGeo,
    new THREE.MeshStandardMaterial({
      color: 0x20242f,
      metalness: 0.55,
      roughness: 0.32,
      flatShading: true,
      emissive: 0x5a3a0b,
      emissiveIntensity: 0.55,
    }),
  );
  const coreEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coreGeo, 1),
    new THREE.LineBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.62 }),
  );
  core.add(coreMesh, coreEdges);
  root.add(core);

  // Casca externa discreta (arame) que gira em sentido contrário.
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.02, 0), 1),
    new THREE.LineBasicMaterial({ color: 0xffd679, transparent: true, opacity: 0.26 }),
  );
  shell.rotation.set(0.5, 0.2, 0.35);
  root.add(shell);

  // ---------- Anéis ----------
  const ringMatAmber = new THREE.MeshBasicMaterial({ color: 0xf2b84b, transparent: true, opacity: 0.55 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.012, 8, 180), ringMatAmber);
  ring1.rotation.set(Math.PI * 0.44, 0.15, 0.2);
  root.add(ring1);

  const ringMatBlue = new THREE.MeshBasicMaterial({ color: 0x8fb3ff, transparent: true, opacity: 0.30 });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.009, 8, 180), ringMatBlue);
  ring2.rotation.set(Math.PI * 0.58, -0.35, -0.4);
  root.add(ring2);

  // ---------- Pequenos "arquivos" orbitando (cubos com arestas âmbar) ----------
  const orbiters = new THREE.Group();
  root.add(orbiters);

  const cubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const cubeMat = new THREE.MeshStandardMaterial({
    color: 0x2b3140,
    metalness: 0.5,
    roughness: 0.34,
    emissive: 0x3a2607,
    emissiveIntensity: 0.6,
  });
  const cubeEdgeMat = new THREE.LineBasicMaterial({ color: 0xffd679, transparent: true, opacity: 0.9 });
  const cubeEdgesGeo = new THREE.EdgesGeometry(cubeGeo);

  const cubeData = [
    { radius: 2.55, speed: 0.50, phase: 0.25, tiltX: 0.42, tiltZ: 0.16, scale: 1.00 },
    { radius: 2.92, speed: -0.38, phase: 2.40, tiltX: -0.55, tiltZ: -0.22, scale: 0.80 },
    { radius: 3.22, speed: 0.30, phase: 4.30, tiltX: 0.78, tiltZ: 0.34, scale: 0.66 },
  ];

  const cubes = cubeData.map((data) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(data.tiltX, 0, data.tiltZ);

    const holder = new THREE.Group();
    holder.position.x = data.radius;
    holder.scale.setScalar(data.scale);
    holder.add(new THREE.Mesh(cubeGeo, cubeMat), new THREE.LineSegments(cubeEdgesGeo, cubeEdgeMat));

    pivot.add(holder);
    orbiters.add(pivot);
    return { pivot, holder, ...data };
  });

  // ---------- Poeira de partículas ao redor ----------
  const PARTICLE_COUNT = 150;
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const radius = 3.4 + Math.random() * 3.3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.75;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) * 0.7;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({
      color: 0xf2b84b,
      size: 0.036,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  root.add(particles);

  // ---------- Interação suave com o ponteiro ----------
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  window.addEventListener(
    'pointermove',
    (event) => {
      const rect = stageEl.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        return;
      }
      pointer.targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    },
    { passive: true },
  );
  window.addEventListener('pointerleave', () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  // ---------- Estado da animação ----------
  const clock = new THREE.Clock();
  let started = false;
  let visible = true;
  let rafId = 0;

  function resize() {
    const width = Math.max(1, stageEl.clientWidth);
    const height = Math.max(1, stageEl.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (started && reduceMotionQuery.matches) {
      drawFrame(0.016, 0.9);
    }
  }

  function drawFrame(dt, time) {
    const smoothing = Math.min(1, dt * 3.5);
    pointer.x += (pointer.targetX - pointer.x) * smoothing;
    pointer.y += (pointer.targetY - pointer.y) * smoothing;

    core.rotation.y = time * 0.28 + pointer.x * 0.35;
    core.rotation.x = Math.sin(time * 0.35) * 0.12 + pointer.y * 0.22;

    shell.rotation.y = -time * 0.14 + pointer.x * 0.12;
    shell.rotation.z = 0.35 + time * 0.06;

    ring1.rotation.z = 0.2 + time * 0.12;
    ring2.rotation.z = -0.4 - time * 0.09;

    orbiters.rotation.y = time * 0.07;
    particles.rotation.y = time * 0.035;
    particles.rotation.x = Math.sin(time * 0.1) * 0.08;

    for (const cube of cubes) {
      cube.pivot.rotation.y = time * cube.speed + cube.phase;
      cube.holder.rotation.x = time * 0.8 + cube.phase;
      cube.holder.rotation.y = time * 0.55 + cube.phase;
    }

    camera.position.x = pointer.x * 0.38;
    camera.position.y = 0.15 - pointer.y * 0.28;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function loop() {
    rafId = 0;
    if (!visible || document.hidden || reduceMotionQuery.matches) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    drawFrame(dt, clock.elapsedTime);
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function ensureLoop() {
    if (rafId || !started || reduceMotionQuery.matches || !visible || document.hidden) return;
    clock.getDelta(); // descarta o tempo em que a aba ficou parada
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (started) {
      ensureLoop();
      return;
    }
    started = true;
    resize();
    stageEl.classList.add('webgl-ready');
    if (reduceMotionQuery.matches) {
      drawFrame(0.016, 0.9);
    } else {
      ensureLoop();
    }
  }

  resize();
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(stageEl);
  } else {
    window.addEventListener('resize', resize);
  }

  // Só inicializa quando o palco aparece na tela e pausa quando sai dela.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible) {
            start();
          } else {
            stopLoop();
          }
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(stageEl);
  } else {
    start();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else {
      ensureLoop();
    }
  });

  const onMotionPreferenceChange = () => {
    if (reduceMotionQuery.matches) {
      stopLoop();
      if (started) drawFrame(0.016, 0.9);
    } else {
      ensureLoop();
    }
  };
  if (typeof reduceMotionQuery.addEventListener === 'function') {
    reduceMotionQuery.addEventListener('change', onMotionPreferenceChange);
  } else if (typeof reduceMotionQuery.addListener === 'function') {
    reduceMotionQuery.addListener(onMotionPreferenceChange);
  }

  // Se o contexto WebGL cair, volta ao fallback CSS.
  canvasEl.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      stopLoop();
      started = false;
      stageEl.classList.remove('webgl-ready');
    },
    false,
  );
}
