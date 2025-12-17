import * as THREE from 'three';
import { ParticleTemplate, ParticleConfig } from '../types';
import { createParticleTexture } from './textureGenerator';

export class ParticleSystem {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private particles: THREE.Points | null = null;
  private geometry: THREE.BufferGeometry | null = null;
  private material: THREE.PointsMaterial | null = null;
  
  // Internal config state
  private activeConfig: ParticleConfig | null = null;

  // Physics state
  private basePositions: Float32Array = new Float32Array(0);
  private velocities: Float32Array = new Float32Array(0);
  private targetExpansion: number = 0.5;
  private currentExpansion: number = 0.5;
  
  private width: number;
  private height: number;
  private animationId: number = 0;

  constructor(container: HTMLElement) {
    this.width = container.clientWidth;
    this.height = container.clientHeight;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x000000, 0.002);

    this.camera = new THREE.PerspectiveCamera(75, this.width / this.height, 0.1, 1000);
    this.camera.position.z = 50;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for perf
    this.renderer.autoClear = false;

    container.appendChild(this.renderer.domElement);
    
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = () => {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
  };

  public updateConfig(config: ParticleConfig) {
    const isFirstInit = !this.activeConfig;
    const needsGeometryRebuild = 
        !this.activeConfig ||
        this.activeConfig.template !== config.template ||
        this.activeConfig.particleCount !== config.particleCount ||
        this.activeConfig.color !== config.color ||
        this.activeConfig.particleSize !== config.particleSize;

    this.activeConfig = config;

    if (needsGeometryRebuild) {
        if (this.particles) {
            this.scene.remove(this.particles);
            this.geometry?.dispose();
            this.material?.dispose();
        }
        this.generateParticles(config);
    }
    
    // Resume loop if logic depends on config properties handled in animate
    // Note: animate() reads this.activeConfig
  }

  public updateHandDistance(normalizedDistance: number) {
    this.targetExpansion = normalizedDistance;
  }

  private generateParticles(config: ParticleConfig) {
    const { particleCount, template, color, particleSize } = config;

    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    this.basePositions = new Float32Array(particleCount * 3);

    const colorObj = new THREE.Color(color);

    for (let i = 0; i < particleCount; i++) {
      let x = 0, y = 0, z = 0;
      let vx = (Math.random() - 0.5) * 0.2;
      let vy = (Math.random() - 0.5) * 0.2;
      let vz = (Math.random() - 0.5) * 0.2;

      switch (template) {
        case ParticleTemplate.SATURN: {
          const isRing = Math.random() > 0.3;
          if (isRing) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 15 + Math.random() * 15;
            x = Math.cos(angle) * radius;
            z = Math.sin(angle) * radius;
            y = (Math.random() - 0.5) * 2;
            vx = -z * 0.02;
            vz = x * 0.02;
          } else {
            const r = 8 * Math.cbrt(Math.random());
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            x = r * Math.sin(phi) * Math.cos(theta);
            y = r * Math.sin(phi) * Math.sin(theta);
            z = r * Math.cos(phi);
          }
          break;
        }
        case ParticleTemplate.BUDDHA: {
          let found = false;
          let attempts = 0;
          while (!found && attempts < 50) {
             attempts++;
             const bx = (Math.random() - 0.5) * 20;
             const by = (Math.random() - 0.5) * 30;
             const bz = (Math.random() - 0.5) * 10;
             
             // Head (Sphere)
             const head = (bx*bx) + ((by-8)*(by-8)) + (bz*bz) < 16;
             // Body (Ellipsoid/Coneish)
             const body = (bx*bx) + ((by+2)*(by+2)*0.4) + (bz*bz) < 50;
             // Legs (Flattened sphere)
             const base = (bx*bx*0.4) + ((by+10)*(by+10)) + (bz*bz) < 70;

             if (head || body || base) {
               x = bx; y = by; z = bz;
               found = true;
             }
          }
          vx = 0; vy = 0; vz = 0;
          break;
        }
        case ParticleTemplate.FIREWORKS: {
          const r = 2;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta);
          z = r * Math.cos(phi);
          vx = x * 2; 
          vy = y * 2;
          vz = z * 2;
          break;
        }
        default: {
          // Sphere Cloud
          const r = 30 * Math.cbrt(Math.random());
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta);
          z = r * Math.cos(phi);
          break;
        }
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      this.basePositions[i * 3] = x;
      this.basePositions[i * 3 + 1] = y;
      this.basePositions[i * 3 + 2] = z;

      velocities[i * 3] = vx;
      velocities[i * 3 + 1] = vy;
      velocities[i * 3 + 2] = vz;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.velocities = velocities;

    const map = createParticleTexture(template, color);

    this.material = new THREE.PointsMaterial({
      color: colorObj,
      size: particleSize,
      map: map,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particles = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.particles);
  }

  public animate = (initialConfig?: ParticleConfig) => {
    this.animationId = requestAnimationFrame(() => this.animate());
    
    // Use stored config if available, otherwise fallback (should always be available after init)
    const config = this.activeConfig || initialConfig;
    if (!config) return;

    this.currentExpansion += (this.targetExpansion - this.currentExpansion) * 0.1;

    if (!this.particles || !this.geometry) {
        this.renderer.render(this.scene, this.camera);
        return;
    }

    const positions = this.geometry.attributes.position.array as Float32Array;
    const count = config.particleCount;
    
    if (config.showTrails) {
       // Manual clear with opacity for trails
       this.renderer.autoClearColor = false;
    } else {
        this.renderer.clear();
    }

    const time = Date.now() * 0.001;
    const expansionForce = 0.5 + (this.currentExpansion * 3.5); 

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const bx = this.basePositions[i3];
        const by = this.basePositions[i3 + 1];
        const bz = this.basePositions[i3 + 2];

        if (config.template === ParticleTemplate.FIREWORKS) {
            const speed = 0.5 * expansionForce;
            positions[i3] += this.velocities[i3] * speed * 0.1;
            positions[i3+1] += this.velocities[i3+1] * speed * 0.1;
            positions[i3+2] += this.velocities[i3+2] * speed * 0.1;
            positions[i3+1] -= config.gravity * 0.05;

            const dist = positions[i3]**2 + positions[i3+1]**2 + positions[i3+2]**2;
            // Respawn logic
            if (dist > 2500 * expansionForce || this.currentExpansion < 0.1) {
                positions[i3] = 0; positions[i3+1] = 0; positions[i3+2] = 0;
            }
        } else if (config.template === ParticleTemplate.SATURN) {
             const x = positions[i3];
             const z = positions[i3+2];
             const rotSpeed = 0.02 * (1 + this.currentExpansion);
             positions[i3] = x * Math.cos(rotSpeed) - z * Math.sin(rotSpeed);
             positions[i3+2] = x * Math.sin(rotSpeed) + z * Math.cos(rotSpeed);

             const scale = expansionForce;
             // Elastic return to base shape scaled
             positions[i3] = positions[i3] * 0.9 + (bx * scale) * 0.1;
             positions[i3+1] = positions[i3+1] * 0.9 + (by * scale) * 0.1;
             positions[i3+2] = positions[i3+2] * 0.9 + (bz * scale) * 0.1;

        } else {
             const noiseX = Math.sin(time + bx) * 0.2;
             const noiseY = Math.cos(time + by * 0.5) * 0.2;
             
             const targetX = bx * expansionForce;
             const targetY = by * expansionForce;
             const targetZ = bz * expansionForce;

             positions[i3] += (targetX - positions[i3] + noiseX) * 0.1;
             positions[i3+1] += (targetY - positions[i3+1] + noiseY) * 0.1;
             positions[i3+2] += (targetZ - positions[i3+2]) * 0.1;

             if (config.gravity > 0) {
                 positions[i3+1] -= config.gravity * 0.05;
                 if (positions[i3+1] < -40) positions[i3+1] = 40; 
             }
        }
    }

    this.geometry.attributes.position.needsUpdate = true;
    
    if (this.particles) {
        this.particles.rotation.y += 0.001;
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    window.removeEventListener('resize', this.handleResize);
    cancelAnimationFrame(this.animationId);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}