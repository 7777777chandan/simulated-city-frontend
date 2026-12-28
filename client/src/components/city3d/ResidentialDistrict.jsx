import { useMemo } from "react";
import {
  createBevelBox,
  createGableRoof,
  createLathe,
  makeBox,
  makeCylinder,
  mergeStaticGeometries,
} from "./geometryHelpers";
import { PALETTE, SHARED_MATS } from "./palette";

const HOUSES = [
  { x: -2.25, z: -1.35, w: 0.92, h: 0.68, d: 0.82, ry: 0, wall: SHARED_MATS.cream, roof: SHARED_MATS.terracotta },
  { x: -0.95, z: -1.35, w: 0.85, h: 0.62, d: 0.86, ry: 0, wall: SHARED_MATS.sageWall, roof: SHARED_MATS.coral },
  { x: -2.25, z: 0.05, w: 0.88, h: 0.64, d: 0.82, ry: Math.PI / 2, wall: SHARED_MATS.warmSand, roof: SHARED_MATS.mustard },
  { x: -0.95, z: 0.05, w: 0.94, h: 0.72, d: 0.84, ry: -Math.PI / 2, wall: SHARED_MATS.pastelBlueWall, roof: SHARED_MATS.slateBlue },
  { x: -2.2, z: 1.35, w: 0.9, h: 0.66, d: 0.84, ry: Math.PI, wall: SHARED_MATS.cream, roof: SHARED_MATS.coral },
];

export function ResidentialDistrict({
  position = [-3.9, 0.1, -4.9],
  power = 55,
  powerOn = true,
  isEvening = false,
  onSelect,
}) {
  const litShare = powerOn ? Math.max(0.2, power / 100) : 0;

  // Merged static fences, bikes, water tower, and garden bases for high performance
  const {
    fenceGeom,
    bikeGeom,
    waterTowerLegGeom,
    waterTowerTankGeom,
    houseBoxGeom,
    roofTerracotta,
    roofCoral,
    roofMustard,
    roofSlate,
  } = useMemo(() => {
    const fences = [];
    const fenceSegments = [
      [-2.75, -0.75, 0.95, 0],
      [-1.45, -0.75, 0.95, 0],
      [-2.75, 0.68, 0.95, 0],
      [-1.45, 0.68, 0.95, 0],
      [-0.35, -1.35, 1.35, Math.PI / 2],
      [-0.35, 0.05, 1.35, Math.PI / 2],
      [0.35, 0.75, 1.3, 0],
      [1.0, 1.4, 1.3, Math.PI / 2],
    ];
    for (const [fx, fz, len, rot] of fenceSegments) {
      fences.push(makeBox(len, 0.14, 0.04, fx, 0.07, fz, rot));
      const posts = 4;
      for (let p = 0; p < posts; p++) {
        const offset = -len / 2 + (p / (posts - 1)) * len;
        const px = rot ? fx : fx + offset;
        const pz = rot ? fz + offset : fz;
        fences.push(makeBox(0.05, 0.2, 0.05, px, 0.1, pz));
      }
    }

    const bikes = [];
    const bikeCoords = [
      [1.55, 0.35, 0.2],
      [1.72, 0.35, 0.1],
      [1.88, 0.35, -0.15],
      [0.45, -0.55, 0],
      [0.62, -0.55, 0.1],
    ];
    bikes.push(makeBox(0.5, 0.04, 0.12, 1.72, 0.02, 0.35));
    bikes.push(makeBox(0.36, 0.04, 0.12, 0.53, 0.02, -0.55));
    for (const [bx, bz, bry] of bikeCoords) {
      bikes.push(makeCylinder(0.055, 0.055, 0.02, 8, bx - 0.05, 0.06, bz, Math.PI / 2, bry));
      bikes.push(makeCylinder(0.055, 0.055, 0.02, 8, bx + 0.05, 0.06, bz, Math.PI / 2, bry));
      bikes.push(makeBox(0.11, 0.05, 0.02, bx, 0.09, bz, bry));
    }

    // Water tower legs + riser pipe
    const wtLegs = [
      makeCylinder(0.035, 0.045, 0.95, 6, 0, 0.48, 0), // central riser
      makeCylinder(0.022, 0.028, 0.96, 6, -0.16, 0.48, -0.16, 0.08, -0.08),
      makeCylinder(0.022, 0.028, 0.96, 6, 0.16, 0.48, -0.16, 0.08, 0.08),
      makeCylinder(0.022, 0.028, 0.96, 6, -0.16, 0.48, 0.16, -0.08, -0.08),
      makeCylinder(0.022, 0.028, 0.96, 6, 0.16, 0.48, 0.16, -0.08, 0.08),
      makeBox(0.32, 0.025, 0.32, 0, 0.55, 0),
    ];

    // Lathed water tower vessel
    const wtTank = createLathe(
      [
        [0.01, 0.88],
        [0.24, 0.94],
        [0.28, 1.08],
        [0.28, 1.28],
        [0.22, 1.38],
        [0.01, 1.48],
      ],
      14
    );

    return {
      fenceGeom: mergeStaticGeometries(fences),
      bikeGeom: mergeStaticGeometries(bikes),
      waterTowerLegGeom: mergeStaticGeometries(wtLegs),
      waterTowerTankGeom: wtTank,
      houseBoxGeom: createBevelBox(1, 1, 1, 0.03),
      roofTerracotta: createGableRoof(0.92, 0.4, 0.82),
      roofCoral: createGableRoof(0.85, 0.38, 0.86),
      roofMustard: createGableRoof(0.88, 0.38, 0.82),
      roofSlate: createGableRoof(0.94, 0.42, 0.84),
    };
  }, []);

  const getRoofGeom = (mat) => {
    if (mat === SHARED_MATS.terracotta) return roofTerracotta;
    if (mat === SHARED_MATS.coral) return roofCoral;
    if (mat === SHARED_MATS.mustard) return roofMustard;
    return roofSlate;
  };

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.("residential");
      }}
    >
      {/* Green garden lawn pad inside the pavement */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[6.35, 0.02, 4.35]} />
        <meshStandardMaterial color={powerOn ? "#BFD3AC" : "#B8BFC7"} roughness={0.92} />
      </mesh>

      {/* Courtyard paths */}
      <mesh position={[-0.2, 0.025, 0]} material={SHARED_MATS.pavementCurb} receiveShadow>
        <boxGeometry args={[0.32, 0.02, 4.2]} />
      </mesh>
      <mesh position={[0.9, 0.025, 0.15]} material={SHARED_MATS.pavementCurb} receiveShadow>
        <boxGeometry args={[4.1, 0.02, 0.3]} />
      </mesh>

      {/* 5 Varied Houses with chimneys, doors, windows & front garden bushes */}
      {HOUSES.map((h, idx) => {
        const isLit = powerOn && (idx + 1) / HOUSES.length <= litShare + 0.15;
        return (
          <group key={idx} position={[h.x, 0.02, h.z]} rotation={[0, h.ry, 0]}>
            {/* Walls */}
            <mesh
              position={[0, h.h / 2, 0]}
              scale={[h.w, h.h, h.d]}
              geometry={houseBoxGeom}
              material={powerOn ? h.wall : SHARED_MATS.pavementCurb}
              castShadow
              receiveShadow
            />
            {/* Pitched roof */}
            <mesh
              position={[0, h.h - 0.02, 0]}
              geometry={getRoofGeom(h.roof)}
              material={powerOn ? h.roof : SHARED_MATS.metalGrey}
              castShadow
            />
            {/* Chimney */}
            <mesh
              position={[h.w * 0.24, h.h + 0.22, -h.d * 0.18]}
              material={SHARED_MATS.brickSoft}
              castShadow
            >
              <boxGeometry args={[0.14, 0.32, 0.14]} />
            </mesh>
            {/* Front Door */}
            <mesh position={[0, 0.19, h.d / 2 + 0.01]} material={h.roof}>
              <boxGeometry args={[0.18, 0.32, 0.03]} />
            </mesh>
            {/* Windows (front & side) */}
            {[-0.25, 0.25].map((wx, wi) => (
              <mesh key={wi} position={[wx, h.h * 0.56, h.d / 2 + 0.01]}>
                <boxGeometry args={[0.16, 0.18, 0.025]} />
                <meshStandardMaterial
                  color={isLit ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
                  emissive={isLit ? "#F59E0B" : "#000000"}
                  emissiveIntensity={isLit ? (isEvening ? 1.05 : 0.45) : 0}
                />
              </mesh>
            ))}
            {/* Garden hedge */}
            <mesh
              position={[0.32, 0.09, h.d / 2 + 0.18]}
              material={powerOn ? SHARED_MATS.leafMid : SHARED_MATS.metalGrey}
              castShadow
            >
              <dodecahedronGeometry args={[0.12, 0]} />
            </mesh>
          </group>
        );
      })}

      {/* 2 Apartment Blocks (North-East side of Residential) */}
      {[
        { x: 0.95, z: -1.25, w: 1.35, h: 1.55, d: 1.05, wall: SHARED_MATS.pastelPeachWall, roof: SHARED_MATS.terracotta },
        { x: 2.35, z: -1.25, w: 1.15, h: 1.95, d: 1.05, wall: SHARED_MATS.warmSand, roof: SHARED_MATS.slateBlue },
      ].map((apt, idx) => (
        <group key={idx} position={[apt.x, 0.02, apt.z]}>
          <mesh
            position={[0, apt.h / 2, 0]}
            scale={[apt.w, apt.h, apt.d]}
            geometry={houseBoxGeom}
            material={powerOn ? apt.wall : SHARED_MATS.pavementCurb}
            castShadow
            receiveShadow
          />
          {/* Roof parapet & water tank */}
          <mesh
            position={[0, apt.h + 0.04, 0]}
            material={powerOn ? apt.roof : SHARED_MATS.metalGrey}
            castShadow
          >
            <boxGeometry args={[apt.w + 0.08, 0.08, apt.d + 0.08]} />
          </mesh>
          <mesh position={[apt.w * 0.25, apt.h + 0.19, -0.15]} material={SHARED_MATS.metalGrey} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.22, 8]} />
          </mesh>
          {/* Balconies */}
          {[0.55, 1.05].map((by, bi) => (
            <mesh key={bi} position={[0, by, apt.d / 2 + 0.06]} material={SHARED_MATS.pavement} castShadow>
              <boxGeometry args={[apt.w * 0.68, 0.07, 0.14]} />
            </mesh>
          ))}
          {/* Window grid */}
          {[0.4, 0.85, 1.3].map((wy, row) => {
            if (wy > apt.h - 0.2) return null;
            return [-0.35, 0, 0.35].map((wx, col) => {
              const lit = powerOn && ((row + col + idx) % 4) / 4 < litShare;
              return (
                <mesh key={`${row}-${col}`} position={[wx, wy, apt.d / 2 + 0.015]}>
                  <boxGeometry args={[0.18, 0.22, 0.02]} />
                  <meshStandardMaterial
                    color={lit ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
                    emissive={lit ? "#F59E0B" : "#000000"}
                    emissiveIntensity={lit ? (isEvening ? 1.0 : 0.45) : 0}
                  />
                </mesh>
              );
            });
          })}
        </group>
      ))}

      {/* School Building (South-East side of Residential) */}
      <group position={[2.05, 0.02, 1.15]}>
        {/* Main school wing */}
        <mesh
          position={[0, 0.45, 0]}
          scale={[1.85, 0.9, 1.05]}
          geometry={houseBoxGeom}
          material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        {/* School pitched roof */}
        <mesh position={[0, 0.94, 0]} material={powerOn ? SHARED_MATS.slateBlue : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[1.95, 0.14, 1.15]} />
        </mesh>
        {/* Central bell tower / gable */}
        <mesh position={[0, 1.18, 0.12]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.52, 0.4, 0.5]} />
        </mesh>
        <mesh position={[0, 1.52, 0.12]} rotation={[0, Math.PI / 4, 0]} material={powerOn ? SHARED_MATS.mustard : SHARED_MATS.metalGrey} castShadow>
          <coneGeometry args={[0.4, 0.35, 4]} />
        </mesh>
        {/* School clock face */}
        <mesh position={[0, 1.2, 0.38]}>
          <cylinderGeometry args={[0.12, 0.12, 0.02, 12]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        {/* Entrance portico */}
        <mesh position={[0, 0.25, 0.6]} material={SHARED_MATS.warmSand} castShadow>
          <boxGeometry args={[0.55, 0.48, 0.22]} />
        </mesh>
        {/* School windows */}
        {[-0.65, -0.35, 0.35, 0.65].map((wx, wi) => (
          <mesh key={wi} position={[wx, 0.52, 0.54]}>
            <boxGeometry args={[0.18, 0.26, 0.02]} />
            <meshStandardMaterial
              color={powerOn && litShare > 0.25 ? PALETTE.windowLitWarm : PALETTE.windowUnlit}
              emissive={powerOn && litShare > 0.25 ? "#F59E0B" : "#000000"}
              emissiveIntensity={powerOn && litShare > 0.25 ? (isEvening ? 0.95 : 0.4) : 0}
            />
          </mesh>
        ))}
        {/* School solar roof panels */}
        {[-0.6, 0.6].map((sx, si) => (
          <mesh key={si} position={[sx, 1.04, -0.18]} rotation={[0.25, 0, 0]} material={SHARED_MATS.slateBlue} castShadow>
            <boxGeometry args={[0.45, 0.03, 0.42]} />
          </mesh>
        ))}
        {/* Flagpole */}
        <mesh position={[-1.08, 0.55, 0.55]} material={SHARED_MATS.metalGrey} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 1.1, 6]} />
        </mesh>
        <mesh position={[-0.95, 0.98, 0.55]} material={SHARED_MATS.coral}>
          <boxGeometry args={[0.24, 0.14, 0.02]} />
        </mesh>
      </group>

      {/* Fire Station (North-East residential corner) */}
      <group position={[2.25, 0.02, -0.3]}>
        <mesh
          position={[0, 0.34, 0]}
          scale={[1.05, 0.68, 0.85]}
          geometry={houseBoxGeom}
          material={powerOn ? SHARED_MATS.cream : SHARED_MATS.pavementCurb}
          castShadow
          receiveShadow
        />
        <mesh position={[0, 0.71, 0]} material={powerOn ? SHARED_MATS.coral : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[1.12, 0.08, 0.92]} />
        </mesh>
        {/* Hose drying tower */}
        <mesh position={[-0.32, 0.88, -0.22]} material={powerOn ? SHARED_MATS.terracotta : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.28, 0.52, 0.28]} />
        </mesh>
        {/* 2 Apparatus bay doors */}
        {[-0.22, 0.22].map((dx, di) => (
          <mesh key={di} position={[dx, 0.22, 0.435]} material={SHARED_MATS.metalDark}>
            <boxGeometry args={[0.3, 0.38, 0.02]} />
          </mesh>
        ))}
        {/* Parked fire engine */}
        <mesh position={[0.22, 0.12, 0.62]} material={powerOn ? SHARED_MATS.playgroundRed : SHARED_MATS.metalGrey} castShadow>
          <boxGeometry args={[0.24, 0.18, 0.36]} />
        </mesh>
      </group>

      {/* Lathed Water Tower */}
      <group position={[-2.72, 0.02, 1.55]}>
        <mesh geometry={waterTowerLegGeom} material={SHARED_MATS.metalGrey} castShadow />
        <mesh
          geometry={waterTowerTankGeom}
          material={powerOn ? SHARED_MATS.slateBlue : SHARED_MATS.pavementCurb}
          castShadow
        />
      </group>

      {/* Playground (between houses and school) */}
      <group position={[0.45, 0.02, 1.15]}>
        {/* Sand/rubber play surface */}
        <mesh position={[0, 0.015, 0]} material={SHARED_MATS.warmSand} receiveShadow>
          <boxGeometry args={[1.1, 0.03, 1.05]} />
        </mesh>
        {/* Slide */}
        <mesh position={[-0.3, 0.25, -0.25]} material={SHARED_MATS.playgroundAmber} castShadow>
          <boxGeometry args={[0.2, 0.48, 0.2]} />
        </mesh>
        <mesh position={[-0.1, 0.2, -0.25]} rotation={[0, 0, -0.55]} material={SHARED_MATS.playgroundBlue} castShadow>
          <boxGeometry args={[0.45, 0.06, 0.18]} />
        </mesh>
        {/* Swing frame */}
        <mesh position={[0.28, 0.3, 0.2]} material={SHARED_MATS.playgroundRed} castShadow>
          <boxGeometry args={[0.46, 0.05, 0.05]} />
        </mesh>
        <mesh position={[0.08, 0.16, 0.2]} material={SHARED_MATS.metalGrey} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.32, 6]} />
        </mesh>
        <mesh position={[0.48, 0.16, 0.2]} material={SHARED_MATS.metalGrey} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.32, 6]} />
        </mesh>
        {/* Seesaw */}
        <mesh position={[-0.2, 0.12, 0.25]} rotation={[0, 0, 0.18]} material={SHARED_MATS.playgroundAmber} castShadow>
          <boxGeometry args={[0.5, 0.04, 0.1]} />
        </mesh>
      </group>

      {/* Garden trees */}
      {[
        [-2.85, -1.7],
        [-0.55, 1.65],
        [2.9, 0.35],
        [-1.55, 1.6],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0.02, tz]}>
          <mesh position={[0, 0.15, 0]} material={SHARED_MATS.trunkWood} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 0.3, 6]} />
          </mesh>
          <mesh
            position={[0, 0.4, 0]}
            material={powerOn ? (i % 2 === 0 ? SHARED_MATS.leafMid : SHARED_MATS.leafLight) : SHARED_MATS.metalGrey}
            castShadow
          >
            <dodecahedronGeometry args={[0.22, 0]} />
          </mesh>
        </group>
      ))}

      {/* Merged Fences & Parked Bikes */}
      <mesh geometry={fenceGeom} material={SHARED_MATS.fenceWood} castShadow />
      <mesh geometry={bikeGeom} material={SHARED_MATS.metalDark} castShadow />
    </group>
  );
}
