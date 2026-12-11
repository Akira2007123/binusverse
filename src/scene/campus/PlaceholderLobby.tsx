/**
 * Lobby sementara dari bentuk sederhana, dipakai sampai kampus placeholder
 * 5 zona (Week 2) dan model Blender siap. Satuan dalam meter.
 */
export function PlaceholderLobby() {
  return (
    <group>
      {/* Lantai 20 x 20 m */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#d9dee5" />
      </mesh>

      {/* Dinding belakang dan samping, tinggi 4 m */}
      <mesh position={[0, 2, -10]} receiveShadow>
        <boxGeometry args={[20, 4, 0.2]} />
        <meshStandardMaterial color="#f3f4f6" />
      </mesh>
      <mesh position={[-10, 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4, 20]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      <mesh position={[10, 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4, 20]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>

      {/* Meja resepsionis */}
      <mesh position={[0, 0.55, -6]} castShadow receiveShadow>
        <boxGeometry args={[4, 1.1, 1]} />
        <meshStandardMaterial color="#003a6b" />
      </mesh>
      {/* Aksen oranye di meja */}
      <mesh position={[0, 0.95, -5.48]}>
        <boxGeometry args={[4, 0.12, 0.04]} />
        <meshStandardMaterial color="#f7941d" />
      </mesh>

      {/* Pilar */}
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 2, -3]} castShadow receiveShadow>
          <cylinderGeometry args={[0.35, 0.35, 4, 24]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
      ))}
    </group>
  );
}
