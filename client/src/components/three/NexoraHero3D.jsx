import { Component, useMemo, useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Lightformer, MeshReflectorMaterial, ContactShadows } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

// Custom GLSL animated espresso + golden crema surface shader
const coffeeVertexShader = `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.x * 7.0 + uTime * 1.4) * 0.015 + cos(pos.z * 7.0 + uTime * 1.1) * 0.015;
    pos.y += wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const coffeeFragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);
    float angle = atan(centered.y, centered.x);
    float swirl = sin(angle * 3.0 + dist * 16.0 - uTime * 0.55) * 0.5 + 0.5;
    float foam = smoothstep(0.28, 0.5, dist) * 0.8 + swirl * 0.35 * (1.0 - smoothstep(0.0, 0.32, dist));
    vec3 espresso = vec3(0.09, 0.045, 0.02);
    vec3 crema = vec3(0.76, 0.53, 0.30);
    vec3 milk = vec3(0.95, 0.90, 0.80);
    vec3 col = mix(espresso, crema, clamp(foam, 0.0, 1.0));
    float heart = smoothstep(0.18, 0.0, length(centered * vec2(1.1, 1.3)));
    col = mix(col, milk, heart * 0.45 * swirl);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function CeramicCoffeeCup({ isMobile }) {
  const groupRef = useRef();
  const shaderRef = useRef();

  const cupGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.58, 0.0),
      new THREE.Vector2(0.64, 0.08),
      new THREE.Vector2(0.74, 0.42),
      new THREE.Vector2(0.84, 0.92),
      new THREE.Vector2(0.88, 1.18),
      new THREE.Vector2(0.82, 1.22),
      new THREE.Vector2(0.77, 1.15),
      new THREE.Vector2(0.66, 0.35),
      new THREE.Vector2(0.0, 0.22),
    ];
    return new THREE.LatheGeometry(pts, isMobile ? 36 : 64);
  }, [isMobile]);

  const saucerGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.82, 0.0),
      new THREE.Vector2(1.28, 0.14),
      new THREE.Vector2(1.42, 0.22),
      new THREE.Vector2(1.36, 0.25),
      new THREE.Vector2(0.9, 0.1),
      new THREE.Vector2(0.0, 0.08),
    ];
    return new THREE.LatheGeometry(pts, isMobile ? 36 : 64);
  }, [isMobile]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (shaderRef.current) shaderRef.current.uniforms.uTime.value = t;
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.18 + 0.35;
      groupRef.current.position.y = -0.35 + Math.sin(t * 0.7) * 0.04;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.35, 0]}>
      {/* Polished porcelain saucer */}
      <mesh geometry={saucerGeometry} castShadow receiveShadow position={[0, -0.08, 0]}>
        <meshPhysicalMaterial
          color="#24160F"
          roughness={0.18}
          metalness={0.12}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
        />
      </mesh>
      {/* Gold saucer accent ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.155, 0]}>
        <torusGeometry args={[1.38, 0.015, 16, 64]} />
        <meshStandardMaterial color="#D9B94E" metalness={0.95} roughness={0.22} emissive="#7A5A12" emissiveIntensity={0.25} />
      </mesh>
      {/* Ceramic cup body */}
      <mesh geometry={cupGeometry} castShadow receiveShadow position={[0, 0.06, 0]}>
        <meshPhysicalMaterial
          color="#FAF5ED"
          roughness={0.16}
          metalness={0.05}
          clearcoat={0.85}
          clearcoatRoughness={0.14}
        />
      </mesh>
      {/* Gold cup rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.24, 0]}>
        <torusGeometry args={[0.84, 0.022, 16, 64]} />
        <meshStandardMaterial color="#E0BE58" metalness={0.96} roughness={0.18} emissive="#8A6914" emissiveIntensity={0.28} />
      </mesh>
      {/* Cup handle */}
      <mesh position={[0.82, 0.72, 0]} rotation={[0, 0, -0.08]} castShadow>
        <torusGeometry args={[0.31, 0.075, 20, 48, Math.PI * 1.15]} />
        <meshPhysicalMaterial color="#FAF5ED" roughness={0.18} metalness={0.05} clearcoat={0.85} />
      </mesh>
      {/* Animated liquid coffee surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.09, 0]}>
        <circleGeometry args={[0.78, isMobile ? 32 : 56]} />
        <shaderMaterial
          ref={shaderRef}
          uniforms={uniforms}
          vertexShader={coffeeVertexShader}
          fragmentShader={coffeeFragmentShader}
        />
      </mesh>
    </group>
  );
}

function EspressoMachineSilhouette() {
  return (
    <group position={[-2.9, -0.45, -2.5]} rotation={[0, 0.45, 0]}>
      <mesh castShadow receiveShadow position={[0, 1.15, 0]}>
        <boxGeometry args={[2.1, 2.3, 1.4]} />
        <meshStandardMaterial color="#251A14" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <boxGeometry args={[2.18, 0.14, 1.46]} />
        <meshStandardMaterial color="#C9A227" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[0, 1.65, 0.74]}>
        <boxGeometry args={[1.65, 0.45, 0.12]} />
        <meshStandardMaterial color="#8A7668" metalness={0.94} roughness={0.18} />
      </mesh>
      {/* Emissive power indicator lights */}
      <mesh position={[-0.45, 1.65, 0.82]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#F7D979" emissive="#F5B841" emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
      <mesh position={[0.45, 1.65, 0.82]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial color="#C68B59" emissive="#D98A3C" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
    </group>
  );
}

function OrbitingCoffeeBeans({ count = 14 }) {
  const beans = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const radius = 1.9 + (i % 3) * 0.65;
        return {
          pos: [Math.cos(angle) * radius, 0.15 + ((i * 0.37) % 1.8), Math.sin(angle) * radius - 0.3],
          rot: [i * 0.5, i * 0.9, i * 0.3],
          scale: 0.13 + (i % 4) * 0.025,
          speed: 0.8 + (i % 3) * 0.35,
        };
      }),
    [count]
  );

  return (
    <group>
      {beans.map((b, i) => (
        <Float key={i} speed={b.speed} rotationIntensity={0.9} floatIntensity={0.8}>
          <group position={b.pos} rotation={b.rot} scale={b.scale}>
            <mesh castShadow scale={[1.35, 0.78, 0.98]}>
              <sphereGeometry args={[1, 20, 16]} />
              <meshStandardMaterial color="#3A2113" roughness={0.48} metalness={0.08} />
            </mesh>
            <mesh position={[0, 0.72, 0]} scale={[1.05, 0.18, 0.16]}>
              <boxGeometry args={[1.4, 0.6, 0.8]} />
              <meshStandardMaterial color="#1A0E07" roughness={0.8} />
            </mesh>
          </group>
        </Float>
      ))}
    </group>
  );
}

function CafePendantLights() {
  const positions = [
    [-2.4, 3.6, -1.8],
    [0.2, 3.8, -1.2],
    [2.7, 3.5, -1.9],
  ];
  return (
    <group>
      {positions.map((p, idx) => (
        <group key={idx} position={p}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 2.4, 8]} />
            <meshStandardMaterial color="#140C08" />
          </mesh>
          <mesh>
            <coneGeometry args={[0.38, 0.35, 24, 1, true]} />
            <meshStandardMaterial color="#2D1D14" metalness={0.75} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.1, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial color="#FFE7A6" emissive="#F5B841" emissiveIntensity={2.8} toneMapped={false} />
          </mesh>
          {/* Subtle volumetric light shaft */}
          <mesh position={[0, -2.0, 0]}>
            <coneGeometry args={[1.35, 3.8, 24, 1, true]} />
            <meshBasicMaterial color="#F2C97D" transparent opacity={0.045} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SceneCameraRig() {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mx = state.pointer.x * 0.45;
    const my = state.pointer.y * 0.25;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, mx + Math.sin(t * 0.18) * 0.22, 0.04);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, 1.35 + my, 0.04);
    state.camera.lookAt(0, 0.25, 0);
  });
  return null;
}

function StaticFallback() {
  return (
    <img
      src="/images/hero-cafe.jpg"
      alt="NEXORA specialty coffee craftsmanship"
      className="w-full h-full object-cover object-center"
    />
  );
}

export function NexoraHero3D() {
  const [supported, setSupported] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !canUseWebGL()) {
      setSupported(false);
    }
    setIsMobile(window.innerWidth < 768);
  }, []);

  if (!supported) return <StaticFallback />;

  return (
    <WebGLErrorBoundary fallback={<StaticFallback />}>
      <div className="w-full h-full">
        <Canvas
          shadows
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          camera={{ position: [0, 1.35, 4.9], fov: 38 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#140C08']} />
          <fogExp2 attach="fog" args={['#160E09', 0.095]} />

          {/* Procedural HDR environment */}
          <Environment resolution={256} frames={1}>
            <Lightformer intensity={2.2} position={[4, 6, 4]} scale={[8, 4, 1]} color="#FFE5B4" />
            <Lightformer intensity={1.4} position={[-5, 3, 2]} scale={[6, 3, 1]} color="#D6A476" />
            <Lightformer intensity={0.8} position={[0, 4, -5]} scale={[10, 4, 1]} color="#C9A227" />
          </Environment>

          <ambientLight intensity={0.38} color="#F2D7B6" />
          <directionalLight
            position={[4.5, 6.5, 4]}
            intensity={2.2}
            color="#FFE2B3"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-3, 2.5, 2]} intensity={1.1} color="#D6A476" />
          <pointLight position={[2.2, 2.0, -1.5]} intensity={1.4} color="#F5B841" />

          <CeramicCoffeeCup isMobile={isMobile} />
          {!isMobile && <EspressoMachineSilhouette />}
          <OrbitingCoffeeBeans count={isMobile ? 7 : 15} />
          <CafePendantLights />

          {/* Planar reflective marble/walnut counter */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.46, 0]} receiveShadow>
            <planeGeometry args={[28, 28]} />
            <MeshReflectorMaterial
              blur={[300, 100]}
              resolution={isMobile ? 256 : 512}
              mixBlur={0.9}
              mixStrength={0.55}
              roughness={0.35}
              depthScale={0.5}
              color="#1A100B"
              metalness={0.35}
            />
          </mesh>

          <ContactShadows position={[0, -0.44, 0]} opacity={0.55} scale={10} blur={2.4} far={4} />
          <SceneCameraRig />

          {!isMobile && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={1.05} intensity={0.42} />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
