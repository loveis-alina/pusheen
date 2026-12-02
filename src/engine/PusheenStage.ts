import * as THREE from 'three';

export type StageMood = 'greeting' | 'minigame' | 'burst' | 'box' | 'album';

const PUSHEEN_VERT = `
  uniform float uTime;
  uniform float uSquash;
  uniform float uTilt;
  uniform float uExcited;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Anchor squash-and-stretch at Pusheen's paws (bottom edge y = -1.15)
    float bottomY = -1.15;
    float normY = clamp((pos.y - bottomY) / 2.3, 0.0, 1.0);

    // Gentle organic breathing on belly + ear perk
    float breath = sin(uTime * 2.6 + uExcited * 3.0) * 0.022 * (1.0 + uExcited * 0.7);
    float bellyMask = sin(normY * 3.14159);
    pos.x *= 1.0 + breath * bellyMask;

    // Ear/head joyful bobble
    float sway = sin(uTime * (2.1 + uExcited * 2.5)) * (0.026 + uExcited * 0.032) * normY * normY;
    pos.x += sway + uTilt * normY * 0.14;

    // Volume-preserving squash & stretch
    float sy = uSquash;
    float sx = 1.0 / max(sqrt(sy), 0.75);
    pos.y = bottomY + (pos.y - bottomY) * sy;
    pos.x *= sx;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PUSHEEN_FRAG = `
  uniform sampler2D uTexSit;
  uniform float uHappyBlend;
  uniform float uBlushBoost;
  varying vec2 vUv;

  void main() {
    vec4 col = texture2D(uTexSit, vUv);
    if (col.a < 0.02) discard;

    // Warm rosy cheek & happy glow on pet/jump without outline ghosting
    float cheekL = smoothstep(0.11, 0.02, distance(vUv, vec2(0.41, 0.56)));
    float cheekR = smoothstep(0.11, 0.02, distance(vUv, vec2(0.65, 0.56)));
    float cheekMask = clamp(cheekL + cheekR, 0.0, 1.0);

    col.rgb += vec3(0.06, 0.015, 0.035) * uBlushBoost * col.a;
    col.rgb = mix(col.rgb, vec3(1.0, 0.56, 0.68), cheekMask * (0.28 * uHappyBlend + 0.18 * uBlushBoost));

    gl_FragColor = col;
  }
`;

const HEART_PARTICLE_VERT = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aRot;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vRot;
  varying vec3 vColor;

  void main() {
    vAlpha = aAlpha;
    vRot = aRot;
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (340.0 / max(-mvPosition.z, 1.0));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const HEART_PARTICLE_FRAG = `
  varying float vAlpha;
  varying float vRot;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    p.y = -p.y;
    float c = cos(vRot);
    float s = sin(vRot);
    p = mat2(c, -s, s, c) * p;
    p.y -= 0.12;

    // Crisp Heart SDF
    p.x = abs(p.x);
    float a = atan(p.x, p.y) / 3.141593;
    float r = length(p);
    float h = abs(a);
    float d = (13.0 * h - 22.0 * h * h + 10.0 * h * h * h) / (6.0 - 5.0 * h);
    float dist = r - d * 0.44;

    float mask = smoothstep(0.05, -0.05, dist);
    if (mask <= 0.01) discard;

    float highlight = smoothstep(0.28, 0.0, length(p - vec2(0.16, 0.22))) * 0.35;
    vec3 finalCol = clamp(vColor + highlight, 0.0, 1.0);
    gl_FragColor = vec4(finalCol, mask * vAlpha);
  }
`;

interface ParticleState {
  active: boolean;
  ambient: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  life: number;
  maxLife: number;
  wobbleSeed: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 280;
const PALETTE_HEARTS = [
  '#FF7B9C',
  '#FF5C8A',
  '#FFA3B8',
  '#F4A7B9',
  '#FFD1DC',
  '#F5B971',
];

export class PusheenStage {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  private pusheenGroup: THREE.Group;
  private pusheenMat: THREE.ShaderMaterial;
  private pusheenMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;
  private heart3DGroup: THREE.Group;
  private heart3DMesh: THREE.Mesh;

  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.ShaderMaterial;
  private particles: ParticleState[] = [];
  private posAttr: THREE.BufferAttribute;
  private sizeAttr: THREE.BufferAttribute;
  private alphaAttr: THREE.BufferAttribute;
  private rotAttr: THREE.BufferAttribute;
  private colorAttr: THREE.BufferAttribute;

  private baseCameraZ = 8.7;
  private currentAspect = 1.0;

  private mood: StageMood = 'greeting';
  private showCharacter = true;
  private targetScale = 1.0;
  private currentScale = 1.0;
  private squash = 1.0;
  private squashVel = 0;
  private jumpY = 0;
  private jumpVel = 0;
  private happyBlend = 0;
  private happyTimer = 0;
  private blushBoost = 0;
  private pointerX = 0;
  private tiltCurrent = 0;
  private show3DHeart = false;
  private heart3DScale = 0;

  constructor(container: HTMLElement) {
    this.container = container;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.currentAspect = width / height;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, this.currentAspect, 0.1, 100);
    this.updateCameraDistance(this.currentAspect);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    // Soft studio lighting for sculpted 3D heart
    const ambient = new THREE.AmbientLight(0xfff5f7, 1.5);
    this.scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight.position.set(2.5, 4, 5);
    this.scene.add(dirLight);
    const rimLight = new THREE.DirectionalLight(0xffb6c8, 0.9);
    rimLight.position.set(-3, 2, -2);
    this.scene.add(rimLight);

    // 1. Interactive 2.5D Pusheen Rig
    this.pusheenGroup = new THREE.Group();
    this.pusheenGroup.position.set(0, -0.22, 0);
    this.scene.add(this.pusheenGroup);

    const loader = new THREE.TextureLoader();
    const texSit = loader.load('./sprites/pusheen_sit.png');
    texSit.colorSpace = THREE.SRGBColorSpace;
    texSit.minFilter = THREE.LinearMipmapLinearFilter;
    texSit.magFilter = THREE.LinearFilter;
    texSit.generateMipmaps = true;

    this.pusheenMat = new THREE.ShaderMaterial({
      vertexShader: PUSHEEN_VERT,
      fragmentShader: PUSHEEN_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSquash: { value: 1.0 },
        uTilt: { value: 0.0 },
        uExcited: { value: 0.0 },
        uTexSit: { value: texSit },
        uHappyBlend: { value: 0.0 },
        uBlushBoost: { value: 0.0 },
      },
    });

    const pGeo = new THREE.PlaneGeometry(2.3, 2.3, 20, 20);
    this.pusheenMesh = new THREE.Mesh(pGeo, this.pusheenMat);
    this.pusheenMesh.position.set(0, 0.15, 0.1);
    this.pusheenGroup.add(this.pusheenMesh);

    // Soft pastel contact shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 64;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(128, 32, 10, 128, 32, 120);
    grad.addColorStop(0, 'rgba(130, 88, 92, 0.22)');
    grad.addColorStop(0.6, 'rgba(130, 88, 92, 0.08)');
    grad.addColorStop(1, 'rgba(130, 88, 92, 0.0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 64);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);

    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 0.5),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    this.shadowMesh.position.set(0, -1.0, 0);
    this.pusheenGroup.add(this.shadowMesh);

    // 2. Sculpted 3D Beveled Heart hovering playfully beside Pusheen's right ear
    this.heart3DGroup = new THREE.Group();
    this.heart3DGroup.position.set(0.95, 1.12, 0.35);
    this.heart3DGroup.scale.setScalar(0);
    this.pusheenGroup.add(this.heart3DGroup);

    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0.25);
    heartShape.bezierCurveTo(0, 0.25, -0.05, 0.52, -0.28, 0.52);
    heartShape.bezierCurveTo(-0.56, 0.52, -0.56, 0.16, -0.56, 0.16);
    heartShape.bezierCurveTo(-0.56, -0.08, -0.30, -0.34, 0, -0.54);
    heartShape.bezierCurveTo(0.30, -0.34, 0.56, -0.08, 0.56, 0.16);
    heartShape.bezierCurveTo(0.56, 0.16, 0.56, 0.52, 0.28, 0.52);
    heartShape.bezierCurveTo(0.05, 0.52, 0, 0.25, 0, 0.25);

    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 5,
      curveSegments: 24,
    });
    heartGeo.center();

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xff6e96,
      emissive: 0xff3b73,
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    this.heart3DMesh = new THREE.Mesh(heartGeo, heartMat);
    this.heart3DGroup.add(this.heart3DMesh);

    // 3. GPU Heart Particle System
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const sizes = new Float32Array(MAX_PARTICLES);
    const alphas = new Float32Array(MAX_PARTICLES);
    const rots = new Float32Array(MAX_PARTICLES);
    const colors = new Float32Array(MAX_PARTICLES * 3);

    this.posAttr = new THREE.BufferAttribute(positions, 3);
    this.sizeAttr = new THREE.BufferAttribute(sizes, 1);
    this.alphaAttr = new THREE.BufferAttribute(alphas, 1);
    this.rotAttr = new THREE.BufferAttribute(rots, 1);
    this.colorAttr = new THREE.BufferAttribute(colors, 3);

    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', this.posAttr);
    this.particleGeo.setAttribute('aSize', this.sizeAttr);
    this.particleGeo.setAttribute('aAlpha', this.alphaAttr);
    this.particleGeo.setAttribute('aRot', this.rotAttr);
    this.particleGeo.setAttribute('aColor', this.colorAttr);

    this.particleMat = new THREE.ShaderMaterial({
      vertexShader: HEART_PARTICLE_VERT,
      fragmentShader: HEART_PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uPixelRatio: { value: pr },
      },
    });

    const points = new THREE.Points(this.particleGeo, this.particleMat);
    points.frustumCulled = false;
    points.renderOrder = 20;
    this.scene.add(points);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const isAmbient = i < 32;
      this.particles.push({
        active: isAmbient,
        ambient: isAmbient,
        x: (Math.random() - 0.5) * 6.5,
        y: (Math.random() - 0.5) * 5.2,
        z: -1.5 + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * 0.15,
        vy: 0.22 + Math.random() * 0.28,
        rot: (Math.random() - 0.5) * 0.4,
        vRot: (Math.random() - 0.5) * 0.6,
        size: isAmbient ? 0.15 + Math.random() * 0.14 : 0.2,
        life: Math.random() * 6,
        maxLife: 6 + Math.random() * 4,
        wobbleSeed: Math.random() * Math.PI * 2,
        color: new THREE.Color(PALETTE_HEARTS[i % PALETTE_HEARTS.length]),
      });
    }

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.currentAspect = w / h;
        this.camera.aspect = this.currentAspect;
        this.updateCameraDistance(this.currentAspect);
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(w, h, false);
        this.particleMat.uniforms.uPixelRatio.value = dpr;
      }
    });
    this.resizeObserver.observe(container);

    this.animate();
  }

  private updateCameraDistance(aspect: number) {
    // Guarantee Pusheen fits cleanly inside both 390px mobile and 1440px desktop
    const vTan = Math.tan(THREE.MathUtils.degToRad(38 / 2));
    const neededZForWidth = (3.45 / 2) / (vTan * Math.max(aspect, 0.35));
    const neededZForHeight = (5.9 / 2) / vTan;
    this.baseCameraZ = Math.max(8.2, neededZForWidth, neededZForHeight);
    this.camera.position.set(0, 0.05, this.baseCameraZ);
  }

  public setPointer(normX: number) {
    this.pointerX = Math.max(-1, Math.min(1, normX));
  }

  public setMood(mood: StageMood) {
    this.mood = mood;
    if (mood === 'greeting') {
      this.showCharacter = true;
      this.targetScale = 1.0;
    } else if (mood === 'minigame') {
      this.showCharacter = true;
    } else if (mood === 'burst') {
      this.showCharacter = true;
    } else if (mood === 'box' || mood === 'album') {
      this.showCharacter = false;
      this.show3DHeart = false;
    }
  }

  public triggerYesJump() {
    this.show3DHeart = true;
    this.jumpY = Math.min(this.jumpY, 0.12);
    this.jumpVel = 3.8;
    this.squash = 0.78;
    this.squashVel = 4.5;
    this.happyTimer = 1.35;
    this.blushBoost = 1.0;
    this.emitTapHearts(26, 0, 0.3);
  }

  public triggerPetTap(progress: number) {
    // Smoothly grow Pusheen larger tap by tap (1.0 -> 1.44) without unbounded vertical stacking
    this.targetScale = 1.0 + progress * 0.44;
    this.jumpY = Math.min(this.jumpY, 0.12);
    this.jumpVel = 2.7 + progress * 0.4;
    this.squash = 0.80;
    this.squashVel = 5.0;
    this.happyTimer = 0.55;
    this.blushBoost = 0.8 + progress * 0.5;
    this.emitTapHearts(12 + Math.floor(progress * 10), (Math.random() - 0.5) * 0.6, 0.35);
  }

  public triggerSadWiggle() {
    this.squash = 0.9;
    this.squashVel = -1.8;
  }

  public triggerHeartExplosion() {
    this.show3DHeart = true;
    this.jumpY = Math.min(this.jumpY, 0.14);
    this.jumpVel = 4.2;
    this.squash = 0.74;
    this.happyTimer = 2.4;

    let spawned = 0;
    for (let i = 32; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      p.active = true;
      p.ambient = false;
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 5.8;
      p.x = (Math.random() - 0.5) * 0.8;
      p.y = 0.2 + (Math.random() - 0.5) * 0.5;
      p.z = 0.2 + Math.random() * 1.5;
      p.vx = Math.cos(angle) * speed * 1.15;
      p.vy = Math.sin(angle) * speed + 2.4;
      p.rot = (Math.random() - 0.5) * 0.6;
      p.vRot = (Math.random() - 0.5) * 3.5;
      p.size = 0.24 + Math.random() * 0.34;
      p.life = 0;
      p.maxLife = 2.2 + Math.random() * 1.4;
      p.color.set(PALETTE_HEARTS[(i + spawned) % PALETTE_HEARTS.length]);
      spawned++;
    }
  }

  public emitTapHearts(count: number, originX = 0, originY = 0.3) {
    let emitted = 0;
    for (let i = 32; i < MAX_PARTICLES && emitted < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.ambient = false;
        p.x = originX + (Math.random() - 0.5) * 0.9;
        p.y = originY + (Math.random() - 0.5) * 0.5;
        p.z = 0.3 + Math.random() * 0.6;
        p.vx = (Math.random() - 0.5) * 2.4;
        p.vy = 2.0 + Math.random() * 2.6;
        p.rot = (Math.random() - 0.5) * 0.5;
        p.vRot = (Math.random() - 0.5) * 2.2;
        p.size = 0.18 + Math.random() * 0.22;
        p.life = 0;
        p.maxLife = 1.1 + Math.random() * 0.7;
        p.color.set(PALETTE_HEARTS[Math.floor(Math.random() * PALETTE_HEARTS.length)]);
        emitted++;
      }
    }
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Pusheen visibility & spring scale
    this.pusheenGroup.visible = this.showCharacter || this.currentScale > 0.02;
    const goalScale = this.showCharacter ? this.targetScale : 0.0;
    this.currentScale += (goalScale - this.currentScale) * Math.min(1, delta * 9.5);
    this.pusheenGroup.scale.setScalar(Math.max(0.001, this.currentScale));

    // Keep Pusheen centered cleanly between top HeartLoveMeter and bottom bar as he grows
    const isGame = this.mood === 'minigame' || this.mood === 'burst';
    const yShift = isGame ? -0.52 - (this.currentScale - 1.0) * 0.36 : -0.22;
    this.pusheenGroup.position.y = yShift;
    this.camera.position.z = this.baseCameraZ + Math.max(0, this.currentScale - 1.0) * 1.45;

    // Bounded jump arc physics
    if (this.jumpY > 0 || this.jumpVel !== 0) {
      this.jumpY += this.jumpVel * delta;
      this.jumpVel -= 18.0 * delta;
      if (this.jumpY > 0.42) {
        this.jumpY = 0.42;
        if (this.jumpVel > 0) this.jumpVel = 0;
      }
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        if (Math.abs(this.jumpVel) > 1.2) {
          this.squash = 0.84;
          this.squashVel = 3.2;
        }
        this.jumpVel = 0;
      }
    }

    // Spring squash & stretch back to 1.0
    const squashForce = (1.0 - this.squash) * 140.0;
    this.squashVel = (this.squashVel + squashForce * delta) * Math.exp(-11.0 * delta);
    this.squash += this.squashVel * delta;
    this.squash = Math.max(0.65, Math.min(1.35, this.squash));

    // Tilt toward cursor/pointer
    this.tiltCurrent += (this.pointerX - this.tiltCurrent) * Math.min(1, delta * 6);

    // Happy blush expression timer
    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - delta);
    }
    const targetHappy = this.happyTimer > 0 ? 1.0 : 0.0;
    this.happyBlend += (targetHappy - this.happyBlend) * Math.min(1, delta * 12);
    this.blushBoost = Math.max(0, this.blushBoost - delta * 1.4);

    // Position Pusheen & shadow
    this.pusheenMesh.position.y = 0.15 + this.jumpY;
    const shadowScale = Math.max(0.45, 1.0 - this.jumpY * 0.35);
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);
    (this.shadowMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0.18, 1.0 - this.jumpY * 0.45);

    this.pusheenMat.uniforms.uTime.value = elapsed;
    this.pusheenMat.uniforms.uSquash.value = this.squash + Math.min(0.16, this.jumpY * 0.14);
    this.pusheenMat.uniforms.uTilt.value = this.tiltCurrent;
    this.pusheenMat.uniforms.uExcited.value = isGame ? 1.0 : 0.0;
    this.pusheenMat.uniforms.uHappyBlend.value = this.happyBlend;
    this.pusheenMat.uniforms.uBlushBoost.value = this.blushBoost;

    // 3D Heart floats beside Pusheen's right ear so it never blocks his face or top LoveMeter
    const targetHeartScale = this.show3DHeart && this.showCharacter ? 0.48 + Math.sin(elapsed * 5.2) * 0.04 : 0;
    this.heart3DScale += (targetHeartScale - this.heart3DScale) * Math.min(1, delta * 10);
    this.heart3DGroup.scale.setScalar(Math.max(0, this.heart3DScale));
    this.heart3DGroup.visible = this.heart3DScale > 0.01;
    if (this.heart3DGroup.visible) {
      this.heart3DGroup.position.x = 0.96 + Math.sin(elapsed * 2.0) * 0.04;
      this.heart3DGroup.position.y = 1.08 + this.jumpY * 0.85 + Math.sin(elapsed * 3.0) * 0.06;
      this.heart3DMesh.rotation.y = Math.sin(elapsed * 1.8) * 0.45;
      this.heart3DMesh.rotation.z = -0.14 + Math.sin(elapsed * 2.4) * 0.08;
    }

    // Update GPU heart particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.alphaAttr.setX(i, 0);
        continue;
      }

      p.life += delta;
      if (p.ambient) {
        p.y += p.vy * delta;
        p.x += Math.sin(elapsed * 1.2 + p.wobbleSeed) * 0.14 * delta;
        p.rot = Math.sin(elapsed * 1.4 + p.wobbleSeed) * 0.22;
        if (p.y > 3.5) {
          p.y = -3.5;
          p.x = (Math.random() - 0.5) * 6.5;
        }
        const fade = Math.sin(((p.y + 3.5) / 7.0) * Math.PI);
        this.alphaAttr.setX(i, Math.max(0, fade * 0.34));
      } else {
        if (p.life >= p.maxLife) {
          p.active = false;
          this.alphaAttr.setX(i, 0);
          continue;
        }
        p.vy -= 4.2 * delta;
        p.vx *= Math.exp(-1.1 * delta);
        p.x += p.vx * delta + Math.sin(elapsed * 6 + p.wobbleSeed) * 0.35 * delta;
        p.y += p.vy * delta;
        p.rot += p.vRot * delta;
        const progress = p.life / p.maxLife;
        const alpha = progress < 0.15 ? progress / 0.15 : 1.0 - (progress - 0.15) / 0.85;
        this.alphaAttr.setX(i, Math.max(0, alpha * 0.92));
      }

      this.posAttr.setXYZ(i, p.x, p.y, p.z);
      this.sizeAttr.setX(i, p.size);
      this.rotAttr.setX(i, p.rot);
      this.colorAttr.setXYZ(i, p.color.r, p.color.g, p.color.b);
    }

    this.posAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.rotAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (!mat) return;
          Object.values(mat).forEach((val) => {
            if (val && typeof (val as THREE.Texture).dispose === 'function') {
              (val as THREE.Texture).dispose();
            }
          });
          mat.dispose();
        });
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
