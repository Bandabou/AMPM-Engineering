import { Fragment, useId, type ReactNode } from "react";
import {
  LAYER_HEIGHT,
  LayerScene,
  circle,
  gearOutline,
  honeycombCells,
  project,
  rotate,
  roundedRect,
  type Body,
  type Layer,
  type Loop,
  type Point,
} from "./printed-part";

// PLACEHOLDER IMAGERY: the five service steps on the homepage, from first idea to finished part.
//   01 a 20-tooth gear arrives as the customer's sketch;  02 it is designed and its mesh repaired;
//   03 a bracket that would need supports standing up is rotated onto its back, where it prints without them;
//   04 the gear is printed, alongside a small pinion;
//   05 a separate, simpler part shows finishing: a raw printed dome being sanded, next to the same dome painted.
// Dimension figures and settings are illustrative, not the spec of a real AMPM part.

type DrawingProps = { label: string; className?: string };

const ACCENT = "var(--color-accent)";
const INK = "var(--color-ink)";
const MONO = "var(--font-geist-mono)";

function pathOf(points: Point[], close = false) {
  const d = points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
  return `M${d}${close ? "Z" : ""}`;
}

function outlineAt(loop: Loop, z: number, close = true) {
  return pathOf(loop.map((point) => project(point, z)), close);
}

function ConsultDrawing({ label, className }: DrawingProps) {
  // The customer's file on the table: a sketch of the part under a magnifier, with our advice ticked off beside it.
  const sheenId = `${useId().replace(/[^a-zA-Z0-9]/g, "")}-sheen`;
  const sheetLayers = 3;
  const sheetTop = sheetLayers * LAYER_HEIGHT;
  const on = (point: Point) => project(point, sheetTop);
  const line = (from: Point, to: Point) => pathOf([on(from), on(to)]);

  const sketchAt: Point = [-175, -20];
  const shift = (loop: Loop): Loop => loop.map(([x, y]) => [x + sketchAt[0], y + sketchAt[1]] as const);
  const sketch = [shift(gearOutline(20, 145, 168)), shift(circle(46, 0, 0, 40))];
  const rows = [-190, -40, 110];

  const lensLayers = 5;
  const lensZ = 30;
  const lensRadius = 150;
  const reach = lensRadius + 22 + 96;
  const handleAt: Point = [sketchAt[0] - reach * Math.SQRT1_2, sketchAt[1] + reach * Math.SQRT1_2];
  const lensTop = (lensZ + lensLayers) * LAYER_HEIGHT;

  const marks = (
    <>
      <g fill="none" stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d={sketch.map((loop) => pathOf(loop.map(on), true)).join("")} strokeWidth="3.5" strokeOpacity="0.8" />
        <g strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="28 7 5 7">
          <path d={line([sketchAt[0] - 215, sketchAt[1]], [sketchAt[0] + 215, sketchAt[1]])} />
          <path d={line([sketchAt[0], sketchAt[1] - 215], [sketchAt[0], sketchAt[1] + 215])} />
        </g>
        {rows.map((y) => (
          <g key={y} strokeWidth="7" strokeOpacity="0.2">
            <path d={line([190, y - 14], [360, y - 14])} />
            <path d={line([190, y + 18], [300, y + 18])} />
          </g>
        ))}
      </g>
      {rows.map((y) => (
        <path
          key={y}
          d={pathOf([on([104, y - 2]), on([126, y + 22]), on([160, y - 30])])}
          fill="none"
          stroke={ACCENT}
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <text
        textAnchor="middle"
        fill={INK}
        fillOpacity="0.5"
        fontFamily={MONO}
        fontSize="30"
        transform={`matrix(0.866 0.5 -0.866 0.5 ${on([sketchAt[0], 232]).join(" ")})`}
      >
        YOUR_PART.STL
      </text>
      {/* The magnifier's shadow on the sheet. */}
      <path d={pathOf(shift(circle(lensRadius + 14)).map(on), true)} fill="black" fillOpacity="0.07" />
    </>
  );

  return (
    <LayerScene
      bodies={[
        { layers: [{ loops: [roundedRect(860, 600, 14)], count: sheetLayers }], tone: "light", smooth: true },
        {
          layers: [{ loops: [rotate(roundedRect(190, 46, 22), (Math.PI * 3) / 4)], count: lensLayers }],
          tone: "graphite",
          at: handleAt,
          z: lensZ,
          smooth: true,
          before: marks,
        },
        {
          layers: [{ loops: [circle(lensRadius + 22), circle(lensRadius)], count: lensLayers }],
          tone: "graphite",
          at: sketchAt,
          z: lensZ,
          smooth: true,
        },
      ]}
      label={label}
      className={className}
    >
      <defs>
        <radialGradient id={sheenId} cx="0.32" cy="0.3" r="0.8">
          <stop offset="0" stopColor="white" stopOpacity="0.75" />
          <stop offset="1" stopColor="white" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      <path
        d={pathOf(circle(lensRadius).map(([x, y]) => project([x + sketchAt[0], y + sketchAt[1]], lensTop)), true)}
        fill={`url(#${sheenId})`}
      />
    </LayerScene>
  );
}

function Arrow({ tip, towards }: { tip: Point; towards: Point }) {
  const angle = Math.atan2(towards[1] - tip[1], towards[0] - tip[0]);
  const wing = (spread: number): Point => [
    tip[0] + Math.cos(angle + spread) * 28,
    tip[1] + Math.sin(angle + spread) * 28,
  ];
  return <path d={pathOf([tip, wing(0.28), wing(-0.28)], true)} fill={ACCENT} />;
}

function DesignDrawing({ label, className }: DrawingProps) {
  const tip = 356;
  const body = 80;
  const hubTop = 144;
  const gear = gearOutline(20, 306, tip);
  const hub = circle(132);
  const bore = circle(72);
  const pockets = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return circle(44, Math.cos(a) * 200, Math.sin(a) * 200, 40);
  });

  // The file's triangle mesh around the rim, with the faces we repaired picked out.
  const segments = 40;
  const [inner, outer] = [254, 300];
  const at = (r: number, i: number): Point => {
    const a = (i / segments) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const mesh: Point[][] = Array.from({ length: segments }, (_, i) => [
    [at(inner, i), at(outer, i), at(outer, i + 1)],
    [at(inner, i), at(outer, i + 1), at(inner, i + 1)],
  ]).flat();
  const isRepaired = (face: number) => face < 4;
  const repairedAt = project(at((inner + outer) / 2, 1), body);
  const badge: Point = [repairedAt[0] + 235, repairedAt[1] + 70];

  const gridLines = Array.from({ length: 11 }, (_, i) => -420 + i * 84);
  const dimensionY = tip + 64;
  const dimStart = project([-tip, dimensionY]);
  const dimEnd = project([tip, dimensionY]);

  // Where the hub's side walls meet the silhouette, seen from this angle.
  const hubEdge = 132 * Math.SQRT1_2;

  return (
    <LayerScene
      bodies={[]}
      bounds={[
        project([-420, -420]),
        project([420, 420]),
        project([420, -420]),
        project([-420, 420]),
        project([0, 0], hubTop + 60),
        project([-tip, dimensionY + 60]),
        project([tip, dimensionY + 60]),
        [badge[0] + 40, badge[1] + 40],
      ]}
      label={label}
      className={className}
    >
      <g stroke={INK} strokeOpacity="0.07" strokeWidth="1.5">
        {gridLines.map((at) => (
          <g key={at}>
            <path d={pathOf([project([at, -420]), project([at, 420])])} />
            <path d={pathOf([project([-420, at]), project([420, at])])} />
          </g>
        ))}
      </g>

      <g fill="none" stroke={INK} strokeLinejoin="round">
        <path d={outlineAt(gear, 0)} strokeOpacity="0.32" strokeWidth="2" strokeDasharray="10 8" />
        <g strokeOpacity="0.16" strokeWidth="1.5">
          {gear.map((point, index) => (
            <path key={index} d={pathOf([project(point), project(point, body)])} />
          ))}
        </g>
        <path
          d={[outlineAt(gear, body), ...pockets.map((p) => outlineAt(p, body))].join("")}
          fill="white"
          fillOpacity="0.72"
          fillRule="evenodd"
          strokeWidth="3.5"
        />
        <path d={outlineAt(hub, body)} strokeWidth="3" />
        <path
          d={[
            pathOf([project([hubEdge, -hubEdge], body), project([hubEdge, -hubEdge], hubTop)]),
            pathOf([project([-hubEdge, hubEdge], body), project([-hubEdge, hubEdge], hubTop)]),
          ].join("")}
          strokeWidth="3"
        />
        <path
          d={[outlineAt(hub, hubTop), outlineAt(bore, hubTop)].join("")}
          fill="white"
          fillOpacity="0.85"
          fillRule="evenodd"
          strokeWidth="3.5"
        />
      </g>

      {/* File repair: the mesh, with the repaired faces filled and ticked off. */}
      <g strokeLinejoin="round">
        {mesh.map((triangle, face) => (
          <path
            key={face}
            d={pathOf(triangle.map((point) => project(point, body)), true)}
            fill={ACCENT}
            fillOpacity={isRepaired(face) ? 0.5 : 0}
            stroke={isRepaired(face) ? ACCENT : INK}
            strokeOpacity={isRepaired(face) ? 1 : 0.22}
            strokeWidth={isRepaired(face) ? 2 : 1.2}
          />
        ))}
      </g>
      <path d={pathOf([repairedAt, badge])} fill="none" stroke={ACCENT} strokeWidth="3" />
      <circle cx={badge[0]} cy={badge[1]} r="30" fill={ACCENT} />
      <path
        d={pathOf([[badge[0] - 13, badge[1] + 1], [badge[0] - 3, badge[1] + 11], [badge[0] + 14, badge[1] - 10]])}
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <g fill="none" stroke={INK} strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="28 7 5 7">
        <path d={pathOf([project([-tip - 44, 0], hubTop), project([tip + 44, 0], hubTop)])} />
        <path d={pathOf([project([0, -tip - 44], hubTop), project([0, tip + 44], hubTop)])} />
      </g>

      <g fill="none" stroke={ACCENT} strokeWidth="3">
        <path d={pathOf([project([-tip, 18]), project([-tip, dimensionY + 16])])} />
        <path d={pathOf([project([tip, 18]), project([tip, dimensionY + 16])])} />
        <path d={pathOf([dimStart, dimEnd])} />
      </g>
      <Arrow tip={dimStart} towards={dimEnd} />
      <Arrow tip={dimEnd} towards={dimStart} />

      <g fill={INK} fontFamily={MONO} fontSize="40">
        {/* Laid flat on the ground plane, like a dimension on an isometric drawing. */}
        <text
          textAnchor="middle"
          transform={`matrix(0.866 0.5 -0.866 0.5 ${project([0, dimensionY + 46]).join(" ")})`}
        >
          Ø 120
        </text>
      </g>
    </LayerScene>
  );
}

// A mounting bracket: a base flange, an upright wall at the back and a shelf reaching forward from its top,
// with one hole in the shelf. Shown twice in step 03, at the same size: standing as designed, then on its back.
// Plan sizes are in drawing units; heights in layers (LAYER_HEIGHT units each).
const BRACKET = {
  width: 372,
  depth: 264, // the flange, front to back
  wall: 32, // the back wall's thickness
  flangeLayers: 10,
  wallLayers: 24, // above the flange
  shelfLayers: 10,
  shelf: { width: 204, depth: 156, centre: [0, -54] as Point },
  holeRadius: 17,
};

function uprightBracket(at: Point, z: number, opacity: number): Body[] {
  const { width, depth, wall, flangeLayers, wallLayers, shelfLayers, shelf, holeRadius } = BRACKET;
  const tone = "graphite";
  return [
    { layers: [{ loops: [roundedRect(width, depth, 14)], count: flangeLayers }], tone, at, z, opacity },
    {
      layers: [{ loops: [roundedRect(width, wall, 4, 0, -depth / 2 + wall / 2)], count: wallLayers }],
      tone,
      at,
      z: z + flangeLayers,
      opacity,
    },
    {
      layers: [
        {
          loops: [
            roundedRect(shelf.width, shelf.depth, 6, ...shelf.centre),
            circle(holeRadius, ...shelf.centre, 32),
          ],
          count: shelfLayers,
        },
      ],
      tone,
      at,
      z: z + flangeLayers + wallLayers - shelfLayers,
      opacity,
    },
  ];
}

const box = (x0: number, x1: number, y0: number, y1: number): Loop => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

// The same bracket turned 90° onto its back wall. Its height as designed becomes its depth on the plate, and its
// depth becomes its height: flange and shelf now stand up as walls, so nothing hangs in mid-air.
const LYING = (() => {
  const { depth, wall, flangeLayers, wallLayers, shelf } = BRACKET;
  const halfDepth = ((flangeLayers + wallLayers) * LAYER_HEIGHT) / 2;
  const shelfFront = shelf.centre[1] + shelf.depth / 2;
  return {
    halfDepth,
    thickness: flangeLayers * LAYER_HEIGHT, // flange and shelf, now upright fins (equal thickness)
    slabLayers: Math.round(wall / LAYER_HEIGHT), // the back wall, now lying flat
    flangeLayers: depth / LAYER_HEIGHT, // the flange's depth, now its height
    shelfLayers: (shelfFront + depth / 2) / LAYER_HEIGHT, // the shelf's depth, now its height
    holeHeight: shelf.centre[1] + depth / 2, // the shelf hole now runs sideways through the shelf fin
    // The cut-away at the top right of the tall flange fin, where the infill shows.
    cut: { x: BRACKET.width / 2 - 80, layer: depth / LAYER_HEIGHT - 15 },
  };
})();

function lyingBracket(at: Point, z: number, beforeShelf: ReactNode): Body[] {
  const { halfDepth: d, thickness: t, slabLayers, cut } = LYING;
  const half = BRACKET.width / 2;
  const shelfHalf = BRACKET.shelf.width / 2;
  const tone = "graphite";

  // The shelf fin, a layer at a time where the hole cuts through it.
  const shelfFin: Layer[] = [];
  for (let i = slabLayers; i < LYING.shelfLayers; i++) {
    const middle = (i + 0.5) * LAYER_HEIGHT;
    const r = BRACKET.holeRadius;
    const gap = Math.sqrt(Math.max(0, r * r - (middle - LYING.holeHeight) ** 2));
    const loops = gap > 0 ? [box(-shelfHalf, -gap, d - t, d), box(gap, shelfHalf, d - t, d)] : [box(-shelfHalf, shelfHalf, d - t, d)];
    const previous = shelfFin.at(-1);
    if (previous && previous.loops.length === loops.length && JSON.stringify(previous.loops) === JSON.stringify(loops)) {
      previous.count++;
    } else shelfFin.push({ loops, count: 1, hiddenTop: true });
  }
  shelfFin[shelfFin.length - 1].hiddenTop = false;

  return [
    { layers: [{ loops: [box(-half, half, -d, d)], count: slabLayers }], tone, at, z },
    {
      layers: [
        // hiddenTop: the floor of the cut-away is drawn over, with the infill showing.
        { loops: [box(-half, half, -d, -d + t)], count: cut.layer - slabLayers, hiddenTop: true },
        { loops: [box(-half, cut.x, -d, -d + t)], count: LYING.flangeLayers - cut.layer },
      ],
      tone,
      at,
      z: z + slabLayers,
    },
    { layers: shelfFin, tone, at, z: z + slabLayers, before: beforeShelf },
  ];
}

function PrepareDrawing({ label, className }: DrawingProps) {
  // Upright as designed (left, faded), the shelf hangs in mid-air and would need supports.
  // Rotated 90° onto its back (right), every wall rises straight from the plate: no supports.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bed = 6;
  const bedTop = bed * LAYER_HEIGHT;
  const ghostAt: Point = [-360, 0];
  const mainAt: Point = [340, 0];
  const { halfDepth: d, thickness: t, cut } = LYING;
  const half = BRACKET.width / 2;
  const at3 = (x: number, y: number, z: number) => project([mainAt[0] + x, mainAt[1] + y], bedTop + z);

  // Layer lines, drawn a little stronger on the tall face, every third layer (they are 0.2 mm each, far finer).
  const faceY = -d + t;
  const lines = Array.from({ length: Math.floor((LYING.flangeLayers - LYING.slabLayers) / 3) }, (_, k) => {
    const z = (LYING.slabLayers + (k + 1) * 3) * LAYER_HEIGHT;
    const right = z > cut.layer * LAYER_HEIGHT ? cut.x : half;
    return pathOf([at3(-half, faceY, z), at3(right, faceY, z)]);
  }).join("");
  const faceLines = (
    <path d={lines} fill="none" stroke="white" strokeOpacity="0.22" strokeWidth="1.6" />
  );

  const bodies: Body[] = [
    { layers: [{ loops: [roundedRect(1240, 400, 20, -10, 0)], count: bed }], tone: "light", smooth: true },
    ...uprightBracket(ghostAt, bed, 0.4),
    ...lyingBracket(mainAt, bed, faceLines),
  ];

  // The overhang on the faded part: the open space under the shelf, hatched.
  const { shelf, flangeLayers, wallLayers, shelfLayers, depth, wall } = BRACKET;
  const [gx, gy] = ghostAt;
  const front = gy + shelf.centre[1] + shelf.depth / 2;
  const back = gy - depth / 2 + wall;
  const [leftX, rightX] = [gx - shelf.width / 2, gx + shelf.width / 2];
  const [low, high] = [(bed + flangeLayers) * LAYER_HEIGHT, (bed + flangeLayers + wallLayers - shelfLayers) * LAYER_HEIGHT];
  const overhang = [
    pathOf([project([leftX, front], low), project([rightX, front], low), project([rightX, front], high), project([leftX, front], high)], true),
    pathOf([project([rightX, front], low), project([rightX, back], low), project([rightX, back], high), project([rightX, front], high)], true),
  ].join("");
  const needsPoint = project([gx - 30, front], (low + high) / 2);
  const needsTo: Point = [needsPoint[0] - 120, needsPoint[1] - 200];

  // The hole, running sideways through the upright shelf fin: drawn on its front face.
  const hole = pathOf(
    circle(BRACKET.holeRadius, 0, LYING.holeHeight, 32).map(([hx, hz]) => at3(hx, d, hz)),
    true,
  );

  // The cut-away: its floor and its end face, with honeycomb infill showing inside the wall.
  const top = LYING.flangeLayers * LAYER_HEIGHT;
  const cutZ = cut.layer * LAYER_HEIGHT;
  const cutFloor = pathOf([at3(cut.x, -d, cutZ), at3(half, -d, cutZ), at3(half, faceY, cutZ), at3(cut.x, faceY, cutZ)], true);
  const cutFace = pathOf([at3(cut.x, -d, cutZ), at3(cut.x, faceY, cutZ), at3(cut.x, faceY, top), at3(cut.x, -d, top)], true);
  const infillPoint = at3((cut.x + half) / 2, (-d + faceY) / 2, cutZ);
  const infillTo: Point = [infillPoint[0] + 110, infillPoint[1] - 90];

  // Layer-line callout, from the tall face below the cut-away.
  const layerPoint = at3(half - 50, faceY, cutZ - 70);
  const layerTo: Point = [layerPoint[0] + 150, layerPoint[1] + 40];

  // Rotate 90°: a compact quarter-turn arrow between the two parts.
  const ghostRight = project([gx + half, gy - depth / 2], high);
  const mainLeft = at3(-half, d, LYING.shelfLayers * LAYER_HEIGHT);
  const pivot: Point = [(ghostRight[0] + mainLeft[0]) / 2 + 10, Math.min(ghostRight[1], mainLeft[1]) - 10];
  const radius = 80;
  const turn = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI * (1.12 + (i / 18) * 0.62);
    return [pivot[0] + Math.cos(a) * radius, pivot[1] + Math.sin(a) * radius] as Point;
  });

  // "No supports", just in front of the plate, under the rotated part.
  const okAt = project([mainAt[0] - 40, mainAt[1] + 300]);

  return (
    <LayerScene
      bodies={bodies}
      bounds={[
        [needsTo[0] - 330, needsTo[1] - 60],
        [infillTo[0] + 260, infillTo[1] - 60],
        [layerTo[0] + 320, layerTo[1] + 20],
        [okAt[0] + 300, okAt[1] + 70],
        [pivot[0], pivot[1] - radius - 80],
      ]}
      label={label}
      className={className}
    >
      <defs>
        <pattern id={`${uid}-hatch`} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V18" stroke="#b4543e" strokeWidth="5" />
        </pattern>
        {/* Honeycomb cells, as seen through the cut. */}
        <pattern id={`${uid}-cells`} width="17.3" height="30" patternUnits="userSpaceOnUse">
          {[
            [8.66, 5],
            [0, 20],
            [17.3, 20],
          ].map(([cx, cy]) => (
            <path
              key={`${cx}-${cy}`}
              d={pathOf(Array.from({ length: 6 }, (_, i) => {
                const a = (i * Math.PI) / 3 + Math.PI / 6;
                return [cx + Math.cos(a) * 7.4, cy + Math.sin(a) * 7.4] as Point;
              }), true)}
              fill="#1c1c1f"
            />
          ))}
        </pattern>
      </defs>

      <g opacity="0.75">
        <path d={overhang} fill={`url(#${uid}-hatch)`} />
        <path d={overhang} fill="none" stroke="#b4543e" strokeWidth="2" strokeDasharray="8 6" />
      </g>

      <path d={hole} fill="#151517" stroke="black" strokeOpacity="0.4" strokeWidth="1.5" />
      <g stroke="black" strokeOpacity="0.35" strokeWidth="1.2" strokeLinejoin="round">
        <path d={cutFloor} fill="#77777c" />
        <path d={cutFloor} fill={`url(#${uid}-cells)`} />
        <path d={cutFace} fill="#5c5c61" />
        <path d={cutFace} fill={`url(#${uid}-cells)`} />
      </g>

      <path d={pathOf(turn)} fill="none" stroke={ACCENT} strokeWidth="5" strokeLinecap="round" />
      <Arrow tip={turn[turn.length - 1]} towards={turn[turn.length - 4]} />

      <g fill="none" stroke={ACCENT} strokeWidth="3">
        <path d={pathOf([needsPoint, needsTo, [needsTo[0] - 240, needsTo[1]]])} stroke="#b4543e" />
        <path d={pathOf([infillPoint, infillTo, [infillTo[0] + 230, infillTo[1]]])} />
        <path d={pathOf([layerPoint, layerTo, [layerTo[0] + 300, layerTo[1]]])} />
        <path
          d={pathOf([[okAt[0], okAt[1]], [okAt[0] + 12, okAt[1] + 13], [okAt[0] + 34, okAt[1] - 16]])}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <Arrow tip={infillPoint} towards={infillTo} />
      <Arrow tip={layerPoint} towards={layerTo} />
      <g fill={INK} fontFamily={MONO} fontSize="40">
        <text x={needsTo[0] - 240} y={needsTo[1] - 14}>
          Needs supports
        </text>
        <text x={pivot[0]} y={pivot[1] - radius - 22} textAnchor="middle">
          Rotate 90°
        </text>
        <text x={infillTo[0] + 6} y={infillTo[1] - 14}>
          Infill 20%
        </text>
        <text x={layerTo[0] + 6} y={layerTo[1] - 14}>
          0.2 mm layers
        </text>
        <text x={okAt[0] + 50} y={okAt[1] + 12}>
          No supports
        </text>
      </g>
    </LayerScene>
  );
}

function PrintDrawing({ label, className }: DrawingProps) {
  const baseLayers = 8;
  const bedLayers = 6;
  const onBed = baseLayers + bedLayers;
  const solidLayers = 4;
  const infillLayers = 12;
  const printHeight = (onBed + solidLayers + infillLayers) * LAYER_HEIGHT;

  const gear = gearOutline(20, 215, 250);
  const bore = circle(56);
  const cells = honeycombCells(196, 20, 5).filter((cell) => {
    const [x, y] = cell.reduce<[number, number]>(
      ([sumX, sumY], [px, py]) => [sumX + px / cell.length, sumY + py / cell.length],
      [0, 0],
    );
    return Math.hypot(x, y) > 90;
  });

  const nozzleX = 215;
  const nozzleBase = printHeight / LAYER_HEIGHT;
  const nozzleLength = 12;
  const nozzle: Layer[] = Array.from({ length: nozzleLength }, (_, i) => ({
    loops: [circle(5 + i * 1.7, 0, 0, 24)],
    count: 1,
    hiddenTop: true,
  }));
  const beamZ = 88;
  const carriageZ = beamZ - 10;
  const columnTop = 102;

  const column = (x: number): Body => ({
    layers: [{ loops: [roundedRect(46, 46, 6)], count: columnTop - baseLayers }],
    tone: "graphite",
    at: [x, 0],
    z: baseLayers,
    smooth: true,
  });

  const bodies: Body[] = [
    { layers: [{ loops: [roundedRect(900, 730, 28)], count: baseLayers }], tone: "graphite", smooth: true },
    column(-420),
    {
      layers: [{ loops: [roundedRect(680, 680, 20)], count: bedLayers }],
      tone: "light",
      z: baseLayers,
      smooth: true,
    },
    {
      layers: [
        { loops: [gear, bore], count: solidLayers, hiddenTop: true },
        { loops: [gear, bore, ...cells], count: infillLayers },
      ],
      tone: "graphite",
      z: onBed,
    },
    // Small and detailed next to large: a finished pinion on the same plate.
    {
      layers: [{ loops: [gearOutline(12, 44, 60), circle(17, 0, 0, 24)], count: 10 }],
      tone: "graphite",
      at: [-266, 266],
      z: onBed,
    },
    { layers: nozzle, tone: "graphite", at: [nozzleX, 0], z: nozzleBase, smooth: true },
    {
      layers: [{ loops: [circle(11, 0, 0, 24)], count: carriageZ - nozzleBase - nozzleLength }],
      tone: "graphite",
      at: [nozzleX, 0],
      z: nozzleBase + nozzleLength,
      smooth: true,
    },
    {
      layers: [{ loops: [roundedRect(840, 30, 4)], count: 8 }],
      tone: "graphite",
      z: beamZ,
      smooth: true,
    },
    {
      layers: [{ loops: [roundedRect(92, 72, 10)], count: 24 }],
      tone: "graphite",
      at: [nozzleX, 0],
      z: carriageZ,
      smooth: true,
    },
    column(420),
  ];

  // The bead of plastic going down right now, ending under the nozzle.
  const bead = [...gear.slice(-14), gear[0]].map((point) => project(point, printHeight));

  return (
    <LayerScene bodies={bodies} label={label} className={className}>
      <path d={pathOf(bead)} fill="none" stroke="var(--color-accent-light)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </LayerScene>
  );
}

// Step 05: the same small part twice, raw and finished. A half-dome on a short base ring, with a notch in the ring.
type Vec3 = readonly [number, number, number];

const DOME_FACING = Math.PI / 4; // the notch faces the viewer
const NOTCH = { width: 44, depth: 30 };

// A circle with a rectangular notch cut into it, facing the viewer.
function notchedCircle(r: number): Loop {
  const half = Math.asin(NOTCH.width / 2 / r);
  const n = 96;
  const arc = Array.from({ length: n + 1 }, (_, i): Point => {
    const a = half + (i / n) * (Math.PI * 2 - 2 * half);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const inner = Math.cos(half) * r - NOTCH.depth;
  return rotate([...arc, [inner, -NOTCH.width / 2], [inner, NOTCH.width / 2]], DOME_FACING);
}

// The base ring, then the dome as FDM builds it: one slice per layer, shrinking towards the top.
function domeLayers(radius: number, ringLayers: number): Layer[] {
  const levels = Math.round(radius / LAYER_HEIGHT);
  return [
    { loops: [notchedCircle(radius)], count: ringLayers, hiddenTop: true },
    ...Array.from({ length: levels }, (_, k): Layer => {
      const z = (k + 0.5) * LAYER_HEIGHT;
      // No flat top face: the cap would show as a spot on a dome.
      return { loops: [circle(Math.sqrt(radius * radius - z * z), 0, 0, 72)], count: 1, hiddenTop: true };
    }),
  ];
}

const project3 = ([x, y, z]: Vec3) => project([x, y], z);
const add3 = (...vectors: Vec3[]): Vec3 =>
  vectors.reduce<Vec3>((sum, v) => [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]], [0, 0, 0]);
const scale3 = ([x, y, z]: Vec3, k: number): Vec3 => [x * k, y * k, z * k];
const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Points straight at the viewer in this projection: a face is visible when its normal leans this way.
const TOWARDS_VIEWER: Vec3 = [1, 1, 1];
const LIGHT: Vec3 = [-0.35, 0.45, 0.82];

// A box at any tilt, drawn as its visible faces, each shaded by how much it faces the light.
function TiltedBox({ centre, axes, half, colour, fill }: {
  centre: Vec3;
  axes: readonly [Vec3, Vec3, Vec3];
  half: readonly [number, number, number];
  colour: readonly [number, number, number];
  fill?: string;
}) {
  const faces = ([0, 1, 2] as const).flatMap((i) =>
    ([1, -1] as const).flatMap((sign) => {
      const normal = scale3(axes[i], sign);
      if (dot3(normal, TOWARDS_VIEWER) <= 0) return [];
      const [j, k] = [0, 1, 2].filter((other) => other !== i);
      const corner = (a: number, b: number) =>
        project3(add3(centre, scale3(normal, half[i]), scale3(axes[j], a * half[j]), scale3(axes[k], b * half[k])));
      const light = 0.8 + 0.2 * dot3(normal, LIGHT);
      const shade = `rgb(${colour.map((c) => Math.round(Math.min(255, c * light))).join(" ")})`;
      return [{ d: pathOf([corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)], true), shade, key: `${i}${sign}` }];
    }),
  );
  return (
    <g strokeLinejoin="round">
      {faces.map(({ d, shade, key }) => (
        <Fragment key={key}>
          <path d={d} fill={shade} stroke={shade} strokeWidth="1" />
          {fill && <path d={d} fill={fill} />}
        </Fragment>
      ))}
    </g>
  );
}

function FinishDrawing({ label, className }: DrawingProps) {
  // Printed → sanded → finished. Behind, the raw dome with its layer lines and a sanding block on it, the
  // sanded patch already smooth; in front, the same dome sanded and painted.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const raw = { at: [0, 0] as Point, radius: 170, ringLayers: 6 };
  const done = { at: [-40, 470] as Point, radius: 140, ringLayers: 5 };
  const rawBase = raw.ringLayers * LAYER_HEIGHT;
  const rawCentre: Vec3 = [raw.at[0], raw.at[1], rawBase];
  const onRaw = (azimuth: number, elevation: number, lift = 0): Vec3 => {
    const r = raw.radius + lift;
    return add3(rawCentre, [
      Math.cos(elevation) * Math.cos(azimuth) * r,
      Math.cos(elevation) * Math.sin(azimuth) * r,
      Math.sin(elevation) * r,
    ]);
  };

  // Layer lines on the raw part: the front half of each slice's edge, every other layer.
  const front = (radius: number, z: number, skip?: readonly [number, number]) => {
    const steps = 48;
    const runs: Point[][] = [[]];
    for (let i = 0; i <= steps; i++) {
      const a = DOME_FACING - Math.PI / 2 + (i / steps) * Math.PI;
      if (skip && a > skip[0] && a < skip[1]) {
        if (runs.at(-1)!.length) runs.push([]);
        continue;
      }
      runs.at(-1)!.push(project([raw.at[0] + Math.cos(a) * radius, raw.at[1] + Math.sin(a) * radius], z));
    }
    return runs.filter((run) => run.length > 1).map((run) => pathOf(run)).join("");
  };
  const notchHalf = Math.asin(NOTCH.width / 2 / raw.radius) + 0.02;
  const ringLines = [2, 4].map((layer) =>
    front(raw.radius, layer * LAYER_HEIGHT, [DOME_FACING - notchHalf, DOME_FACING + notchHalf]),
  );
  const domeLines = Array.from({ length: Math.floor(raw.radius / LAYER_HEIGHT / 2) }, (_, k) => {
    const z = (k + 1) * 2 * LAYER_HEIGHT;
    return front(Math.sqrt(Math.max(0, raw.radius ** 2 - (z - LAYER_HEIGHT / 2) ** 2)), rawBase + z);
  });

  // Where the block sits: front-left on the dome, a little below halfway up.
  const azimuth = (Math.PI * 95) / 180;
  const elevation = (Math.PI * 30) / 180;
  const normal: Vec3 = [
    Math.cos(elevation) * Math.cos(azimuth),
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
  ];
  const along: Vec3 = [-Math.sin(azimuth), Math.cos(azimuth), 0];
  const up: Vec3 = [
    -Math.sin(elevation) * Math.cos(azimuth),
    -Math.sin(elevation) * Math.sin(azimuth),
    Math.cos(elevation),
  ];
  const paper = 7;
  const blockThickness = 38;
  const axes = [along, up, normal] as const;

  // The sanded patch: lines faded out around and just below the block.
  const sanded = project3(onRaw(azimuth, elevation - 0.12));

  // Back and forth: two short arcs following the dome, above and below the block, pointing opposite ways.
  const arc = (lat: number, from: number, to: number) =>
    Array.from({ length: 16 }, (_, i) => project3(onRaw(azimuth + from + ((to - from) * i) / 15, lat, 16)));
  const swing = 0.36;
  const forth = arc(elevation + 0.42, -swing, swing);
  const back = arc(elevation - 0.36, swing, -swing);

  // Sanding dust on the floor just in front of the raw part, below the block.
  const dust = (
    [
      [0.0, 196, 7],
      [0.18, 214, 5],
      [-0.16, 206, 6],
      [0.1, 240, 4],
      [-0.06, 230, 5],
      [0.26, 192, 4],
    ] as const
  ).map(([da, r, size]) => {
    const [x, y] = project([raw.at[0] + Math.cos(azimuth + da) * r, raw.at[1] + Math.sin(azimuth + da) * r]);
    return { x, y, size };
  });

  // The finished part's soft top highlight and its sparkle, upper right.
  const doneTop = project(done.at, done.ringLayers * LAYER_HEIGHT + done.radius * 0.78);
  // Upper right of the finished dome, in screen terms: its outline is radius × 1.22 wide on screen.
  const doneFloor = project(done.at);
  const glint: Point = [
    doneFloor[0] + done.radius * 1.22 * 0.62,
    doneFloor[1] - done.ringLayers * LAYER_HEIGHT - done.radius * 0.78,
  ];
  const star = (size: number) =>
    `M${glint[0]} ${glint[1] - size}Q${glint[0]} ${glint[1]} ${glint[0] + size * 0.6} ${glint[1]}` +
    `Q${glint[0]} ${glint[1]} ${glint[0]} ${glint[1] + size}Q${glint[0]} ${glint[1]} ${glint[0] - size * 0.6} ${glint[1]}` +
    `Q${glint[0]} ${glint[1]} ${glint[0]} ${glint[1] - size}Z`;

  const sanding = (
    <>
      <g mask={`url(#${uid}-sanded)`} fill="none" stroke="black" strokeOpacity="0.16" strokeWidth="1.6">
        <path d={[...ringLines, ...domeLines].join("")} />
      </g>
      <ellipse cx={sanded[0]} cy={sanded[1]} rx="78" ry="62" fill="white" opacity="0.35" filter={`url(#${uid}-blur)`} />
      <TiltedBox
        centre={onRaw(azimuth, elevation, paper / 2)}
        axes={axes}
        half={[54, 31, paper / 2]}
        colour={[0xd9, 0xd1, 0xc3]}
        fill={`url(#${uid}-grit)`}
      />
      <TiltedBox
        centre={onRaw(azimuth, elevation, paper + blockThickness / 2)}
        axes={axes}
        half={[50, 27, blockThickness / 2]}
        colour={[0xf6, 0xf6, 0xf7]}
      />
      <g fill="none" stroke={ACCENT} strokeWidth="3" strokeLinecap="round">
        <path d={pathOf(forth)} />
        <path d={pathOf(back)} />
      </g>
      <Arrow tip={forth[forth.length - 1]} towards={forth[forth.length - 4]} />
      <Arrow tip={back[back.length - 1]} towards={back[back.length - 4]} />
      <g fill="#ece8df">
        {dust.map(({ x, y, size }) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={size} ry={size * 0.6} />
        ))}
      </g>
    </>
  );

  return (
    <LayerScene
      bodies={[
        { layers: domeLayers(raw.radius, raw.ringLayers), tone: "light", at: raw.at, smooth: true, shadeBands: 48 },
        {
          layers: domeLayers(done.radius, done.ringLayers),
          tone: "blue",
          at: done.at,
          smooth: true,
          shadeBands: 48,
          before: sanding,
        },
      ]}
      bounds={[project3(onRaw(azimuth, elevation + 0.5, 40)), [glint[0] + 40, glint[1] - 40]]}
      label={label}
      className={className}
    >
      <defs>
        <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <mask id={`${uid}-sanded`} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000">
          <rect x="-2000" y="-2000" width="4000" height="4000" fill="white" />
          <ellipse cx={sanded[0]} cy={sanded[1]} rx="80" ry="66" fill="black" filter={`url(#${uid}-blur)`} />
        </mask>
        <pattern id={`${uid}-grit`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.9" fill="#8f8677" />
          <circle cx="5" cy="4.5" r="0.7" fill="#a59c8c" />
        </pattern>
        <radialGradient id={`${uid}-sheen`}>
          <stop offset="0" stopColor="white" stopOpacity="0.55" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={doneTop[0] - 34} cy={doneTop[1] + 10} rx="120" ry="84" fill={`url(#${uid}-sheen)`} />
      <path d={star(30)} fill="white" />
    </LayerScene>
  );
}

export const HERO_DRAWINGS = {
  consult: ConsultDrawing,
  design: DesignDrawing,
  prepare: PrepareDrawing,
  print: PrintDrawing,
  finish: FinishDrawing,
};

export type HeroDrawingName = keyof typeof HERO_DRAWINGS;
