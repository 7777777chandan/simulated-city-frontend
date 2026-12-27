import { SHARED_MATS } from "./palette";

/**
 * Clean Phase 1 architectural pads for the remaining 3 districts (built out in Phase 2).
 */
export function DistrictPlaceholders({ districts = [], onSelect }) {
  const configs = {
    commercial: { pos: [3.9, 0.1, -4.9], color: "#DCE6F0" },
    industrial: { pos: [-3.9, 0.1, 4.9], color: "#E2DED7" },
    green: { pos: [3.9, 0.1, 4.9], color: "#C5DBC0" },
  };

  return (
    <group>
      {districts.map((d) => {
        const cfg = configs[d.id];
        if (!cfg) return null;
        return (
          <group
            key={d.id}
            position={cfg.pos}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(d.id);
            }}
          >
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <boxGeometry args={[6.35, 0.03, 4.35]} />
              <meshStandardMaterial color={d.powerOn ? cfg.color : "#C2C8D0"} roughness={0.9} />
            </mesh>
            {/* Subtle architectural plot outline */}
            <mesh position={[0, 0.05, 0]} material={SHARED_MATS.pavementCurb} receiveShadow>
              <boxGeometry args={[2.2, 0.05, 1.4]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
