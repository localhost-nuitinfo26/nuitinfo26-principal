import { PlaceReady, usePlaceLayout } from './kit'

/** Temporary stand-in while the 2016 room is built. */
export default function Era2016() {
  usePlaceLayout('2016', true, () => ({ walk: { minX: -6, maxX: 6, minZ: -10, maxZ: 2 }, boxes: [], circles: [], interactables: [] }))
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -4]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      <PlaceReady place="2016" />
    </group>
  )
}
