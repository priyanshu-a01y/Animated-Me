import {useEffect, useRef} from 'react';
import * as THREE from 'three';

const VIDEO_SRC = '/assets/aistudio/hero_bg_clean.mp4';
const SENSITIVITY = 0.8;
const PARTICLE_COUNT = 260;

const _vec2 = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function BackgroundVideo() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoTextureRef = useRef<THREE.VideoTexture | null>(null);
  const prevXRef = useRef<number | null>(null);
  const targetTimeRef = useRef<number>(0);
  const isSeekingRef = useRef<boolean>(false);
  const pointerTargetRef = useRef<{x: number; y: number}>({x: 0, y: 0});

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerTargetRef.current.x = (event.clientX / w - 0.5) * 2;
      pointerTargetRef.current.y = -(event.clientY / h - 0.5) * 2;

      const currentX = event.clientX;
      if (prevXRef.current === null) {
        prevXRef.current = currentX;
        return;
      }

      const delta = currentX - prevXRef.current;
      prevXRef.current = currentX;

      const video = videoRef.current;
      if (
        !video ||
        !Number.isFinite(video.duration) ||
        video.duration <= 0 ||
        w <= 0
      ) {
        return;
      }

      const timeOffset = (delta / w) * SENSITIVITY * video.duration;
      const nextTarget = Math.max(
        0,
        Math.min(video.duration, targetTimeRef.current + timeOffset),
      );
      targetTimeRef.current = nextTarget;

      if (!isSeekingRef.current && !video.seeking) {
        isSeekingRef.current = true;
        video.currentTime = nextTarget;
      }
    };

    window.addEventListener('mousemove', handleMouseMove, {passive: true});
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3),
    );
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a);

    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0, 5.0);

    const videoTexture = new THREE.VideoTexture(video);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    videoTexture.minFilter = THREE.LinearFilter;
    videoTexture.magFilter = THREE.LinearFilter;
    videoTexture.generateMipmaps = false;
    videoTextureRef.current = videoTexture;
    if (video.readyState >= 2) {
      videoTexture.needsUpdate = true;
    }

    const backdropGeo = new THREE.PlaneGeometry(1, 1, 32, 32);
    const backdropMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: {value: videoTexture},
        uResolution: {
          value: new THREE.Vector2(window.innerWidth, window.innerHeight),
        },
        uVideoSize: {value: new THREE.Vector2(1280, 720)},
        uTime: {value: 0},
        uPointer: {value: new THREE.Vector2(0, 0)},
      },
      vertexShader: `
        varying vec2 vUv;
        uniform vec2 uPointer;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float dist2 = dot(uv - 0.5, uv - 0.5);
          pos.z += dist2 * 0.22;
          pos.z += (uv.x - 0.5) * uPointer.x * 0.08 + (uv.y - 0.5) * uPointer.y * 0.06;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec2 uResolution;
        uniform vec2 uVideoSize;
        uniform float uTime;
        uniform vec2 uPointer;
        varying vec2 vUv;

        void main() {
          float screenAspect = uResolution.x / max(uResolution.y, 1.0);
          float videoAspect = uVideoSize.x / max(uVideoSize.y, 1.0);

          vec2 coverUv = vUv;
          if (screenAspect > videoAspect) {
            float scale = videoAspect / screenAspect;
            coverUv.y = (vUv.y - 0.5) * scale + 0.5;
          } else {
            float scale = screenAspect / videoAspect;
            coverUv.x = (vUv.x - 0.5) * scale + 0.5;
          }

          coverUv += uPointer * vec2(-0.012, 0.008);
          coverUv = clamp(coverUv, 0.002, 0.998);

          // 4K HD detail sharpening
          vec2 texel = 1.0 / uVideoSize;
          vec3 center = texture2D(uMap, coverUv).rgb;
          vec3 blur = (
            texture2D(uMap, coverUv + vec2(texel.x, 0.0)).rgb +
            texture2D(uMap, coverUv - vec2(texel.x, 0.0)).rgb +
            texture2D(uMap, coverUv + vec2(0.0, texel.y)).rgb +
            texture2D(uMap, coverUv - vec2(0.0, texel.y)).rgb
          ) * 0.25;
          vec3 sharp = clamp(center + (center - blur) * 0.55, 0.0, 1.0);

          // Isolate dark neutral studio backdrop behind the character
          float luma = dot(sharp, vec3(0.299, 0.587, 0.114));
          float maxC = max(sharp.r, max(sharp.g, sharp.b));
          float minC = min(sharp.r, min(sharp.g, sharp.b));
          float chroma = maxC - minC;

          float bgLumaMask = smoothstep(0.08, 0.14, luma) * (1.0 - smoothstep(0.24, 0.34, luma));
          float bgNeutralMask = 1.0 - smoothstep(0.045, 0.105, chroma);
          float bgMask = bgLumaMask * bgNeutralMask;

          // Subtle violet backlight halo behind the character only
          vec2 auraCenter = vec2(0.51, 0.58) + uPointer * vec2(0.012, 0.008);
          vec2 delta = (coverUv - auraCenter) * vec2(1.2, 1.0);
          float dist = length(delta);

          float pulse = 0.94 + 0.06 * sin(uTime * 1.1);
          float outerAura = exp(-dist * dist * 6.5) * 0.34 * pulse;
          float coreAura = exp(-dist * dist * 18.0) * 0.22 * pulse;

          vec3 subtleViolet = vec3(0.46, 0.22, 0.92);
          vec3 softLavender = vec3(0.66, 0.46, 0.98);
          vec3 violetGlow = (subtleViolet * outerAura + softLavender * coreAura) * bgMask;

          vec3 finalColor = sharp + violetGlow;

          float vig = 1.0 - smoothstep(0.58, 1.28, length(vUv - 0.5) * 1.32);
          finalColor *= mix(0.86, 1.0, vig);

          gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
        }
      `,
      depthWrite: false,
    });

    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    backdropMesh.position.set(0, 0, -1.2);
    scene.add(backdropMesh);

    const updateBackdropScale = () => {
      const dist = camera.position.z - backdropMesh.position.z;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const planeH = 2 * Math.tan(vFov * 0.5) * dist;
      const planeW = planeH * camera.aspect;
      backdropMesh.scale.set(planeW * 1.14, planeH * 1.14, 1);
    };
    updateBackdropScale();

    // Living 3D floating particles across deep Z-space (clean pearl-white atmospheric motes)
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const scales = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT);
    const speeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 10.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6.2;
      positions[i * 3 + 2] = -0.6 + Math.random() * 3.8; // -0.6 to +3.2 for strong 3D depth
      scales[i] = 0.45 + Math.random() * 2.1;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.65 + Math.random() * 0.9;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3),
    );
    particlesGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    particlesGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    particlesGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    const particlesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: {value: 0},
        uPixelRatio: {value: renderer.getPixelRatio()},
        uPointer: {value: new THREE.Vector2(0, 0)},
      },
      vertexShader: `
        attribute float aScale;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec2 uPointer;
        varying float vAlpha;
        varying float vDepthBlur;

        void main() {
          vec3 pos = position;

          // Organic 3D multi-axis drift so particles feel alive in 3D volume
          float t = uTime * aSpeed;
          pos.y = mod(pos.y + t * 0.14 + 3.1, 6.2) - 3.1;
          pos.x += sin(t * 0.55 + aPhase) * 0.32 + cos(t * 0.25 + pos.z) * 0.14;
          pos.z += sin(t * 0.4 + aPhase * 1.3) * 0.28;

          // Subtle 3D interactive wake from pointer movement
          vec2 pointerWorld = uPointer * vec2(3.2, 1.9);
          vec2 toParticle = pos.xy - pointerWorld;
          float pDist = length(toParticle);
          float push = exp(-pDist * pDist * 0.65) * 0.42;
          pos.xy += normalize(toParticle + vec2(0.0001)) * push;
          pos.z += push * 0.35;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float depthDist = max(-mvPosition.z, 0.45);
          // Closer particles grow softly like out-of-focus 3D lens bokeh
          gl_PointSize = aScale * 17.0 * uPixelRatio / depthDist;

          vDepthBlur = clamp((depthDist - 1.2) / 3.8, 0.0, 1.0);
          float fadeEdge = smoothstep(3.1, 2.3, abs(pos.y)) * smoothstep(5.2, 4.0, abs(pos.x));
          vAlpha = (0.28 + 0.32 * sin(t * 1.4 + aPhase)) * fadeEdge;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        varying float vDepthBlur;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;

          // Near-lens particles are soft bokeh discs; deeper particles are crisp pinpoints
          float softness = mix(1.4, 2.8, vDepthBlur);
          float glow = pow(1.0 - d * 2.0, softness);
          float core = smoothstep(0.18, 0.0, d) * 0.45 * vDepthBlur;

          vec3 pearl = vec3(0.95, 0.96, 1.0);
          gl_FragColor = vec4(pearl, clamp((glow + core) * vAlpha, 0.02, 0.72));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
if (backdropMat.uniforms.uResolution) {
  
}
if (particlesMat.uniforms.uPixelRatio) {
  particlesMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
}
    const handleResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 3),
      );
      renderer.setSize(w, h);
      if (backdropMat.uniforms.uResolution) {
  backdropMat.uniforms.uResolution.value.set(w, h);
}
if (particlesMat.uniforms.uPixelRatio) {
  particlesMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
}
      updateBackdropScale();
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      const targetX = pointerTargetRef.current.x;
      const targetY = pointerTargetRef.current.y;

      _vec2.x = THREE.MathUtils.damp(_vec2.x, targetX, 4.5, delta);
      _vec2.y = THREE.MathUtils.damp(_vec2.y, targetY, 4.5, delta);

      camera.position.x = _vec2.x * 0.26;
      camera.position.y = _vec2.y * 0.15;
      camera.lookAt(0, 0, -1.2);

     if (backdropMat.uniforms.uTime) {
  backdropMat.uniforms.uTime.value = elapsed;
}
if (backdropMat.uniforms.uPointer) {
  backdropMat.uniforms.uPointer.value.copy(_vec2);
}
if (particlesMat.uniforms.uTime) {
  particlesMat.uniforms.uTime.value = elapsed;
}
if (particlesMat.uniforms.uPointer) {
  particlesMat.uniforms.uPointer.value.copy(_vec2);
}

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      backdropGeo.dispose();
      backdropMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      videoTextureRef.current = null;
      videoTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.duration)) {
      targetTimeRef.current = 0;
      video.currentTime = 0;
    }
  };

  const handleLoadedData = () => {
    if (videoTextureRef.current) {
      videoTextureRef.current.needsUpdate = true;
    }
  };

  const handleSeeked = () => {
    if (videoTextureRef.current) {
      videoTextureRef.current.needsUpdate = true;
    }
    const video = videoRef.current;
    if (!video) {
      isSeekingRef.current = false;
      return;
    }

    if (Math.abs(video.currentTime - targetTimeRef.current) > 0.01) {
      isSeekingRef.current = true;
      video.currentTime = targetTimeRef.current;
    } else {
      isSeekingRef.current = false;
    }
  };

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 w-full h-full pointer-events-none"
      />
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        crossOrigin="anonymous"
        onLoadedMetadata={handleLoadedMetadata}
        onLoadedData={handleLoadedData}
        onSeeked={handleSeeked}
        aria-hidden="true"
        className="fixed w-px h-px opacity-0 pointer-events-none"
      />
    </>
  );
}
