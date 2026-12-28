import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { useEffect, useState } from 'react'
import type { Vector3 } from 'three'
import { FLOORS, roomCentre, type Device, type Room } from '../data/house'
import { useHome } from '../state/home'
import { HouseModel } from './HouseModel'
import { SCENE, useTheme } from '../theme'
import { Box } from './primitives'

const DEVICE_COLORS: Record<Device['kind'], string> = {
  light: '#ffc94d',
  ac: '#5ab4ff',
  radiator: '#ff7a59',
  tv: '#8f7bff',
  lock: '#3ccf91',
  shutter: '#9aa3ad',
  sensor: '#2fd3c7',
  camera: '#f45b8c',
}

/** Site spans x 0..19 (house x 0..12 + passage to the gate), z 0..14.6. */
const OFFSET: [number, number, number] = [-8, 0, -7.3]

function RoomFloor({ room, interactive }: { room: Room; interactive: boolean }) {
  const { dispatch, selectedRoomId } = useHome()
  const [hovered, setHovered] = useState(false)
  const y = FLOORS[room.floor].elevation
  const selected = selectedRoomId === room.id
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return
    e.stopPropagation()
    dispatch({ type: 'select', roomId: selected ? null : room.id })
  }
  return (
    <group
      onClick={onClick}
      onPointerOver={(e) => {
        if (!interactive) return
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      {room.areas.map(([x, z, w, d], i) => (
        <group key={i}>
          <Box s={[w, 0.2, d]} at={[x, y - 0.2, z]} m={room.floorMat} />
          {(selected || hovered) && (
            <mesh position={[x + w / 2, y + 0.015, z + d / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[w, d]} />
              <meshBasicMaterial color="#4f7cff" transparent opacity={selected ? 0.28 : 0.14} depthWrite={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

/** Ceiling light that follows the room's light devices. */
function RoomLight({ room }: { room: Room }) {
  const lights = room.devices.filter((d) => d.kind === 'light' && d.on)
  if (!lights.length) return null
  const level = Math.max(...lights.map((l) => l.level ?? 100)) / 100
  const [cx, cz] = roomCentre(room)
  const y = FLOORS[room.floor].elevation + (room.outdoor ? 2.4 : 2.6)
  return (
    <group position={[cx, y, cz]}>
      <pointLight color="#ffd9a0" intensity={14 * level} distance={9} decay={2} />
      <mesh>
        <cylinderGeometry args={[0.09, 0.09, 0.02, 16]} />
        <meshStandardMaterial color="#fff3cf" emissive="#ffd27a" emissiveIntensity={3 * level} />
      </mesh>
    </group>
  )
}

function DeviceMarkers({ room }: { room: Room }) {
  const { dispatch } = useHome()
  const [cx, cz] = roomCentre(room)
  const y = FLOORS[room.floor].elevation + 2.35
  const n = room.devices.length
  return (
    <group>
      {room.devices.map((d, i) => {
        const on = d.kind === 'shutter' ? (d.level ?? 0) > 0 : d.on
        const color = DEVICE_COLORS[d.kind]
        return (
          <mesh
            key={d.id}
            position={[cx + (i - (n - 1) / 2) * 0.38, y, cz + 0.6]}
            onClick={(e) => {
              e.stopPropagation()
              dispatch({ type: 'toggle', deviceId: d.id })
            }}
          >
            <sphereGeometry args={[0.11, 20, 20]} />
            <meshStandardMaterial color={on ? color : '#5b6068'} emissive={on ? color : '#000'} emissiveIntensity={on ? 1.6 : 0} />
          </mesh>
        )
      })}
    </group>
  )
}

function RoomTag({ room }: { room: Room }) {
  const { dispatch, selectedRoomId } = useHome()
  const [cx, cz] = roomCentre(room)
  const y = FLOORS[room.floor].elevation + 2.9
  const selected = selectedRoomId === room.id
  return (
    <Html position={[cx, y, cz]} center distanceFactor={14} zIndexRange={[10, 0]}>
      <div className={`room-tag${selected ? ' is-selected' : ''}`} onClick={() => dispatch({ type: 'select', roomId: room.id })}>
        <span>{room.name}</span>
        <small>{room.temperature}°</small>
      </div>
    </Html>
  )
}

/** Camera presets per view; applied whenever the view changes. */
const VIEWS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  all: { pos: [16, 19, 24], target: [0, 1.5, 0.5] },
  '0': { pos: [2, 23, 13], target: [-1.5, 0, -0.8] },
  '1': { pos: [2, 26, 12.5], target: [-1.5, 3.2, -1] },
}

function CameraRig({ view }: { view: string }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  useEffect(() => {
    // `?cam=px,py,pz,tx,ty,tz` overrides the preset (handy for sharing a precise angle)
    const custom = new URLSearchParams(window.location.search).get('cam')?.split(',').map(Number)
    const v = custom?.length === 6 && custom.every(Number.isFinite)
      ? { pos: custom.slice(0, 3) as [number, number, number], target: custom.slice(3) as [number, number, number] }
      : VIEWS[view]
    camera.position.set(...v.pos)
    if (controls) {
      controls.target.set(...v.target)
      controls.update()
    } else {
      camera.lookAt(...v.target)
    }
  }, [view, camera, controls])
  return null
}

/** `showcase`: transparent background, slow auto-rotate, no zoom — for the landing page. */
export function House3D({ showcase = false }: { showcase?: boolean } = {}) {
  const { rooms, floorView, dispatch } = useHome()
  const scene = SCENE[useTheme().theme]
  const exterior = floorView === 'all'
  const level = exterior ? 1 : floorView
  const showFirst = exterior || level >= 1
  const floorRooms = rooms.filter((r) => r.floor <= level)
  const activeRooms = exterior ? [] : rooms.filter((r) => r.floor === level)

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: VIEWS.all.pos, fov: 38, near: 0.1, far: 300 }}
      gl={{ alpha: showcase }}
      onPointerMissed={() => dispatch({ type: 'select', roomId: null })}
    >
      {!showcase && <color attach="background" args={[scene.bg]} />}
      {!showcase && <fog attach="fog" args={[scene.fog, 60, 140]} />}
      <hemisphereLight args={['#dfe9ff', '#3a3630', exterior ? 1.1 : 0.9]} />
      <directionalLight
        position={[18, 30, 22]}
        intensity={exterior ? 2.4 : 1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      <group position={OFFSET}>
        <HouseModel showFirst={showFirst} showRoof={exterior} cut={!exterior} />
        {floorRooms.map((r) => (
          <RoomFloor key={r.id} room={r} interactive={!exterior && r.floor === level} />
        ))}
        {floorRooms.map((r) => <RoomLight key={r.id} room={r} />)}
        {activeRooms.map((r) => <DeviceMarkers key={r.id} room={r} />)}
        {activeRooms.map((r) => <RoomTag key={r.id} room={r} />)}
      </group>

      <CameraRig view={String(floorView)} />
      <ambientLight intensity={exterior ? 0.15 : 0.45} />
      {/* street / ground */}
      {showcase ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} receiveShadow>
          <circleGeometry args={[16, 64]} />
          <shadowMaterial opacity={0.18} />
        </mesh>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color={scene.ground} roughness={1} />
        </mesh>
      )}
      <OrbitControls
        makeDefault
        autoRotate={showcase}
        autoRotateSpeed={0.6}
        enableZoom={!showcase}
        enablePan={!showcase}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={6}
        maxDistance={70}
      />
    </Canvas>
  )
}
