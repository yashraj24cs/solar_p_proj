import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Box, Focus, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { PMREMGenerator } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const VIEW = { width: 8.5, height: 5.2, targetY: 0.8, direction: [1.8, 7.2, 9] } as const

export function pick(event: ThreeEvent<MouseEvent>, action: () => void) {
  event.stopPropagation()
  if (event.delta <= 5 && event.button === 0) action()
}

function Studio({ controls, onLost }: { controls: RefObject<OrbitControls | null>; onLost: () => void }) {
  const { camera, gl, scene, size, invalidate } = useThree()
  useLayoutEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement)
    orbit.enablePan = false
    orbit.maxPolarAngle = Math.PI * 0.47
    orbit.minPolarAngle = 0.15
    const redraw = () => invalidate()
    orbit.addEventListener('change', redraw)
    controls.current = orbit
    return () => {
      controls.current = null
      orbit.removeEventListener('change', redraw)
      orbit.dispose()
    }
  }, [camera, controls, gl, invalidate])
  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    const distance = Math.max((VIEW.width * size.height) / Math.max(size.width, 1), VIEW.height) / (2 * Math.tan(Math.PI / 10))
    orbit.target.set(0, VIEW.targetY, 0)
    camera.position.fromArray(VIEW.direction).normalize().multiplyScalar(distance).add(orbit.target)
    orbit.minDistance = distance * 0.42
    orbit.maxDistance = distance * 2.2
    orbit.update()
    orbit.saveState()
  }, [camera, controls, size.height, size.width])
  useEffect(() => {
    const environment = new RoomEnvironment()
    const generator = new PMREMGenerator(gl)
    const lighting = generator.fromScene(environment, 0.04, 0.1, 100, { size: 64 })
    scene.environment = lighting.texture
    scene.environmentIntensity = 0.78
    environment.dispose()
    generator.dispose()
    gl.domElement.addEventListener('webglcontextlost', onLost)
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', onLost)
      scene.environment = null
      lighting.dispose()
    }
  }, [gl, scene, onLost])
  return (
    <>
      <color attach="background" args={['#101f2c']} />
      <fog attach="fog" args={['#101f2c', 13, 31]} />
      <hemisphereLight args={['#eef8ff', '#536273', 1.4]} />
      <directionalLight position={[3, 7, 5]} intensity={2.1} color="#fff0dd" />
      <directionalLight position={[-4, 4, -5]} intensity={1.5} color="#a1dfff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position-y={-0.055}>
        <planeGeometry args={[150, 150]} />
        <meshStandardMaterial color="#13222c" roughness={1} />
      </mesh>
      <gridHelper args={[30, 60, '#385562', '#29414c']} position-y={-0.047} />
    </>
  )
}

export default function Stage({ title, hint, tools, children }: { title: string; hint: string; tools?: ReactNode; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null)
  const controls = useRef<OrbitControls | null>(null)
  const [lost, setLost] = useState(false)
  const [onLost] = useState(() => () => setLost(true))
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const node = frame.current
    if (!node) return
    let onscreen = true
    const update = () => setVisible(onscreen && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting
      update()
    })
    observer.observe(node)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  async function fullscreen() {
    if (document.fullscreenElement === frame.current) await document.exitFullscreen()
    else await frame.current?.requestFullscreen()
  }
  return (
    <div className="sim-stage" ref={frame}>
      <div className="sim-header"><span><Box size={15} /> {title}</span><div className="sim-camera-tools">
        <button type="button" aria-label="Zoom in" onClick={() => controls.current?.dollyIn(0.82)}><ZoomIn size={16} /></button>
        <button type="button" aria-label="Zoom out" onClick={() => controls.current?.dollyOut(0.82)}><ZoomOut size={16} /></button>
        <button type="button" aria-label="Reset camera" onClick={() => controls.current?.reset()}><Focus size={16} /></button>
        {document.fullscreenEnabled && <button type="button" aria-label="Toggle full screen" onClick={() => void fullscreen().catch(() => {})}><Maximize2 size={15} /></button>}
      </div></div>
      {lost ? <div className="scene-fallback" role="status"><p>The 3D graphics context was interrupted.</p><button type="button" onClick={() => setLost(false)}>Restart 3D view</button></div> : (
        <div className="sim-surface" tabIndex={0} role="group" aria-label={`${title}. Drag to orbit; scroll or pinch to zoom.`} onKeyDown={(event) => {
          const orbit = controls.current
          if (!orbit) return
          const rotations: Record<string, () => void> = {
            ArrowLeft: () => orbit.rotateLeft(0.17), ArrowRight: () => orbit.rotateLeft(-0.17),
            ArrowUp: () => orbit.rotateUp(0.12), ArrowDown: () => orbit.rotateUp(-0.12),
            '+': () => orbit.dollyIn(0.82), '=': () => orbit.dollyIn(0.82), '-': () => orbit.dollyOut(0.82),
          }
          const rotate = rotations[event.key]
          if (!rotate) return
          event.preventDefault()
          rotate()
        }}>
          <Canvas camera={{ fov: 36, near: 0.05, far: 180, position: [3, 5, 10] }} gl={{ antialias: true, alpha: false }} dpr={[1, 1.6]} frameloop={visible ? 'demand' : 'never'}>
            <Studio controls={controls} onLost={onLost} />
            {children}
          </Canvas>
        </div>
      )}
      {tools && <div className="sim-tools">{tools}</div>}
      <div className="sim-caption">{hint} <span>Drag background to orbit · scroll or pinch to zoom.</span></div>
    </div>
  )
}
