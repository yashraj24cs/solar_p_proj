import { useEffect, useMemo } from 'react'
import { CanvasTexture, CatmullRomCurve3, LinearFilter, SRGBColorSpace, Vector3 } from 'three'

export type XYZ = [number, number, number]

export function Block({
  size,
  at = [0, 0, 0],
  color,
  metal = 0.22,
}: {
  size: XYZ
  at?: XYZ
  color: string
  metal?: number
}) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.42} />
    </mesh>
  )
}

export function Cable({ points, radius = 0.055, color }: { points: XYZ[]; radius?: number; color: string }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map((point) => new Vector3(...point))), [points])
  return (
    <mesh>
      <tubeGeometry args={[curve, 36, radius, 8, false]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  )
}

export function Tag({ text, at, width = 1.6, color = '#d9f2ff' }: { text: string; at: XYZ; width?: number; color?: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 100
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas text rendering is unavailable.')
    context.fillStyle = '#112937'
    context.fillRect(0, 0, 512, 100)
    context.strokeStyle = '#7294a4'
    context.lineWidth = 4
    context.strokeRect(2, 2, 508, 96)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = 'bold 48px "Segoe UI", sans-serif'
    context.fillStyle = color
    context.fillText(text, 256, 51, 480)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.minFilter = LinearFilter
    map.generateMipmaps = false
    return map
  }, [color, text])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <sprite position={at} scale={[width, (width * 100) / 512, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  )
}
