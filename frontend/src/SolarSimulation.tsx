import type { ReactNode } from 'react'
import { Block, Cable, Tag, type XYZ } from './simulation/Geometry'
import { pick } from './simulation/Stage'
import Stage from './simulation/Stage'
import type { SolarEvidenceId, SolarPart, SolarShade } from './solarTypes'
import './solar.css'

const probePoints: { id: SolarEvidenceId; label: string; at: XYZ }[] = [
  { id: 'irradiance', label: 'SUN · W/m²', at: [-2.2, 1.65, -1.05] },
  { id: 'open-voltage', label: 'V · PANEL', at: [0.2, 1.55, -1.35] },
  { id: 'load-current', label: 'I · LOAD', at: [2.4, 0.82, 0.7] },
  { id: 'junction', label: 'J · BOX', at: [-0.95, 0.8, 1.05] },
]

export default function SolarSimulation({
  title,
  hint,
  tilt = 30,
  irradiance = 800,
  shade = 'none',
  exploded = false,
  power = 0,
  selected,
  isolated = false,
  active,
  reading = '',
  links = [true, true],
  tools,
  onSelect,
  onWire,
  onProbe,
}: {
  title: string
  hint: string
  tilt?: number
  irradiance?: number
  shade?: SolarShade
  exploded?: boolean
  power?: number
  selected?: SolarPart
  isolated?: boolean
  active?: SolarEvidenceId | null
  reading?: string
  links?: [boolean, boolean]
  tools?: ReactNode
  onSelect?: (part: SolarPart) => void
  onWire?: (wire: number) => void
  onProbe?: (probe: SolarEvidenceId) => void
}) {
  const radians = (tilt * Math.PI) / 180
  const shadeOpacity = shade === 'full' ? 0.66 : shade === 'partial' ? 0.32 : 0
  const wireColor = (index: number) => (links[index] ? (index ? '#65bde0' : '#e99069') : '#746d69')
  return (
    <Stage title={title} hint={hint} tools={tools}>
      <Block size={[6.8, 0.16, 4.1]} at={[0, 0.04, 0]} color="#294758" />
      <group position={[0, 0.99, 0]} rotation-x={-radians}>
        <Block size={[4.2, 0.13, 2.85]} color="#aebbc0" />
        <Block size={[3.92, 0.1, 2.57]} at={[0, 0.09, 0]} color="#162c43" />
        {[-1.95, 1.95].map((x) => (
          <Block key={`frame-x-${x}`} size={[0.12, 0.18, 2.78]} at={[x, 0.11, 0]} color="#bcc8ca" />
        ))}
        {[-1.31, 1.31].map((z) => (
          <Block key={`frame-z-${z}`} size={[4.0, 0.18, 0.12]} at={[0, 0.11, z]} color="#c6d0d0" />
        ))}
        <group position-y={exploded ? 0.38 : 0}>
          {Array.from({ length: 4 }, (_, row) =>
            Array.from({ length: 6 }, (_, col) => (
              <group
                key={`${row}-${col}`}
                position={[-1.61 + col * 0.64, 0.17, -0.96 + row * 0.64]}
                onClick={onSelect ? (e) => pick(e, () => onSelect('cells')) : undefined}
              >
                <Block
                  size={[0.58, 0.035, 0.57]}
                  color={selected === 'cells' ? '#3d92ad' : row % 2 ? '#245274' : '#1d4568'}
                  metal={0.3}
                />
                <Block size={[0.012, 0.008, 0.55]} at={[0, 0.023, 0]} color="#87b8c2" metal={0.55} />
                <Block size={[0.56, 0.008, 0.012]} at={[0, 0.024, 0]} color="#87b8c2" metal={0.55} />
              </group>
            )),
          )}
        </group>
        <mesh position-y={exploded ? 0.84 : 0.24}>
          <boxGeometry args={[3.9, 0.035, 2.55]} />
          <meshStandardMaterial color="#c2e9ee" transparent opacity={0.16} roughness={0.16} />
        </mesh>
        {shadeOpacity > 0 && (
          <mesh position={shade === 'full' ? [0, 0.22, 0] : [-0.95, 0.22, 0]}>
            <boxGeometry args={[shade === 'full' ? 3.8 : 1.9, 0.035, 2.45]} />
            <meshStandardMaterial color="#111720" transparent opacity={shadeOpacity} />
          </mesh>
        )}
        <Block
          size={[0.78, 0.24, 0.46]}
          at={[0.1, -0.2 + (exploded ? -0.15 : 0), 1.42]}
          color={selected === 'junction' ? '#e6b778' : '#d19a5a'}
        />
        {onSelect && (
          <group onClick={(e) => pick(e, () => onSelect('frame'))}>
            <Tag text={selected === 'frame' ? 'FRAME · SELECTED' : 'ALUMINUM FRAME'} at={[0, 0.35, -1.48]} width={1.7} />
          </group>
        )}
        {onSelect && (
          <group position={[0.1, -0.18, 1.42]} onClick={(e) => pick(e, () => onSelect('junction'))}>
            <Tag text="JUNCTION BOX" at={[0, 0.25, 0.35]} width={1.25} />
          </group>
        )}
      </group>
      <Block size={[0.22, 0.86, 0.22]} at={[0, 0.47, 0.25]} color="#889b9f" />
      <Block size={[2.6, 0.11, 0.16]} at={[0, 0.17, 0.25]} color="#899b9e" />
      <group onClick={onSelect ? (e) => pick(e, () => onSelect('stand')) : undefined}>
        <Block size={[0.25, 0.83, 0.18]} at={[-1.04, 0.48, 0.7]} color={selected === 'stand' ? '#d7ad72' : '#73898f'} />
        <Block size={[0.25, 0.83, 0.18]} at={[1.04, 0.48, 0.7]} color="#73898f" />
        {onSelect && <Tag text="MOUNTING STAND" at={[1.35, 0.91, 0.82]} width={1.65} />}
      </group>
      <mesh position={[-3.0, 3.05, -1.3]}>
        <sphereGeometry args={[0.42, 24, 18]} />
        <meshStandardMaterial color="#ffd16d" emissive="#ffab31" emissiveIntensity={1.2} />
      </mesh>
      {[-1, 0, 1].map((z) => (
        <Cable
          key={z}
          points={[
            [-2.8, 2.82, -1.3 + z * 0.22],
            [-2.35, 2.18, -1.0 + z * 0.25],
            [-1.65, 1.45, -0.6 + z * 0.35],
          ]}
          radius={0.025}
          color="#f4c66b"
        />
      ))}
      <Tag text={`${irradiance} W/m²  ·  ${tilt}°`} at={[-2.35, 1.2, -1.72]} width={1.55} color="#ffe1a0" />
      <Cable
        points={[[-0.2, 0.83, 1.17], [0.35, 0.64, 1.35], [1.35, 0.5, 1.3], [2.05, 0.47, 0.9]]}
        color={wireColor(0)}
      />
      <Cable
        points={[[0.35, 0.71, 1.36], [1.0, 0.43, 1.52], [2.15, 0.38, 1.0]]}
        color={wireColor(1)}
      />
      {onWire && (
        <>
          <group onClick={(e) => pick(e, () => onWire(0))}>
            <Tag text={`+ LEAD · ${links[0] ? 'CONNECTED' : 'OPEN'}`} at={[0.8, 0.95, 1.58]} width={1.5} />
          </group>
          <group onClick={(e) => pick(e, () => onWire(1))}>
            <Tag text={`− RETURN · ${links[1] ? 'CONNECTED' : 'OPEN'}`} at={[2.05, 0.72, 1.45]} width={1.65} />
          </group>
        </>
      )}
      <Block size={[0.9, 0.53, 0.72]} at={[2.26, 0.34, 0.45]} color="#5c6e71" />
      <Block size={[0.64, 0.08, 0.05]} at={[2.26, 0.52, 0.83]} color="#14242a" />
      <Tag text={power.toFixed(1) + ' W'} at={[2.27, 0.73, 0.88]} width={1.05} color="#a7ffd2" />
      {onProbe &&
        probePoints.map((point) => (
          <group
            key={point.id}
            position={point.at}
            onClick={(e) => pick(e, () => onProbe(point.id))}
          >
            <mesh rotation-x={-Math.PI / 2}>
              <torusGeometry args={[0.15, 0.045, 8, 20]} />
              <meshStandardMaterial color={active === point.id ? '#86f7bd' : isolated ? '#e7b778' : '#75909a'} />
            </mesh>
            <Tag text={point.label} at={[0, 0.19, 0.12]} width={1.2} color={active === point.id ? '#9effca' : '#ffdda2'} />
          </group>
        ))}
      {onProbe && <Tag text={reading || (isolated ? 'POWER ISOLATED' : 'SELECT TEST POINT')} at={[2.2, 1.42, 0.95]} width={1.7} />}
    </Stage>
  )
}
