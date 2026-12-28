import { useMemo } from "react";
import { createBevelBox, makeBox, mergeStaticGeometries } from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

export function CommercialDistrict({
  position = [3.9, 0.1, -4.9],
  power = 60,
  powerOn = true,
  isEvening = false,
  onSelect,
}) {
  const litShare = powerOn ? Math.max(0.2, power / 100) : 0;

  const { boxGeom, cafeGeom, stallGeom } = useMemo(() => {
    const boxes = createBevelBox(1, 1, 1, 0.03);

    // Outdoor café tables + umbrellas
    const cafes = [];
    const umbrellas = [
      [-1.1, 1.35],
      [-0.55, 1.35],
      [0.0, 1.35],
    ];
    for (const [ux, uz] of umbrellas) {
      cafes.push(makeBox(0.22, 0.04, 0.22, ux, 0.16, uz));
      cafes.push(makeBox(0.03, 0.34, 0.03, ux, 0.18, uz));
    }

    // Market stalls base frames
    const stalls = [];
    for (let i = 0; i < 3; i++) {
      stalls.push(makeBox(0.48, 0.22, 0.34, 1.05 + i * 0.65, 0.11, 1.25));
    }

    return {
      boxGeom: boxes,
      cafeGeom: mergeStaticGeometries(cafes),
      stallGeom: mergeStaticGeometries(stalls),
    };
  }, []);

  const towers = [
    { x: -2.15, z: -1.1, w: 1.05, h: 2.35, d: 1.0, wall: SHARED_MATS.pastelBlueWall, roof: SHARED_MATS.slateBlue },
    { x: -0.85, z: -1.2, w: 1.15, h: 2.95, d: 1.05, wall: SHARED_MATS.cream, roof: SHARED_MATS.terracotta },
    { x: 0.55, z: -1.05, w: 1.0, h: 1.95, d: 0.95, wall: SHARED_MATS.warmSand, roof: SHARED_MATS.coral },
    { x: -2.15, z: 0.35, w: 0.95, h: 1.35, d: 0.9, wall: SHARED_MATS.sageWall, roof: SHARED_MATS.mustard },
  ];

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.("commercial");
      }}
    >
      {/* Stone plaza floor */}
      <mesh position={[0, 0.01, 0]} material={SHARED_MATS.pavementCurb} receiveShadow>
        <boxGeometry args={[6.35, 0.02, 4.35]} />
      </mesh>

      {/* Commercial Towers with window grids & rooftop HVAC units */}
      {towers.map((t, idx) => (
        <group key={idx} position={[t.x, 0.02, t.z]}>
          <mesh
            position={[0, t.h / 2, 0]}
            scale={[t.w, t.h, t.d]}
            geometry={boxGeom}
            material={powerOn ? t.wall : SHARED_MATS.pavementCurb}
            castShadow
            receiveShadow
          />
          {/* Roof cap + HVAC units + tilted solar panels */}
          <mesh position={[0, t.h + 0.03, 0]} material={powerOn ? t.roof : SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[t.w + 0.06, 0.06, t.d + 0.06]} />
          </mesh>
          <mesh position={[-t.w * 0.22, t.h + 0.14, 0.14]} material={SHARED_MATS.metalGrey} castShadow>
            <boxGeometry args={[0.24, 0.16, 0.22]} />
          </mesh>
          <mesh position={[t.w * 0.22, t.h + 0.12, -0.16]} material={SHARED_MATS.metalDark} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.12, 8]} />
          </mesh>
          <mesh position={[0.06, t.h + 0.1, 0.18]} rotation={[0.3, 0, 0]} material={SHARED_MATS.slateBlue} castShadow>
            <boxGeometry args={[t.w * 0.48, 0.025, 0.28]} />
          </mesh>

          {/* Window grids on front face */}
          {[0.45, 0.9, 1.35, 1.8, 2.25].map((wy, row) => {
            if (wy > t.h - 0.2) return null;
            return [-0.28, 0, 0.28].map((wx, col) => {
              const lit = powerOn && ((row + col + idx) % 5) / 5 < litShare;
              return (
                <mesh key={`${row}-${col}`} position={[wx, wy, t.d / 2 + 0.015]}>
                  <boxGeometry args={[0.18, 0.24, 0.02]} />
                  <meshStandardMaterial
                    color={lit ? PALETTE.windowLitCool : PALETTE.glassDay}
                    emissive={lit ? "#60A5FA" : "#000000"}
                    emissiveIntensity={lit ? (isEvening ? 0.95 : 0.45) : 0}
                  />
                </mesh>
              );
            });
          })}
        </group>
      ))}

      {/* Civic Hospital (North-East Commercial) */}
      <group position={[1.95, 0.02, -1.08]}>
        <mesh
          position={[0, 0.62, 0]}
          scale={[1.45, 1.24, 0.98]}
          geometry={boxGeom}
          material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        {/* Roof parapet + Helipad */}
        <mesh position={[0, 1.27, 0]} material={SHARED_MATS.pavement} castShadow>
          <boxGeometry args={[1.5, 0.06, 1.04]} />
        </mesh>
        <mesh position={[0.32, 1.31, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SHARED_MATS.metalDark}>
          <circleGeometry args={[0.26, 14]} />
        </mesh>
        {/* Ambulance canopy */}
        <mesh position={[-0.45, 0.36, 0.62]} material={SHARED_MATS.slateBlue} castShadow>
          <boxGeometry args={[0.52, 0.06, 0.34]} />
        </mesh>
        {/* Red Cross emblem */}
        <mesh position={[0, 0.96, 0.5]} material={SHARED_MATS.playgroundRed}>
          <boxGeometry args={[0.28, 0.09, 0.025]} />
        </mesh>
        <mesh position={[0, 0.96, 0.5]} material={SHARED_MATS.playgroundRed}>
          <boxGeometry args={[0.09, 0.28, 0.025]} />
        </mesh>
      </group>

      {/* Shop with awning & sign */}
      {[{ x: 1.95, z: 0.18, awning: SHARED_MATS.slateBlue, signColor: "#38BDF8" }].map((shop, si) => {
        const lit = powerOn && litShare > 0.2;
        return (
          <group key={si} position={[shop.x, 0.02, shop.z]}>
            <mesh position={[0, 0.42, 0]} scale={[1.35, 0.84, 0.9]} geometry={boxGeom} material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb} castShadow />
            {/* Awning */}
            <mesh position={[0, 0.42, 0.54]} rotation={[0.32, 0, 0]} material={powerOn ? shop.awning : SHARED_MATS.metalGrey} castShadow>
              <boxGeometry args={[1.25, 0.05, 0.34]} />
            </mesh>
            {/* Shopfront sign */}
            <mesh position={[0, 0.68, 0.47]}>
              <boxGeometry args={[0.75, 0.16, 0.04]} />
              <meshStandardMaterial
                color={lit ? shop.signColor : "#64748B"}
                emissive={lit ? shop.signColor : "#000000"}
                emissiveIntensity={lit ? (isEvening ? 0.9 : 0.4) : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Clock Tower in central commercial plaza */}
      <group position={[0.45, 0.02, 0.25]}>
        <mesh position={[0, 1.05, 0]} scale={[0.58, 2.1, 0.58]} geometry={boxGeom} material={powerOn ? SHARED_MATS.warmSand : SHARED_MATS.pavementCurb} castShadow />
        <mesh position={[0, 2.35, 0]} rotation={[0, Math.PI / 4, 0]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
          <coneGeometry args={[0.48, 0.55, 4]} />
        </mesh>
        {/* Clock face */}
        <mesh position={[0, 1.75, 0.31]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.03, 12]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={powerOn && isEvening ? "#FDE68A" : "#000000"}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      {/* Market Stalls with striped canopies */}
      <mesh geometry={stallGeom} material={SHARED_MATS.warmSand} castShadow />
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[1.05 + i * 0.65, 0.36, 1.25]}
          material={powerOn ? (i % 2 === 0 ? SHARED_MATS.coral : SHARED_MATS.mustard) : SHARED_MATS.metalGrey}
          castShadow
        >
          <boxGeometry args={[0.54, 0.08, 0.42]} />
        </mesh>
      ))}

      {/* Café tables & umbrellas */}
      <mesh geometry={cafeGeom} material={SHARED_MATS.cream} castShadow />
      {[-1.1, -0.55, 0.0].map((ux, i) => (
        <mesh
          key={i}
          position={[ux, 0.42, 1.35]}
          material={powerOn ? (i === 1 ? SHARED_MATS.slateBlue : SHARED_MATS.terracotta) : SHARED_MATS.metalGrey}
          castShadow
        >
          <coneGeometry args={[0.26, 0.14, 6]} />
        </mesh>
      ))}
    </group>
  );
}
