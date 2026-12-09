import { useEffect, useRef, useState, useMemo } from "react";
import {
  X,
  Navigation,
  MapPin,
  Lock,
  Maximize2,
  Compass,
  Building2,
  Landmark,
  Hotel,
  Map as MapIcon,
  Radio,
  Sparkles,
  Flame,
  BookOpen,
  CloudRain,
  Footprints,
} from "lucide-react";

/**
 * Exact 800x600 interior room floorplan definitions matched to ReframeGame.jsx
 * doorways, staircases, furniture, and NPC coordinates.
 */
const ROOM_DEFS = {
  // ── MAIN HOTEL ────────────────────────────────────────────────────────────
  outside: {
    id: "outside",
    name: "Courtyard (Gates)",
    shortName: "Courtyard",
    building: "grounds",
    buildingLabel: "Castle Grounds",
    floor: 0,
    icon: Footprints,
    worldPos: [0.5, 0.72], // normalized [0..1] on sanctuary_castle_map.png
    exits: {
      lobby: { x: 400, y: 368, label: "Main Hotel" },
      left_wing: { x: 68, y: 400, label: "Palace Wing" },
      temple_floor_1: { x: 624, y: 350, label: "Sacred Temple" },
    },
    zones: [
      { type: "plaza", x: 100, y: 345, w: 600, h: 210, label: "Stone Courtyard" },
      { type: "circle", x: 400, y: 458, r: 44, label: "Fountain" },
    ],
    markers: [
      { x: 400, y: 368, label: "Hotel Entrance", kind: "door" },
      { x: 68, y: 400, label: "Palace Stairs", kind: "door" },
      { x: 624, y: 350, label: "Temple Porch", kind: "door" },
      { x: 400, y: 458, label: "Fountain", kind: "poi" },
    ],
    neighbors: ["lobby", "left_wing", "temple_floor_1"],
  },
  lobby: {
    id: "lobby",
    name: "Hotel Lobby",
    shortName: "Lobby",
    building: "hotel",
    buildingLabel: "Main Hotel",
    floor: 2,
    icon: Sparkles,
    worldPos: [0.5, 0.3],
    exits: {
      rooftop: { x: 420, y: 132, label: "Rooftop Door" },
      distortion_room: { x: 175, y: 310, label: "Reflection Suite" },
      outside: { x: 420, y: 525, label: "Courtyard Exit" },
    },
    zones: [
      { type: "room", x: 120, y: 120, w: 560, h: 415 },
      { type: "rug", x: 325, y: 150, w: 150, h: 360 },
      { type: "desk", x: 245, y: 185, w: 205, h: 52, label: "Reception" },
    ],
    markers: [
      { x: 345, y: 215, label: "Mira (Reception)", kind: "npc" },
      { x: 420, y: 132, label: "Rooftop Stairs", kind: "door" },
      { x: 175, y: 310, label: "Reflection Suites", kind: "door" },
      { x: 625, y: 310, label: "Private Suites", kind: "door" },
      { x: 420, y: 525, label: "Courtyard Exit (F)", kind: "door" },
    ],
    neighbors: ["rooftop", "distortion_room", "outside"],
  },
  rooftop: {
    id: "rooftop",
    name: "Rooftop Deck",
    shortName: "Rooftop",
    building: "hotel",
    buildingLabel: "Main Hotel",
    floor: 3,
    icon: CloudRain,
    worldPos: [0.5, 0.24],
    exits: {
      lobby: { x: 240, y: 460, label: "Lobby Stairs (E)" },
    },
    zones: [
      { type: "room", x: 95, y: 150, w: 610, h: 375 },
      { type: "stairs", x: 115, y: 390, w: 125, h: 105, label: "Stairs" },
      { type: "plaza", x: 320, y: 200, w: 340, h: 270, label: "Open Deck" },
    ],
    markers: [
      { x: 240, y: 460, label: "Lobby Stairs (E)", kind: "door" },
      { x: 520, y: 310, label: "Skyline Overlook", kind: "poi" },
    ],
    neighbors: ["lobby"],
  },
  distortion_room: {
    id: "distortion_room",
    name: "Reflection Suite",
    shortName: "Reflection",
    building: "hotel",
    buildingLabel: "Main Hotel",
    floor: 1,
    icon: Compass,
    worldPos: [0.5, 0.36],
    exits: {
      lobby: { x: 400, y: 520, label: "Lobby Door" },
    },
    zones: [
      { type: "room", x: 140, y: 130, w: 520, h: 400 },
      { type: "rug", x: 270, y: 205, w: 260, h: 265 },
      { type: "desk", x: 340, y: 185, w: 120, h: 45, label: "Sanctuary" },
    ],
    markers: [
      { x: 400, y: 225, label: "Reframe Guide", kind: "npc" },
      { x: 400, y: 520, label: "Back to Lobby", kind: "door" },
    ],
    neighbors: ["lobby"],
  },

  // ── PALACE WING (WEST) ────────────────────────────────────────────────────
  left_wing: {
    id: "left_wing",
    name: "Palace Lobby",
    shortName: "Palace Hall",
    building: "palace",
    buildingLabel: "Palace Wing",
    floor: 1,
    icon: Building2,
    worldPos: [0.185, 0.52],
    exits: {
      left_wing_floor_2: { x: 168, y: 460, label: "Palace Suite" },
      left_wing_floor_3: { x: 632, y: 460, label: "Royal Library" },
      outside: { x: 400, y: 525, label: "Courtyard Exit" },
    },
    zones: [
      { type: "room", x: 130, y: 140, w: 540, h: 395 },
      { type: "rug", x: 340, y: 175, w: 120, h: 340 },
      { type: "rug", x: 175, y: 425, w: 450, h: 68 },
    ],
    markers: [
      { x: 168, y: 460, label: "Palace Suite Door", kind: "door" },
      { x: 632, y: 460, label: "Royal Library Door", kind: "door" },
      { x: 400, y: 525, label: "Courtyard Exit (F)", kind: "door" },
    ],
    neighbors: ["outside", "left_wing_floor_2", "left_wing_floor_3"],
  },
  left_wing_floor_2: {
    id: "left_wing_floor_2",
    name: "Palace Suite",
    shortName: "Palace Suite",
    building: "palace",
    buildingLabel: "Palace Wing",
    floor: 2,
    icon: Radio,
    worldPos: [0.185, 0.48],
    exits: {
      left_wing: { x: 400, y: 520, label: "Palace Lobby" },
    },
    zones: [
      { type: "room", x: 130, y: 140, w: 540, h: 390 },
      { type: "desk", x: 205, y: 185, w: 175, h: 115, label: "Royal Bed" },
      { type: "rug", x: 335, y: 330, w: 140, h: 175 },
    ],
    markers: [
      { x: 635, y: 420, label: "Magical Radio", kind: "npc" },
      { x: 400, y: 520, label: "Back to Palace Hall", kind: "door" },
    ],
    neighbors: ["left_wing"],
  },
  left_wing_floor_3: {
    id: "left_wing_floor_3",
    name: "Royal Library",
    shortName: "Library",
    building: "palace",
    buildingLabel: "Palace Wing",
    floor: 3,
    icon: BookOpen,
    worldPos: [0.185, 0.43],
    exits: {
      left_wing: { x: 400, y: 520, label: "Palace Lobby" },
    },
    zones: [
      { type: "room", x: 120, y: 135, w: 560, h: 395 },
      { type: "desk", x: 165, y: 175, w: 155, h: 100, label: "West Shelves" },
      { type: "desk", x: 480, y: 175, w: 155, h: 100, label: "East Shelves" },
      { type: "rug", x: 325, y: 265, w: 150, h: 245 },
    ],
    markers: [
      { x: 245, y: 295, label: "Reading Desk", kind: "poi" },
      { x: 555, y: 295, label: "Archives", kind: "poi" },
      { x: 400, y: 520, label: "Back to Palace Hall", kind: "door" },
    ],
    neighbors: ["left_wing"],
  },

  // ── SACRED TEMPLE (EAST) ──────────────────────────────────────────────────
  temple_floor_1: {
    id: "temple_floor_1",
    name: "Temple Floor 1",
    shortName: "Temple F1",
    building: "temple",
    buildingLabel: "Sacred Temple",
    floor: 1,
    icon: Flame,
    worldPos: [0.805, 0.51],
    exits: {
      temple_floor_2: { x: 145, y: 512, label: "Stairs to Floor 2" },
      outside: { x: 400, y: 525, label: "Courtyard Exit" },
    },
    zones: [
      { type: "room", x: 115, y: 140, w: 570, h: 395 },
      { type: "circle", x: 400, y: 320, r: 78, label: "Prayer Mat" },
      { type: "stairs", x: 120, y: 450, w: 80, h: 78, label: "F2 Stairs" },
    ],
    markers: [
      { x: 400, y: 320, label: "The Monk (Sit)", kind: "npc" },
      { x: 145, y: 512, label: "Floor 2 Stairs", kind: "door" },
      { x: 400, y: 525, label: "Courtyard Exit (F)", kind: "door" },
    ],
    neighbors: ["outside", "temple_floor_2"],
  },
  temple_floor_2: {
    id: "temple_floor_2",
    name: "Temple Floor 2",
    shortName: "Temple F2",
    building: "temple",
    buildingLabel: "Sacred Temple",
    floor: 2,
    icon: Flame,
    worldPos: [0.805, 0.46],
    exits: {
      temple_floor_1: { x: 450, y: 515, label: "Stairs to Floor 1" },
    },
    zones: [
      { type: "room", x: 120, y: 140, w: 560, h: 395 },
      { type: "desk", x: 315, y: 185, w: 170, h: 75, label: "Inner Altar" },
      { type: "plaza", x: 505, y: 385, w: 165, h: 135, label: "Breathing Deck" },
    ],
    markers: [
      { x: 590, y: 450, label: "Breathing Balcony", kind: "npc" },
      { x: 400, y: 235, label: "Sacred Altar", kind: "poi" },
      { x: 450, y: 515, label: "Floor 1 Stairs", kind: "door" },
    ],
    neighbors: ["temple_floor_1"],
  },
  temple_sanctuary: {
    id: "temple_sanctuary",
    name: "Sanctuary (Locked)",
    shortName: "Sanctuary",
    building: "temple",
    buildingLabel: "Sacred Temple",
    floor: 3,
    icon: Lock,
    locked: true,
    worldPos: [0.805, 0.41],
    exits: {},
    zones: [{ type: "room", x: 180, y: 170, w: 440, h: 320 }],
    markers: [{ x: 400, y: 330, label: "Sealed Peak", kind: "locked" }],
    neighbors: ["temple_floor_2"],
  },
};

const ALL_ROOMS = Object.values(ROOM_DEFS);

// Curved road paths along the Nano Banana satellite texture (normalized 0..1)
function getSatelliteRoadPoints(fromId, toId) {
  const pair = [fromId, toId].sort().join("|");
  const reverse = fromId > toId;
  let pts = null;
  if (pair === "left_wing|outside") {
    pts = [
      [0.24, 0.51],
      [0.32, 0.52],
      [0.39, 0.6],
      [0.44, 0.71],
      [0.5, 0.72],
    ];
  } else if (pair === "outside|temple_floor_1") {
    pts = [
      [0.5, 0.72],
      [0.56, 0.71],
      [0.62, 0.6],
      [0.69, 0.52],
      [0.75, 0.51],
    ];
  } else if (pair === "lobby|outside") {
    pts = [
      [0.5, 0.34],
      [0.5, 0.53],
      [0.5, 0.72],
    ];
  }
  if (!pts) {
    const a = ROOM_DEFS[fromId];
    const b = ROOM_DEFS[toId];
    return a && b ? [a.worldPos, b.worldPos] : [];
  }
  return reverse ? [...pts].reverse() : pts;
}

function findRoomPath(startId, targetId) {
  if (!startId || !targetId || startId === targetId) return [];
  if (!ROOM_DEFS[startId] || !ROOM_DEFS[targetId]) return [];
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    if (last === targetId) return path;
    for (const nextId of ROOM_DEFS[last]?.neighbors || []) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        queue.push([...path, nextId]);
      }
    }
  }
  return [];
}

// ─── Canvas Drawing Helpers (Clean GTA VI Matte Twilight-Slate Aesthetic) ────
function drawRoomFloorplan(ctx, room, { x0, y0, scale, playerPos, headingRad, gpsTargetPt, showLabels }) {
  const tx = (rx) => x0 + rx * scale;
  const ty = (ry) => y0 + ry * scale;

  // Matte twilight background around room
  ctx.fillStyle = "#253145";
  ctx.fillRect(x0, y0, 800 * scale, 600 * scale);

  // Subtle architectural grid lines
  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 1;
  for (let gx = 80; gx < 800; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(tx(gx), y0);
    ctx.lineTo(tx(gx), y0 + 600 * scale);
    ctx.stroke();
  }
  for (let gy = 80; gy < 600; gy += 80) {
    ctx.beginPath();
    ctx.moveTo(x0, ty(gy));
    ctx.lineTo(x0 + 800 * scale, ty(gy));
    ctx.stroke();
  }

  // Architectural floor zones (walls, rugs, desks, staircases, fountain)
  room.zones.forEach((z) => {
    if (z.type === "room") {
      // Drop shadow under room footprint
      ctx.fillStyle = "rgba(10,14,24,0.45)";
      ctx.fillRect(tx(z.x + 8), ty(z.y + 8), z.w * scale, z.h * scale);

      // Matte slate interior floor
      ctx.fillStyle = "#414761";
      ctx.fillRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);

      // Crisp thick architectural walls
      ctx.strokeStyle = "#8C91AB";
      ctx.lineWidth = Math.max(2, 6 * scale);
      ctx.strokeRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
    } else if (z.type === "plaza") {
      ctx.fillStyle = "#4D536E";
      ctx.fillRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
      ctx.strokeStyle = "rgba(203,213,225,0.35)";
      ctx.lineWidth = Math.max(1, 2 * scale);
      ctx.strokeRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
    } else if (z.type === "rug") {
      ctx.fillStyle = "#5B607E";
      ctx.fillRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
    } else if (z.type === "desk") {
      ctx.fillStyle = "#6C7291";
      ctx.fillRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = Math.max(1, 2 * scale);
      ctx.strokeRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
      if (showLabels && z.label) {
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        ctx.font = `600 ${Math.max(8, Math.round(13 * scale))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(z.label, tx(z.x + z.w / 2), ty(z.y + z.h / 2 + 5));
      }
    } else if (z.type === "stairs") {
      ctx.fillStyle = "#5C6382";
      ctx.fillRect(tx(z.x), ty(z.y), z.w * scale, z.h * scale);
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 1;
      for (let sy = z.y + 12; sy < z.y + z.h; sy += 14) {
        ctx.beginPath();
        ctx.moveTo(tx(z.x), ty(sy));
        ctx.lineTo(tx(z.x + z.w), ty(sy));
        ctx.stroke();
      }
    } else if (z.type === "circle") {
      ctx.beginPath();
      ctx.arc(tx(z.x), ty(z.y), z.r * scale, 0, Math.PI * 2);
      ctx.fillStyle = "#315375";
      ctx.fill();
      ctx.strokeStyle = "#9FB0C9";
      ctx.lineWidth = Math.max(1.5, 3 * scale);
      ctx.stroke();
    }
  });

  // Glowing GTA VI Hot-Pink GPS Line from Player -> Next Doorway / Objective
  if (playerPos && gpsTargetPt) {
    const px = tx(playerPos.x);
    const py = ty(playerPos.y);
    const gx = tx(gpsTargetPt.x);
    const gy = ty(gpsTargetPt.y);

    // Outer pink glow
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + gx) * 0.5, py, gx, gy);
    ctx.strokeStyle = "rgba(255, 59, 141, 0.42)";
    ctx.lineWidth = Math.max(6, 16 * scale);
    ctx.lineCap = "round";
    ctx.stroke();

    // Crisp bright magenta-pink inner GPS ribbon
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + gx) * 0.5, py, gx, gy);
    ctx.strokeStyle = "#FF5EA2";
    ctx.lineWidth = Math.max(3, 8 * scale);
    ctx.lineCap = "round";
    ctx.stroke();

    // Destination Pink Waypoint Circle
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(5, 11 * scale), 0, Math.PI * 2);
    ctx.fillStyle = "#FF3B8D";
    ctx.fill();
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Crisp White & Soft-Gold Room Markers (NPCs, Doors, POIs)
  room.markers.forEach((m) => {
    const mx = tx(m.x);
    const my = ty(m.y);
    const r = Math.max(3.5, 7 * scale);

    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fillStyle =
      m.kind === "npc" ? "#FFFFFF" : m.kind === "door" ? "#E2E8F0" : m.kind === "locked" ? "#64748B" : "#CBD5E1";
    ctx.fill();
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (showLabels) {
      ctx.font = `700 ${Math.max(8, Math.round(13 * scale))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15,23,42,0.8)";
      ctx.fillText(m.label, mx + 1, my - r - 4);
      ctx.fillStyle = "#F8FAFC";
      ctx.fillText(m.label, mx, my - r - 5);
    }
  });

  // Sleek GTA VI Dark-Circle + White Directional Player Arrow
  if (playerPos) {
    const px = tx(playerPos.x);
    const py = ty(playerPos.y);
    drawPlayerBlip(ctx, px, py, headingRad, Math.max(8, 15 * scale));
  }
}

function drawPlayerBlip(ctx, x, y, headingRad, radius = 10) {
  ctx.save();
  ctx.translate(x, y);
  // Dark circular badge
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#0E131F";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Crisp white directional triangle rotated to player's walking heading
  ctx.rotate(headingRad);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.58);
  ctx.lineTo(radius * 0.45, radius * 0.42);
  ctx.lineTo(0, radius * 0.16);
  ctx.lineTo(-radius * 0.45, radius * 0.42);
  ctx.closePath();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();
}

// ─── Live Moving GTA VI Corner Minimap Canvas ────────────────────────────────
const LiveCornerMinimapCanvas = ({ currentRoom, playerRef, gpsEnabled, waypointId }) => {
  const canvasRef = useRef(null);
  const satImgRef = useRef(null);
  const [distLabel, setDistLabel] = useState(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/maps/sanctuary_castle_map.png";
    img.onload = () => {
      satImgRef.current = img;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");

    let animId = null;
    let prevX = playerRef?.current?.x ?? 400;
    let prevY = playerRef?.current?.y ?? 350;
    let heading = 0;
    let smoothCamX = prevX;
    let smoothCamY = prevY;
    let distTick = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(180, Math.round(rect.width));
      const ch = Math.max(110, Math.round(rect.height));
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const px = playerRef?.current?.x ?? 400;
      const py = playerRef?.current?.y ?? 350;
      const dx = px - prevX;
      const dy = py - prevY;
      if (Math.hypot(dx, dy) > 0.3) {
        const targetH = Math.atan2(dx, -dy);
        let diff = targetH - heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        heading += diff * 0.22;
      }
      prevX = px;
      prevY = py;

      // Smoothly pan camera with player movement!
      smoothCamX += (px - smoothCamX) * 0.14;
      smoothCamY += (py - smoothCamY) * 0.14;

      const room = ROOM_DEFS[currentRoom] || ROOM_DEFS.outside;
      const routeIds = gpsEnabled && waypointId ? findRoomPath(currentRoom, waypointId) : [];

      if (currentRoom === "outside" && satImgRef.current) {
        // Outdoor Courtyard: Scroll Nano Banana Satellite Map smoothly as player walks!
        const img = satImgRef.current;
        const mapW = cw * 2.15;
        const mapH = (mapW * 9) / 16;

        // Map player's courtyard [0..800, 300..560] around the Courtyard Plaza center (0.50, 0.72)
        const nx = (smoothCamX - 400) / 800;
        const ny = (smoothCamY - 430) / 600;
        const focusU = 0.5 + nx * 0.26;
        const focusV = 0.72 + ny * 0.2;

        const ox = cw * 0.5 - focusU * mapW;
        const oy = ch * 0.62 - focusV * mapH;

        ctx.fillStyle = "#22364C";
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, ox, oy, mapW, mapH);

        const toScreen = ([u, v]) => [ox + u * mapW, oy + v * mapH];
        const playerU = 0.5 + ((px - 400) / 800) * 0.26;
        const playerV = 0.72 + ((py - 430) / 600) * 0.2;
        const [pSx, pSy] = toScreen([playerU, playerV]);

        // Hot-Pink GTA VI GPS Route Ribbon along the actual curved stone paths
        if (routeIds.length >= 2) {
          const pts = [[playerU, playerV]];
          for (let i = 0; i < routeIds.length - 1; i++) {
            const seg = getSatelliteRoadPoints(routeIds[i], routeIds[i + 1]);
            seg.forEach((p, idx) => {
              if (i > 0 && idx === 0) return;
              pts.push(p);
            });
          }
          const screenPts = pts.map(toScreen);

          ctx.save();
          ctx.beginPath();
          screenPts.forEach(([sx, sy], idx) => (idx === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
          ctx.strokeStyle = "rgba(255, 59, 141, 0.45)";
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();

          ctx.beginPath();
          screenPts.forEach(([sx, sy], idx) => (idx === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
          ctx.strokeStyle = "#FF5EA2";
          ctx.lineWidth = 4.5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();

          const [endX, endY] = screenPts[screenPts.length - 1];
          ctx.beginPath();
          ctx.arc(endX, endY, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#FF3B8D";
          ctx.fill();
          ctx.strokeStyle = "#0F172A";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }

        // White POI dots for the 3 building entrances
        [
          [0.5, 0.34],
          [0.24, 0.51],
          [0.75, 0.51],
        ].forEach((uv) => {
          const [bx, by] = toScreen(uv);
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "#0F172A";
          ctx.lineWidth = 1.3;
          ctx.stroke();
        });

        drawPlayerBlip(ctx, pSx, pSy, heading, 9);
      } else {
        // Indoor Room Minimap: Live Zoomed Architectural Floorplan scrolling with player!
        const scale = 0.52;
        const x0 = cw * 0.5 - smoothCamX * scale;
        const y0 = ch * 0.56 - smoothCamY * scale;

        let gpsTargetPt = null;
        if (gpsEnabled && waypointId) {
          if (routeIds.length >= 2) {
            const nextRoomId = routeIds[1];
            gpsTargetPt = room.exits?.[nextRoomId] || null;
          } else if (waypointId === currentRoom) {
            const npc = room.markers.find((m) => m.kind === "npc") || room.markers[0];
            gpsTargetPt = npc || null;
          }
        }

        drawRoomFloorplan(ctx, room, {
          x0,
          y0,
          scale,
          playerPos: { x: px, y: py },
          headingRad: heading,
          gpsTargetPt,
          showLabels: true,
        });
      }

      // Update distance badge every ~15 frames
      distTick = (distTick + 1) % 15;
      if (distTick === 0) {
        if (gpsEnabled && waypointId && routeIds.length >= 2) {
          const nextExit = room.exits?.[routeIds[1]];
          const localDist = nextExit ? Math.round(Math.hypot(nextExit.x - px, nextExit.y - py) / 6) : 25;
          const totalM = localDist + (routeIds.length - 2) * 45;
          setDistLabel(`${Math.max(5, totalM)} m`);
        } else {
          setDistLabel(null);
        }
      }
    };

    render();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [currentRoom, playerRef, gpsEnabled, waypointId]);

  const room = ROOM_DEFS[currentRoom] || ROOM_DEFS.outside;

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top-Left GTA VI Distance / Room Badge */}
      <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
        <span className="px-2 py-0.5 rounded-md bg-[#0E131F]/80 backdrop-blur-sm text-white font-sans font-bold text-xs shadow">
          {distLabel || room.shortName}
        </span>
      </div>

      {/* Top-Right GTA VI Dark Circular North Badge */}
      <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none w-6 h-6 rounded-full bg-[#0E131F]/90 border border-white/25 flex items-center justify-center text-white font-sans font-extrabold text-[10px]">
        N
      </div>
    </div>
  );
};

// ─── Full-Screen Interactive Room Floorplan Card (for Building Tabs) ─────────
const InteractiveRoomCard = ({
  room,
  isCurrentRoom,
  isWaypoint,
  gpsEnabled,
  playerRef,
  gpsRouteIds,
  onSetWaypoint,
}) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let animId = null;

    const render = () => {
      if (isCurrentRoom) {
        animId = requestAnimationFrame(render);
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(200, Math.round(rect.width));
      const ch = Math.max(150, Math.round(rect.height));
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const scale = Math.min(cw / 800, ch / 600);
      const x0 = (cw - 800 * scale) * 0.5;
      const y0 = (ch - 600 * scale) * 0.5;

      const playerPos = isCurrentRoom
        ? { x: playerRef?.current?.x ?? 400, y: playerRef?.current?.y ?? 350 }
        : null;

      let gpsTargetPt = null;
      if (isCurrentRoom && gpsEnabled && gpsRouteIds.length >= 2) {
        gpsTargetPt = room.exits?.[gpsRouteIds[1]] || null;
      }

      drawRoomFloorplan(ctx, room, {
        x0,
        y0,
        scale,
        playerPos,
        headingRad: 0,
        gpsTargetPt,
        showLabels: true,
      });
    };

    render();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [room, isCurrentRoom, gpsEnabled, gpsRouteIds, playerRef]);

  return (
    <div
      className={`rounded-2xl border overflow-hidden flex flex-col bg-[#1A2236] transition ${
        isWaypoint
          ? "border-[#FF5EA2] ring-2 ring-[#FF3B8D]/40"
          : isCurrentRoom
          ? "border-white/60"
          : "border-white/15 hover:border-white/35"
      }`}
    >
      <div className="px-3.5 py-2.5 bg-[#111828] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-sans text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Floor {room.floor}
          </p>
          <h4 className="font-sans font-bold text-xs text-white truncate">{room.name}</h4>
        </div>
        {isCurrentRoom ? (
          <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/30 text-white font-sans font-bold text-[10px] shrink-0">
            YOU ARE HERE
          </span>
        ) : room.locked ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 font-sans font-bold text-[10px] shrink-0">
            <Lock size={10} /> Locked
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onSetWaypoint(room.id)}
            className={`px-2.5 py-1 rounded-lg font-sans font-bold text-[10px] flex items-center gap-1 transition shrink-0 ${
              isWaypoint
                ? "bg-[#FF3B8D] text-white"
                : "bg-white/10 hover:bg-[#FF3B8D] text-white"
            }`}
          >
            <Navigation size={10} />
            <span>{isWaypoint ? "GPS Active" : "Set GPS"}</span>
          </button>
        )}
      </div>

      <div className="relative aspect-[4/3] w-full bg-[#253145]">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};

// ─── Full-Screen Interactive Satellite Castle Grounds Map ────────────────────
const FullSatelliteMapCanvas = ({ currentRoom, playerRef, gpsEnabled, waypointId, onSelectBuilding }) => {
  const canvasRef = useRef(null);
  const satImgRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/maps/sanctuary_castle_map.png";
    img.onload = () => {
      satImgRef.current = img;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let animId = null;

    const render = () => {
      animId = requestAnimationFrame(render);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(300, Math.round(rect.width));
      const ch = Math.max(220, Math.round(rect.height));
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#22364C";
      ctx.fillRect(0, 0, cw, ch);

      const img = satImgRef.current;
      const scale = Math.min(cw / 16, ch / 9);
      const drawW = 16 * scale;
      const drawH = 9 * scale;
      const ox = (cw - drawW) * 0.5;
      const oy = (ch - drawH) * 0.5;

      if (img) {
        ctx.drawImage(img, ox, oy, drawW, drawH);
      }

      const toXY = ([u, v]) => [ox + u * drawW, oy + v * drawH];

      // Glowing Hot-Pink GTA VI GPS Route
      const routeIds = gpsEnabled && waypointId ? findRoomPath(currentRoom, waypointId) : [];
      if (routeIds.length >= 2) {
        const pts = [];
        for (let i = 0; i < routeIds.length - 1; i++) {
          const seg = getSatelliteRoadPoints(routeIds[i], routeIds[i + 1]);
          seg.forEach((p, idx) => {
            if (i > 0 && idx === 0) return;
            pts.push(p);
          });
        }
        const screenPts = pts.map(toXY);
        ctx.save();
        ctx.beginPath();
        screenPts.forEach(([sx, sy], idx) => (idx === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
        ctx.strokeStyle = "rgba(255, 59, 141, 0.42)";
        ctx.lineWidth = 12;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        ctx.beginPath();
        screenPts.forEach(([sx, sy], idx) => (idx === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
        ctx.strokeStyle = "#FF5EA2";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        const [ex, ey] = screenPts[screenPts.length - 1];
        ctx.beginPath();
        ctx.arc(ex, ey, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#FF3B8D";
        ctx.fill();
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Building Landmarks & Clean White Markers
      const landmarks = [
        { id: "palace", roomId: "left_wing", u: 0.185, v: 0.49, label: "PALACE WING (3 Floors)" },
        { id: "hotel", roomId: "lobby", u: 0.5, v: 0.29, label: "MAIN HOTEL (3 Floors)" },
        { id: "grounds", roomId: "outside", u: 0.5, v: 0.72, label: "COURTYARD FOUNTAIN" },
        { id: "temple", roomId: "temple_floor_1", u: 0.805, v: 0.49, label: "SACRED TEMPLE (3 Floors)" },
      ];
      landmarks.forEach((lm) => {
        const [lx, ly] = toXY([lm.u, lm.v]);
        ctx.beginPath();
        ctx.arc(lx, ly, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        const tw = ctx.measureText(lm.label).width + 16;
        ctx.fillStyle = "rgba(14, 19, 31, 0.84)";
        ctx.beginPath();
        ctx.roundRect(lx - tw * 0.5, ly - 28, tw, 20, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(lm.label, lx, ly - 14);
      });

      // Live Player Arrow on Castle Grounds
      const curRoom = ROOM_DEFS[currentRoom] || ROOM_DEFS.outside;
      let [pu, pv] = curRoom.worldPos;
      if (currentRoom === "outside" && playerRef?.current) {
        pu += ((playerRef.current.x - 400) / 800) * 0.22;
        pv += ((playerRef.current.y - 430) / 600) * 0.16;
      }
      const [px, py] = toXY([pu, pv]);
      drawPlayerBlip(ctx, px, py, 0, 11);
    };

    render();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [currentRoom, playerRef, gpsEnabled, waypointId]);

  const handleCanvasClick = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const u = (e.clientX - rect.left) / rect.width;
    const v = (e.clientY - rect.top) / rect.height;
    if (u < 0.34) onSelectBuilding("palace");
    else if (u > 0.66) onSelectBuilding("temple");
    else if (v < 0.55) onSelectBuilding("hotel");
    else onSelectBuilding("outside_gps");
  };

  return (
    <div className="relative w-full h-full cursor-pointer" onClick={handleCanvasClick}>
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-[#0E131F]/80 border border-white/15 font-sans text-[11px] text-slate-200 pointer-events-none">
        Click any building on the map to inspect its interior floorplans
      </div>
    </div>
  );
};

// ─── Main Export: Corner Minimap Preview + Full Interactive Map Modal ─────────
const CastleMap3D = ({ currentRoom = "outside", playerRef, isOpen = false, onOpen, onClose }) => {
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [waypointId, setWaypointId] = useState(null);
  const [activeTab, setActiveTab] = useState("grounds"); // 'grounds' | 'palace' | 'hotel' | 'temple'

  // Auto-clear GPS waypoint upon reaching destination room
  useEffect(() => {
    if (waypointId && currentRoom === waypointId) {
      setWaypointId(null);
    }
  }, [currentRoom, waypointId]);

  // Default to the building the player is currently inside when opening full map
  useEffect(() => {
    if (isOpen) {
      const b = ROOM_DEFS[currentRoom]?.building || "grounds";
      setActiveTab(b);
    }
  }, [isOpen, currentRoom]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const gpsRouteIds = useMemo(
    () => (gpsEnabled && waypointId ? findRoomPath(currentRoom, waypointId) : []),
    [currentRoom, waypointId, gpsEnabled]
  );

  const currentRoomObj = ROOM_DEFS[currentRoom] || ROOM_DEFS.outside;
  const waypointRoomObj = waypointId ? ROOM_DEFS[waypointId] : null;

  const handleSetWaypoint = (roomId) => {
    if (!roomId || ROOM_DEFS[roomId]?.locked) return;
    if (roomId === currentRoom) {
      setWaypointId(null);
      return;
    }
    setGpsEnabled(true);
    setWaypointId(roomId);
  };

  const tabs = [
    { id: "grounds", label: "Castle Grounds", icon: MapIcon },
    { id: "palace", label: "Palace Wing", icon: Building2 },
    { id: "hotel", label: "Main Hotel", icon: Hotel },
    { id: "temple", label: "Sacred Temple", icon: Landmark },
  ];

  const buildingRooms = useMemo(() => {
    if (activeTab === "palace") {
      return [ROOM_DEFS.left_wing_floor_3, ROOM_DEFS.left_wing_floor_2, ROOM_DEFS.left_wing];
    }
    if (activeTab === "hotel") {
      return [ROOM_DEFS.rooftop, ROOM_DEFS.lobby, ROOM_DEFS.distortion_room, ROOM_DEFS.outside];
    }
    if (activeTab === "temple") {
      return [ROOM_DEFS.temple_sanctuary, ROOM_DEFS.temple_floor_2, ROOM_DEFS.temple_floor_1];
    }
    return [];
  }, [activeTab]);

  return (
    <>
      {/* ── 1. LIVE GTA VI FROSTED-GLASS CORNER MINIMAP PREVIEW ── */}
      {!isOpen && (
        <div
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") onOpen?.();
          }}
          aria-label="Open Full Castle & Room Map"
          className="absolute top-4 right-4 z-20 w-[240px] h-[146px] sm:w-[276px] sm:h-[166px] rounded-2xl border border-white/30 bg-[#1B2233]/65 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer group transition-transform duration-200 hover:scale-[1.02] hover:border-white/55"
        >
          <LiveCornerMinimapCanvas
            currentRoom={currentRoom}
            playerRef={playerRef}
            gpsEnabled={gpsEnabled}
            waypointId={waypointId}
          />

          <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-[#0D1320]/90 via-[#0D1320]/40 to-transparent flex items-center justify-between pointer-events-none">
            <span className="font-sans text-[10px] font-semibold text-white/95 truncate">
              {gpsEnabled && waypointRoomObj
                ? `GPS → ${waypointRoomObj.shortName}`
                : `${currentRoomObj.buildingLabel}`}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/15 text-[9px] font-bold text-white">
              <Maximize2 size={9} />
              <span>FULL MAP</span>
            </span>
          </div>
        </div>
      )}

      {/* ── 2. FULL INTERACTIVE MAP WITH ALL 3 BUILDING INTERIOR FLOORPLANS ── */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-[#0A0F1A]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-6xl h-[90vh] max-h-[780px] rounded-3xl border border-white/25 bg-[#141B2B]/96 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col">
            {/* Header Bar + Building Tabs */}
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0F1523] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF3B8D]/20 border border-[#FF3B8D]/60 flex items-center justify-center text-[#FF62A5]">
                  <Compass size={19} />
                </div>
                <div>
                  <h2 className="font-sans font-extrabold text-sm sm:text-base text-white tracking-wide uppercase">
                    Sanctuary World &amp; Interior Map
                  </h2>
                  <p className="font-sans text-xs text-slate-300">
                    Current: <span className="text-white font-semibold">{currentRoomObj.name}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap bg-[#1B2438] border border-white/15 rounded-xl p-1 text-xs font-sans font-semibold gap-1">
                  {tabs.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                          active
                            ? "bg-[#FF3B8D] text-white shadow"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        <Icon size={13} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-sans font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <X size={15} />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            {/* Body: Map / Building Interior Floorplans (Left) + GPS & Markers Sidebar (Right) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
              {/* Left Map Canvas / Room Grid */}
              <div className="lg:col-span-8 bg-[#1E2A3D] min-h-0 overflow-y-auto">
                {activeTab === "grounds" ? (
                  <div className="w-full h-full min-h-[340px]">
                    <FullSatelliteMapCanvas
                      currentRoom={currentRoom}
                      playerRef={playerRef}
                      gpsEnabled={gpsEnabled}
                      waypointId={waypointId}
                      onSelectBuilding={(b) => {
                        if (b === "outside_gps") handleSetWaypoint("outside");
                        else setActiveTab(b);
                      }}
                    />
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {buildingRooms.map((room) => (
                      <InteractiveRoomCard
                        key={room.id}
                        room={room}
                        isCurrentRoom={room.id === currentRoom}
                        isWaypoint={gpsEnabled && room.id === waypointId}
                        gpsEnabled={gpsEnabled}
                        playerRef={playerRef}
                        gpsRouteIds={gpsRouteIds}
                        onSetWaypoint={handleSetWaypoint}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Panel: GPS Toggle + Turn-by-Turn Route + Clickable Room Markers */}
              <aside className="lg:col-span-4 bg-[#101624] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col min-h-0">
                {/* GPS Control Card */}
                <div className="p-4 border-b border-white/10 bg-[#151D30] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-sans font-bold text-xs text-white">
                      <Navigation size={14} className="text-[#FF62A5]" />
                      <span>GPS Navigation</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setGpsEnabled((prev) => !prev)}
                      className={`px-3 py-1 rounded-full font-sans font-bold text-[10px] border transition ${
                        gpsEnabled
                          ? "bg-[#FF3B8D] border-[#FF75B5] text-white"
                          : "bg-slate-800 border-slate-600 text-slate-300"
                      }`}
                    >
                      {gpsEnabled ? "GPS ON" : "GPS OFF"}
                    </button>
                  </div>

                  {gpsEnabled && gpsRouteIds.length >= 2 ? (
                    <div className="rounded-xl bg-[#FF3B8D]/15 border border-[#FF5EA2]/50 p-2.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-sans font-bold text-[10px] uppercase text-[#FF75B5]">
                          Active Route
                        </span>
                        <button
                          type="button"
                          onClick={() => setWaypointId(null)}
                          className="font-sans text-[10px] font-bold text-slate-300 hover:text-white"
                        >
                          Clear
                        </button>
                      </div>
                      <p className="font-sans text-xs text-white leading-relaxed">
                        {gpsRouteIds.map((id) => ROOM_DEFS[id]?.shortName).join(" → ")}
                      </p>
                    </div>
                  ) : (
                    <p className="font-sans text-xs text-slate-300 leading-relaxed">
                      Select any room below to plot a live hot-pink GPS line right to the exact door or stairs on your minimap.
                    </p>
                  )}
                </div>

                {/* All Room & Guide Markers Directory */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {[
                    { key: "palace", title: "Palace Wing (3 Rooms)" },
                    { key: "hotel", title: "Main Hotel (3 Rooms)" },
                    { key: "grounds", title: "Courtyard" },
                    { key: "temple", title: "Sacred Temple (3 Floors)" },
                  ].map((group) => {
                    const items = ALL_ROOMS.filter((r) => r.building === group.key);
                    return (
                      <div key={group.key}>
                        <p className="font-sans font-bold text-[10px] uppercase tracking-widest text-slate-400 mb-2">
                          {group.title}
                        </p>
                        <div className="space-y-1.5">
                          {items.map((room) => {
                            const isCur = room.id === currentRoom;
                            const isWp = gpsEnabled && room.id === waypointId;
                            const Icon = room.icon || MapPin;
                            return (
                              <button
                                key={room.id}
                                type="button"
                                disabled={room.locked}
                                onClick={() => {
                                  setActiveTab(room.building);
                                  handleSetWaypoint(room.id);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl border font-sans text-xs flex items-center justify-between gap-2 transition ${
                                  isWp
                                    ? "bg-[#FF3B8D]/20 border-[#FF62A5] text-white"
                                    : isCur
                                    ? "bg-white/15 border-white/40 text-white"
                                    : room.locked
                                    ? "bg-white/5 border-white/5 text-slate-500 cursor-not-allowed"
                                    : "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/25"
                                }`}
                              >
                                <span className="flex items-center gap-2 font-semibold truncate">
                                  <Icon
                                    size={13}
                                    className={isWp ? "text-[#FF62A5] shrink-0" : "text-white/75 shrink-0"}
                                  />
                                  <span className="truncate">{room.name}</span>
                                </span>
                                <span className="text-[10px] font-bold shrink-0 text-slate-300">
                                  {isCur ? "HERE" : isWp ? "GPS" : room.locked ? "LOCKED" : `F${room.floor}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CastleMap3D;
