import { Canvas, type ThreeEvent } from '@react-three/fiber'
import { ContactShadows, Html, OrbitControls } from '@react-three/drei'
import { useMemo, useState } from 'react'
import { Color } from 'three'
import { FLOORS, type Device, type Room } from '../data/house'
import { useHome } from '../state/home'

const WALL = 0.12
const WALL_HEIGHT = 1.4 // cutaway height so rooms stay readable from above
const SLAB = 0.18
const EXPLODE_GAP = 2.2 // extra spacing between floors in "all floors" view
const WARM = new Color('#ffd27a')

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

function floorY(level: number, exploded: boolean) {
  const f = FLOORS[level]
  return f.elevation + (exploded ? level * EXPLODE_GAP : 0)
}

function Walls({ room, height }: { room: Room; height: number }) {
  const { w, d } = room
  const mat = <meshStandardMaterial color="#f4f2ee" roughness={0.9} />
  return (
    <group>
      <mesh position={[w / 2, height / 2, WALL / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, height, WALL]} />
        {mat}
      </mesh>
      <mesh position={[w / 2, height / 2, d - WALL / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, height, WALL]} />
        {mat}
      </mesh>
      <mesh position={[WALL / 2, height / 2, d / 2]} castShadow receiveShadow>
        <boxGeometry args={[WALL, height, d]} />
        {mat}
      </mesh>
      <mesh position={[w - WALL / 2, height / 2, d / 2]} castShadow receiveShadow>
        <boxGeometry args={[WALL, height, d]} />
        {mat}
      </mesh>
    </group>
  )
}

function Stairs({ room, rise }: { room: Room; rise: number }) {
  const steps = 16
  const run = (room.d - 0.4) / steps
  const width = room.w * 0.45
  return (
    <group position={[room.w - width / 2 - 0.15, 0, 0.2]}>
      {Array.from({ length: steps }, (_, i) => {
        const h = ((i + 1) * rise) / steps
        return (
          <mesh key={i} position={[0, h / 2, room.d - 0.4 - (i + 0.5) * run]} castShadow receiveShadow>
            <boxGeometry args={[width, h, run]} />
            <meshStandardMaterial color="#8e9299" roughness={0.6} />
          </mesh>
        )
      })}
    </group>
  )
}

function DeviceMarker({ device, position }: { device: Device; position: [number, number, number] }) {
  const { dispatch } = useHome()
  const color = DEVICE_COLORS[device.kind]
  return (
    <mesh
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        dispatch({ type: 'toggle', deviceId: device.id })
      }}
    >
      <sphereGeometry args={[0.16, 20, 20]} />
      <meshStandardMaterial
        color={device.on ? color : '#5b6068'}
        emissive={device.on ? color : '#000'}
        emissiveIntensity={device.on ? 1.4 : 0}
      />
    </mesh>
  )
}

function RoomMesh({ room, exploded }: { room: Room; exploded: boolean }) {
  const { dispatch, selectedRoomId } = useHome()
  const [hovered, setHovered] = useState(false)
  const selected = selectedRoomId === room.id
  const y = floorY(room.floor, exploded)

  const lightLevel = useMemo(() => {
    const lights = room.devices.filter((d) => d.kind === 'light' && d.on)
    return lights.length ? Math.max(...lights.map((l) => l.level ?? 100)) / 100 : 0
  }, [room.devices])

  const floorColor = useMemo(() => {
    const c = new Color(room.color)
    if (lightLevel > 0) c.lerp(WARM, 0.35 * lightLevel)
    if (selected) c.lerp(new Color('#4f7cff'), 0.35)
    else if (hovered) c.lerp(new Color('#4f7cff'), 0.15)
    return c
  }, [room.color, lightLevel, selected, hovered])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    dispatch({ type: 'select', roomId: selected ? null : room.id })
  }

  // lay device markers out along the room's centre line
  const markers = room.devices.map((d, i) => {
    const t = (i + 1) / (room.devices.length + 1)
    return { d, pos: [room.w * t, 0.5, room.d * 0.5] as [number, number, number] }
  })

  return (
    <group position={[room.x, y, room.z]}>
      <mesh
        position={[room.w / 2, -SLAB / 2, room.d / 2]}
        receiveShadow
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = ''
        }}
      >
        <boxGeometry args={[room.w, SLAB, room.d]} />
        <meshStandardMaterial
          color={floorColor}
          emissive={WARM}
          emissiveIntensity={lightLevel * 0.25}
          roughness={0.8}
        />
      </mesh>

      {room.outdoor ? (
        <Walls room={room} height={0.5} />
      ) : (
        <Walls room={room} height={WALL_HEIGHT} />
      )}

      {room.id === 'stairs' && <Stairs room={room} rise={FLOORS[1].elevation} />}

      {markers.map(({ d, pos }) => (
        <DeviceMarker key={d.id} device={d} position={pos} />
      ))}

      <Html position={[room.w / 2, WALL_HEIGHT + 0.35, room.d / 2]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <div className={`room-tag${selected ? ' is-selected' : ''}`} onClick={() => dispatch({ type: 'select', roomId: room.id })}>
          <span>{room.name}</span>
          <small>{room.temperature}°</small>
        </div>
      </Html>
    </group>
  )
}

export function House3D() {
  const { rooms, floorView, dispatch } = useHome()
  const exploded = floorView === 'all'
  const visible = rooms.filter((r) => floorView === 'all' || r.floor === floorView)

  return (
    <Canvas
      shadows
      camera={{ position: [22, 20, 26], fov: 40 }}
      onPointerMissed={() => dispatch({ type: 'select', roomId: null })}
    >
      <color attach="background" args={['#0f1218']} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[15, 25, 10]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <hemisphereLight args={['#bcd3ff', '#1a1d24', 0.4]} />

      {/* centre the 12 × 17 m plot on the origin */}
      <group position={[-6, 0, -6.5]}>
        {visible.map((room) => (
          <RoomMesh key={room.id} room={room} exploded={exploded} />
        ))}
      </group>

      <ContactShadows position={[0, -0.2, 0]} opacity={0.5} scale={40} blur={2.4} far={12} />
      <gridHelper args={[60, 60, '#232833', '#1a1e27']} position={[0, -0.19, 0]} />
      <OrbitControls makeDefault target={[0, floorView === 'all' ? 3 : floorY(floorView, false), 0]} maxPolarAngle={Math.PI / 2.1} />
    </Canvas>
  )
}
