/* eslint-disable */
import * as React from "react";
import { useState, useRef } from "react";
import type { Cause } from "./types";

const likelihoodColors: Record<string, string> = {
  "Highly Likely": "#ff4d4f",
  Likely: "#fa8c16",
  Possible: "#fadb14",
  Unlikely: "#52c41a",
  "Not Very Likely": "#1890ff",
};

interface FishboneProps {
  problem: string;
  causes: Cause[];
}

interface LayoutNode {
  id: string;
  title: string;
  likelihood: string;
  attachX: number;
  attachY: number;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
}

export default function Fishbone({ problem, causes }: FishboneProps) {
  // Geometry
  const fontSize = 13;
  const mainSpineY = 420;
  const problemX = 80;
  const problemW = Math.max(120, (problem || "Problem").length * 7 + 28);

  // Branch geometry
  const rootAngle = 30; // degrees
  const subAngleInc = 20; // each deeper level gets steeper
  const alongRoot = 160; // distance between siblings along a root branch
  const alongSub = 120; // distance between siblings along sub-branches
  const leaderLen = 18; // short tick from attach to box edge
  const labelGap = 6;
  const branchTail = 46; // extend branch a bit past last attach
  const rootSpacing = 320; // distance between root branches

  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 300 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragOffsetStart = useRef({ x: 0, y: 0 });

  // helpers
  const deg2rad = (d: number) => (d * Math.PI) / 180;
  function dir(angleDeg: number, isTop: boolean) {
    const a = deg2rad(angleDeg);
    const s = isTop ? -1 : 1;
    return { x: Math.cos(a), y: s * Math.sin(a) };
  }
  function outwardNormal(v: { x: number; y: number }, isTop: boolean) {
    // rotate v by +90°; then ensure it points outward relative to main spine
    let n = { x: -v.y, y: v.x };
    const len = Math.hypot(n.x, n.y) || 1;
    n = { x: n.x / len, y: n.y / len };
    if ((isTop && n.y > 0) || (!isTop && n.y < 0)) n = { x: -n.x, y: -n.y };
    return n;
  }
  function textLines(t: string) {
    const max = 16;
    const parts: string[] = [];
    let cur = "";
    for (const w of (t || "").split(" ")) {
      if (!w) continue;
      if ((cur + w).length > max) {
        if (cur) parts.push(cur.trim());
        cur = w;
      } else {
        cur += (cur ? " " : "") + w;
      }
    }
    if (cur) parts.push(cur.trim());
    return parts.length ? parts : [t];
  }
  function boxSize(t: string) {
    const lines = textLines(t);
    const w = 130;
    const lh = 14;
    const pad = 8;
    const h = pad + lines.length * lh + pad;
    return { w, h, lines };
  }

  // Collections
  const lines: any[] = [];
  const overlay: any[] = [];
  let farRight = problemX + problemW + 200;
  let minY = mainSpineY;
  let maxY = mainSpineY;

  function placeLabel(title: string, likelihood: string, attach: { x: number; y: number }, v: { x: number; y: number }, isTop: boolean): LayoutNode {
    const { w: bw, h: bh, lines: txt } = boxSize(title);
    const n = outwardNormal(v, isTop);
    const cx = attach.x + n.x * (leaderLen + labelGap + bh / 2);
    const cy = attach.y + n.y * (leaderLen + labelGap + bh / 2);
    farRight = Math.max(farRight, cx + bw / 2 + 40);
    minY = Math.min(minY, cy - bh / 2 - 20);
    maxY = Math.max(maxY, cy + bh / 2 + 20);

    overlay.push(
      <rect key={`box-${title}-${attach.x}-${attach.y}`} x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={3} fill="#fff" stroke={likelihoodColors[likelihood] || "#d9b300"} strokeWidth={2} />
    );
    const lh = 14;
    const pad = 8;
    const startY = cy - bh / 2 + pad + lh / 2;
    txt.forEach((line, i) =>
      overlay.push(
        <text key={`txt-${title}-${i}-${attach.x}`} x={cx} y={startY + i * lh} fill={likelihoodColors[likelihood] || "#d9b300"} fontSize={fontSize} textAnchor="middle" dominantBaseline="middle" fontWeight={500} style={{ pointerEvents: "none" }}>
          {line}
        </text>
      )
    );

    // leader tick
    const tickEndX = cx - (bh / 2 + labelGap);
    lines.push(<line key={`tick-${title}-${attach.x}-${attach.y}`} x1={attach.x} y1={attach.y} x2={tickEndX} y2={cy} stroke="#666" strokeWidth={2} />);

    return { id: `${title}-${attach.x}-${attach.y}`, title, likelihood, attachX: attach.x, attachY: attach.y, boxX: cx, boxY: cy, boxW: bw, boxH: bh };
  }

  // Recursively layout a tree of causes along a branch
  function layoutChildren(origin: { x: number; y: number }, isTop: boolean, angle: number, spacing: number, items: Cause[]) {
    const v = dir(angle, isTop);
    const placed: LayoutNode[] = [];
    let lastAttach = origin;
    for (let i = 0; i < items.length; i++) {
      const attach = { x: origin.x + v.x * ((i + 1) * spacing), y: origin.y + v.y * ((i + 1) * spacing) };
      lastAttach = attach;
      placed.push(placeLabel(items[i].title, items[i].likelihood, attach, v, isTop));
      if (items[i].children && items[i].children.length) {
        // deeper branch from this attach
        const deeperAngle = angle + subAngleInc;
        layoutChildren(attach, isTop, deeperAngle, alongSub, items[i].children);
      }
    }
    // draw branch baseline
    const end = { x: lastAttach.x + v.x * branchTail, y: lastAttach.y + v.y * branchTail };
    lines.push(<line key={`branch-${origin.x}-${origin.y}-${angle}`} x1={origin.x} y1={origin.y} x2={end.x} y2={end.y} stroke="#444" strokeWidth={2.5} />);
  }

  // Split roots alternating top/bottom for now
  const topRoots = causes.filter((_, i) => i % 2 === 0);
  const bottomRoots = causes.filter((_, i) => i % 2 === 1);

  // Lay out branches
  let rootX = problemX + problemW / 2 + 40;
  for (let i = 0; i < topRoots.length; i++) {
    const origin = { x: rootX, y: mainSpineY };
    // connector from problem to origin
    lines.push(<line key={`conn-top-${i}`} x1={problemX + problemW / 2} y1={mainSpineY} x2={origin.x} y2={origin.y} stroke="#666" strokeWidth={2} />);
    layoutChildren(origin, true, rootAngle, alongRoot, topRoots[i].children.length ? topRoots[i].children : [topRoots[i]]);
    rootX += rootSpacing;
  }

  rootX = problemX + problemW / 2 + 40;
  for (let i = 0; i < bottomRoots.length; i++) {
    const origin = { x: rootX, y: mainSpineY };
    lines.push(<line key={`conn-btm-${i}`} x1={problemX + problemW / 2} y1={mainSpineY} x2={origin.x} y2={origin.y} stroke="#666" strokeWidth={2} />);
    layoutChildren(origin, false, rootAngle, alongRoot, bottomRoots[i].children.length ? bottomRoots[i].children : [bottomRoots[i]]);
    rootX += rootSpacing;
  }

  // Main spine to far right
  const spineRight = Math.max(farRight, problemX + problemW / 2 + rootSpacing * Math.max(topRoots.length, bottomRoots.length) + 200);
  lines.push(<line key="spine" x1={problemX + problemW / 2} y1={mainSpineY} x2={spineRight} y2={mainSpineY} stroke="#333" strokeWidth={3} />);

  // Problem box
  overlay.push(<rect key="pbox" x={problemX} y={mainSpineY - 26} width={problemW} height={52} rx={6} fill="#fff" stroke="#333" strokeWidth={3} />);
  overlay.push(
    <text key="ptext" x={problemX + problemW / 2} y={mainSpineY} fontSize={fontSize + 3} fontWeight={700} textAnchor="middle" dominantBaseline="middle" fill="#333">
      {problem || "Problem"}
    </text>
  );

  // ViewBox sizing
  const pad = 140;
  const viewW = Math.max(spineRight + pad, problemX + problemW + 400);
  const viewH = Math.max(mainSpineY - minY, maxY - mainSpineY) * 2 + pad;

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const dz = -e.deltaY * 0.001;
    setZoom((z) => Math.min(Math.max(z + dz, 0.5), 3));
  };
  const onMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    dragOffsetStart.current = { ...offset };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setOffset({ x: dragOffsetStart.current.x + dx, y: dragOffsetStart.current.y + dy });
  };
  const onMouseUp = () => setIsDragging(false);
  const onMouseLeave = () => setIsDragging(false);

  return (
    <div style={{ flex: 1, width: "100%", height: "100%", userSelect: "none" }} onWheel={onWheel} onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseLeave}>
      <svg ref={svgRef} width="100%" height="100%" viewBox={`0 0 ${viewW} ${viewH}`} preserveAspectRatio="xMidYMid meet" style={{ display: "block" }}>
        <g transform={`translate(${offset.x},${offset.y}) scale(${zoom})`}>
          {lines}
          {overlay}
        </g>
      </svg>
    </div>
  );
}
