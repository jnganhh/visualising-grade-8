import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { LINEAR_GRAPH_CHALLENGES } from '../data/curriculum';
import { eqFrac, formatDecimal, frac } from '../utils/math';
import { FractionView } from './MathDisplay';

interface LinearGraphLabProps {
  onCompleteChallenge?: () => void;
}

interface LinearPreset {
  id: string;
  label: string;
  rise: number;
  run: number;
  b: number;
}

const LINEAR_PRESETS: LinearPreset[] = [
  { id: 'p-pos', label: 'y = (2/3)x + 2', rise: 2, run: 3, b: 2 },
  { id: 'p-neg', label: 'y = −(3/2)x + 4', rise: -3, run: 2, b: 4 },
  { id: 'p-prop', label: 'y = 2x (Proportional)', rise: 2, run: 1, b: 0 },
  { id: 'p-neg-b', label: 'y = (1/2)x − 3', rise: 1, run: 2, b: -3 },
  { id: 'p-flat', label: 'y = 4 (Zero Slope)', rise: 0, run: 2, b: 4 },
];

type DragHandle = null | 'initial' | 'slope';

export const LinearGraphLab: React.FC<LinearGraphLabProps> = ({ onCompleteChallenge }) => {
  const [rise, setRise] = useState<number>(2);
  const [run, setRun] = useState<number>(3);
  const [initialValue, setInitialValue] = useState<number>(2);

  const [showStaircase, setShowStaircase] = useState<boolean>(true);
  const [showProportionalRef, setShowProportionalRef] = useState<boolean>(false);
  const [testPinMode, setTestPinMode] = useState<boolean>(false);
  const [testPin, setTestPin] = useState<{ x: number; y: number } | null>(null);

  const [dragHandle, setDragHandle] = useState<DragHandle>(null);

  // Graphing challenge state
  const [challengeIdx, setChallengeIdx] = useState<number>(0);
  const [challengeStatus, setChallengeStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [showChallengeHint, setShowChallengeHint] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const slopeFrac = useMemo(() => frac(rise, run), [rise, run]);
  const slopeDecimal = rise / run;

  // 4-Quadrant Coordinate Plane Geometry: x in [-8, 8], y in [-8, 8]
  const minCoord = -8;
  const maxCoord = 8;
  const span = maxCoord - minCoord; // 16
  const width = 560;
  const height = 460;
  const padL = 44;
  const padR = 28;
  const padT = 26;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toSvgX = (x: number) => padL + ((x - minCoord) / span) * plotW;
  const toSvgY = (y: number) => padT + ((maxCoord - y) / span) * plotH;

  const clientToGrid = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) * width) / rect.width;
    const sy = ((clientY - rect.top) * height) / rect.height;
    const gx = Math.round(minCoord + ((sx - padL) / plotW) * span);
    const gy = Math.round(maxCoord - ((sy - padT) / plotH) * span);
    return {
      x: Math.max(minCoord, Math.min(maxCoord, gx)),
      y: Math.max(minCoord, Math.min(maxCoord, gy)),
    };
  };

  // Clip infinite line y = m*x + b to the [-8, 8] x [-8, 8] bounding box
  const computeClippedSegment = (m: number, bVal: number) => {
    const pts: { x: number; y: number }[] = [];
    const addIfValid = (x: number, y: number) => {
      if (x >= minCoord - 1e-6 && x <= maxCoord + 1e-6 && y >= minCoord - 1e-6 && y <= maxCoord + 1e-6) {
        if (!pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-4)) {
          pts.push({ x, y });
        }
      }
    };

    // Intersections with vertical boundaries x = minCoord and x = maxCoord
    addIfValid(minCoord, m * minCoord + bVal);
    addIfValid(maxCoord, m * maxCoord + bVal);

    // Intersections with horizontal boundaries y = minCoord and y = maxCoord
    if (Math.abs(m) > 1e-9) {
      addIfValid((minCoord - bVal) / m, minCoord);
      addIfValid((maxCoord - bVal) / m, maxCoord);
    }

    if (pts.length < 2) return null;
    pts.sort((a, b) => a.x - b.x);
    return { p1: pts[0], p2: pts[pts.length - 1] };
  };

  const mainSegment = useMemo(() => computeClippedSegment(slopeDecimal, initialValue), [slopeDecimal, initialValue]);
  const propSegment = useMemo(() => computeClippedSegment(slopeDecimal, 0), [slopeDecimal]);

  // Second handle coordinates (run, initialValue + rise), clamped gracefully for handle drag display
  const handle2X = run;
  const handle2Y = initialValue + rise;
  const handle2Visible = handle2X >= minCoord && handle2X <= maxCoord && handle2Y >= minCoord && handle2Y <= maxCoord;

  // Repeating staircase steps along the line from x = 0 in both positive & negative directions
  const staircaseSteps = useMemo(() => {
    if (!showStaircase || run <= 0) return [];
    const steps: { x1: number; y1: number; x2: number; y2: number; primary: boolean }[] = [];
    // Forward steps
    for (let k = 0; k <= 6; k++) {
      const x1 = k * run;
      const y1 = initialValue + k * rise;
      const x2 = (k + 1) * run;
      const y2 = initialValue + (k + 1) * rise;
      if (
        x1 >= minCoord &&
        x2 <= maxCoord &&
        y1 >= minCoord &&
        y1 <= maxCoord &&
        y2 >= minCoord &&
        y2 <= maxCoord
      ) {
        steps.push({ x1, y1, x2, y2, primary: k === 0 });
      }
    }
    // Backward steps
    for (let k = -1; k >= -6; k--) {
      const x1 = k * run;
      const y1 = initialValue + k * rise;
      const x2 = (k + 1) * run;
      const y2 = initialValue + (k + 1) * rise;
      if (
        x1 >= minCoord &&
        x2 <= maxCoord &&
        y1 >= minCoord &&
        y1 <= maxCoord &&
        y2 >= minCoord &&
        y2 <= maxCoord
      ) {
        steps.push({ x1, y1, x2, y2, primary: false });
      }
    }
    return steps;
  }, [showStaircase, rise, run, initialValue]);

  // Synchronized Table of Values stepping by `run` so every y value is a crisp integer!
  const tableRows = useMemo(() => {
    const multipliers = [-1, 0, 1, 2, 3];
    return multipliers.map((mult) => {
      const x = mult * run;
      const y = initialValue + mult * rise;
      return { x, y, isInitial: mult === 0 };
    });
  }, [rise, run, initialValue]);

  // Pointer interaction on SVG canvas
  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragHandle) return;
    const pt = clientToGrid(e.clientX, e.clientY);
    if (!pt) return;

    if (dragHandle === 'initial') {
      const clampedB = Math.max(-7, Math.min(7, pt.y));
      setInitialValue(clampedB);
      setChallengeStatus('idle');
    } else if (dragHandle === 'slope') {
      const nextRun = Math.max(1, Math.min(7, pt.x));
      const nextRise = Math.max(-7, Math.min(7, pt.y - initialValue));
      setRun(nextRun);
      setRise(nextRise);
      setChallengeStatus('idle');
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!testPinMode || dragHandle) return;
    const pt = clientToGrid(e.clientX, e.clientY);
    if (pt) setTestPin(pt);
  };

  // Test pin verification
  const testPinEval = useMemo(() => {
    if (!testPin) return null;
    const expectedY = slopeDecimal * testPin.x + initialValue;
    const onLine = Math.abs(expectedY - testPin.y) < 1e-6;
    return { expectedY, onLine };
  }, [testPin, slopeDecimal, initialValue]);

  // Challenge verification
  const currentChallenge = LINEAR_GRAPH_CHALLENGES[challengeIdx];
  const handleCheckChallenge = () => {
    const targetSlope = frac(currentChallenge.targetRise, currentChallenge.targetRun);
    const slopeMatches = eqFrac(slopeFrac, targetSlope);
    const bMatches = initialValue === currentChallenge.targetB;
    if (slopeMatches && bMatches) {
      setChallengeStatus('correct');
      onCompleteChallenge?.();
    } else {
      setChallengeStatus('incorrect');
    }
  };

  const gridLines = Array.from({ length: span + 1 }, (_, i) => minCoord + i);

  return (
    <div className="space-y-6">
      {/* Header + Presets */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Ontario Grade 8 <span aria-hidden="true">·</span> Strand C1.2, C1.3 &amp; C1.4{' '}
            <span aria-hidden="true">·</span> Linear Relations Graphic Tool
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Rise, Run &amp; Initial Value Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Drag the <strong className="text-amber-800">Initial Value (0, b)</strong> along the y-axis or drag the{' '}
            <strong className="text-sky-800">Slope Handle</strong> directly on the grid to build any linear graph{' '}
            <span className="font-mono font-semibold text-slate-900">y = mx + b</span>.
          </p>
        </div>

        {/* Preset Quick Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {LINEAR_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setRise(p.rise);
                setRun(p.run);
                setInitialValue(p.b);
                setChallengeStatus('idle');
              }}
              className="px-3 py-1.5 text-xs font-mono font-medium bg-white border border-slate-200 hover:border-sky-500 hover:text-sky-800 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Interactive 4-Quadrant Graphic Tool + First Differences Table (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            {/* Live Equation + Slope Readout Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-slate-900 font-mono">
                <span className="text-xl italic font-serif font-semibold">y</span>
                <span className="text-xl font-bold text-slate-400">=</span>
                {slopeFrac.num === 0 ? (
                  <span className="text-xl font-bold text-amber-700 tabular-nums">{initialValue}</span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-0.5 text-sky-800">
                      {slopeFrac.num === 1 && slopeFrac.den === 1 ? null : slopeFrac.num === -1 &&
                        slopeFrac.den === 1 ? (
                        <span className="text-xl font-bold">−</span>
                      ) : (
                        <FractionView value={slopeFrac} size="lg" />
                      )}
                      <span className="text-xl italic font-serif font-semibold">x</span>
                    </span>
                    {initialValue !== 0 && (
                      <>
                        <span className="text-xl font-bold text-slate-400">{initialValue > 0 ? '+' : '−'}</span>
                        <span className="text-xl font-bold text-amber-700 tabular-nums">{Math.abs(initialValue)}</span>
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                <span className="text-slate-600">
                  Rate <span className="font-mono font-semibold text-emerald-800">Rise {rise >= 0 ? `+${rise}` : rise}</span>{' '}
                  /{' '}
                  <span className="font-mono font-semibold text-sky-800">Run +{run}</span>
                </span>
                <span className="text-slate-600">
                  Initial Value{' '}
                  <span className="font-mono font-semibold text-amber-800">b = {initialValue}</span>
                </span>
                <span className="text-slate-500">
                  {initialValue === 0 ? 'Proportional (through origin)' : 'Linear Non-Proportional'}
                </span>
              </div>
            </div>

            {/* Interactive 4-Quadrant SVG Graph */}
            <div className="mt-4 select-none">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${width} ${height}`}
                className={`w-full h-auto touch-none ${
                  dragHandle ? 'cursor-grabbing' : testPinMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
                role="img"
                aria-label={`Interactive 4-quadrant linear graph with rise ${rise}, run ${run}, and initial value ${initialValue}`}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDragHandle(null)}
                onPointerCancel={() => setDragHandle(null)}
                onClick={handleCanvasClick}
              >
                <defs>
                  <clipPath id="linear-plot-clip">
                    <rect x={padL} y={padT} width={plotW} height={plotH} />
                  </clipPath>
                </defs>

                {/* Plot Canvas */}
                <rect x={padL} y={padT} width={plotW} height={plotH} fill="#F8FAFC" rx={4} />

                {/* Grid Lines & Axis Labels */}
                {gridLines.map((val) => {
                  const x = toSvgX(val);
                  const y = toSvgY(val);
                  const isAxis = val === 0;
                  const showNum = val % 2 === 0;
                  return (
                    <g key={val}>
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={padT + plotH}
                        stroke={isAxis ? '#334155' : '#E2E8F0'}
                        strokeWidth={isAxis ? 1.8 : 1}
                      />
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke={isAxis ? '#334155' : '#E2E8F0'}
                        strokeWidth={isAxis ? 1.8 : 1}
                      />
                      {showNum && val !== 0 && (
                        <>
                          <text
                            x={x}
                            y={toSvgY(0) + 15}
                            textAnchor="middle"
                            className="fill-slate-500 text-[10.5px] font-mono tabular-nums pointer-events-none"
                          >
                            {val}
                          </text>
                          <text
                            x={toSvgX(0) - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            className="fill-slate-500 text-[10.5px] font-mono tabular-nums pointer-events-none"
                          >
                            {val}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Axis Titles */}
                <text x={padL + plotW - 4} y={toSvgY(0) - 7} textAnchor="end" className="fill-slate-700 text-[12px] font-serif italic font-bold">
                  x
                </text>
                <text x={toSvgX(0) + 10} y={padT + 14} textAnchor="start" className="fill-slate-700 text-[12px] font-serif italic font-bold">
                  y
                </text>

                {/* Clipped Plot Geometries */}
                <g clipPath="url(#linear-plot-clip)">
                  {/* Optional Proportional Reference Line y = mx (b = 0) */}
                  {showProportionalRef && initialValue !== 0 && propSegment && (
                    <g>
                      <line
                        x1={toSvgX(propSegment.p1.x)}
                        y1={toSvgY(propSegment.p1.y)}
                        x2={toSvgX(propSegment.p2.x)}
                        y2={toSvgY(propSegment.p2.y)}
                        stroke="#94A3B8"
                        strokeWidth={2}
                        strokeDasharray="6 5"
                      />
                      {/* Vertical Shift Arrow from (0, 0) to (0, b) */}
                      <line
                        x1={toSvgX(0) - 10}
                        y1={toSvgY(0)}
                        x2={toSvgX(0) - 10}
                        y2={toSvgY(initialValue)}
                        stroke="#D97706"
                        strokeWidth={2.5}
                      />
                    </g>
                  )}

                  {/* Repeating Rise & Run Staircase Triangles */}
                  {staircaseSteps.map((st, idx) => {
                    const sx1 = toSvgX(st.x1);
                    const sy1 = toSvgY(st.y1);
                    const sx2 = toSvgX(st.x2);
                    const sy2 = toSvgY(st.y2);

                    return (
                      <g key={idx} opacity={st.primary ? 1 : 0.45}>
                        {/* Triangle Fill */}
                        <polygon
                          points={`${sx1},${sy1} ${sx2},${sy1} ${sx2},${sy2}`}
                          fill={rise < 0 ? '#F43F5E' : '#0EA5E9'}
                          fillOpacity={st.primary ? 0.14 : 0.08}
                        />
                        {/* Run horizontal leg */}
                        <line
                          x1={sx1}
                          y1={sy1}
                          x2={sx2}
                          y2={sy1}
                          stroke="#0284C7"
                          strokeWidth={st.primary ? 2.5 : 1.5}
                          strokeDasharray={st.primary ? undefined : '4 3'}
                        />
                        {/* Rise vertical leg */}
                        <line
                          x1={sx2}
                          y1={sy1}
                          x2={sx2}
                          y2={sy2}
                          stroke={rise < 0 ? '#BE123C' : '#047857'}
                          strokeWidth={st.primary ? 2.5 : 1.5}
                        />

                        {/* Primary Triangle Labels */}
                        {st.primary && (
                          <>
                            <text
                              x={(sx1 + sx2) / 2}
                              y={rise >= 0 ? sy1 + 15 : sy1 - 7}
                              textAnchor="middle"
                              className="fill-sky-800 text-[11px] font-mono font-bold tabular-nums pointer-events-none"
                            >
                              Run +{run}
                            </text>
                            <text
                              x={sx2 + 7}
                              y={(sy1 + sy2) / 2 + 4}
                              textAnchor="start"
                              className={`text-[11px] font-mono font-bold tabular-nums pointer-events-none ${
                                rise < 0 ? 'fill-rose-700' : 'fill-emerald-800'
                              }`}
                            >
                              Rise {rise >= 0 ? `+${rise}` : rise}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}

                  {/* Primary Linear Line */}
                  {mainSegment && (
                    <line
                      x1={toSvgX(mainSegment.p1.x)}
                      y1={toSvgY(mainSegment.p1.y)}
                      x2={toSvgX(mainSegment.p2.x)}
                      y2={toSvgY(mainSegment.p2.y)}
                      stroke="#0F172A"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  )}
                </g>

                {/* Draggable Handle 1: Initial Value (0, b) */}
                <g
                  className="cursor-ns-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setDragHandle('initial');
                    svgRef.current?.setPointerCapture(e.pointerId);
                  }}
                >
                  <circle cx={toSvgX(0)} cy={toSvgY(initialValue)} r={13} fill="#D97706" fillOpacity={0.2} />
                  <circle
                    cx={toSvgX(0)}
                    cy={toSvgY(initialValue)}
                    r={7}
                    fill="#D97706"
                    stroke="#FFFFFF"
                    strokeWidth={2.5}
                  />
                  <rect
                    x={toSvgX(0) - 94}
                    y={Math.max(padT + 4, toSvgY(initialValue) - 13)}
                    width={80}
                    height={22}
                    rx={5}
                    fill="#92400E"
                  />
                  <text
                    x={toSvgX(0) - 54}
                    y={Math.max(padT + 4, toSvgY(initialValue) - 13) + 14.5}
                    textAnchor="middle"
                    className="fill-white text-[10.5px] font-mono font-semibold tabular-nums pointer-events-none"
                  >
                    b = (0, {initialValue})
                  </text>
                </g>

                {/* Draggable Handle 2: Rise/Run Point (run, b + rise) */}
                {handle2Visible && (
                  <g
                    className="cursor-move"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDragHandle('slope');
                      svgRef.current?.setPointerCapture(e.pointerId);
                    }}
                  >
                    <circle cx={toSvgX(handle2X)} cy={toSvgY(handle2Y)} r={13} fill="#0284C7" fillOpacity={0.2} />
                    <circle
                      cx={toSvgX(handle2X)}
                      cy={toSvgY(handle2Y)}
                      r={7}
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth={2.5}
                    />
                    <text
                      x={toSvgX(handle2X) + (handle2X > 5 ? -10 : 12)}
                      y={toSvgY(handle2Y) - 10}
                      textAnchor={handle2X > 5 ? 'end' : 'start'}
                      className="fill-sky-900 text-[11px] font-mono font-bold tabular-nums pointer-events-none"
                    >
                      ({handle2X}, {handle2Y})
                    </text>
                  </g>
                )}

                {/* Optional User Test Pin */}
                {testPin && testPinEval && (
                  <g>
                    <circle
                      cx={toSvgX(testPin.x)}
                      cy={toSvgY(testPin.y)}
                      r={6.5}
                      fill={testPinEval.onLine ? '#047857' : '#BE123C'}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  </g>
                )}
              </svg>

              {/* Helper Bar beneath Graph */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Drag the <strong className="text-amber-800">amber dot</strong> vertically for initial value{' '}
                  <span className="font-mono">b</span>, or the <strong className="text-sky-800">blue dot</strong> to
                  adjust Rise &amp; Run.
                </span>
                {testPin && testPinEval && (
                  <span
                    className={`font-mono font-semibold ${
                      testPinEval.onLine ? 'text-emerald-800' : 'text-rose-700'
                    }`}
                  >
                    Test Pin ({testPin.x}, {testPin.y}):{' '}
                    {testPinEval.onLine
                      ? 'ON the line'
                      : `OFF line (expected y = ${formatDecimal(testPinEval.expectedY, 2)})`}
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Table of Values & First Differences */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-slate-900">Table of Values &amp; Constant First Differences</h2>
              <span className="text-xs font-mono text-slate-500">
                Every +{run} in x changes y by {rise >= 0 ? `+${rise}` : rise}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-4">x</th>
                    <th className="py-2 pr-4">y = mx + b</th>
                    <th className="py-2 pr-4">Run (Δx)</th>
                    <th className="py-2 pr-4">Rise (Δy)</th>
                    <th className="py-2">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {tableRows.map((row, idx) => (
                    <tr key={row.x} className={row.isInitial ? 'bg-amber-50/70 font-semibold text-slate-900' : 'text-slate-700'}>
                      <td className="py-2.5 pr-4">{row.x}</td>
                      <td className="py-2.5 pr-4">{row.y}</td>
                      <td className="py-2.5 pr-4 text-sky-800">{idx === 0 ? '—' : `+${run}`}</td>
                      <td className={`py-2.5 pr-4 ${rise < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>
                        {idx === 0 ? '—' : rise >= 0 ? `+${rise}` : rise}
                      </td>
                      <td className="py-2.5 font-sans text-xs text-slate-600">
                        {row.isInitial
                          ? `Initial Value (y-intercept at x = 0)`
                          : idx === 2
                          ? `1 step right (+${run}) & ${rise >= 0 ? `up +${rise}` : `down ${rise}`}`
                          : `Point (${row.x}, ${row.y})`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* RIGHT ZONE: Rise / Run / Initial Value Sliders & Match Challenge (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Slope &amp; Initial Value Controls</h2>
              <button
                type="button"
                onClick={() => {
                  setRise(2);
                  setRun(3);
                  setInitialValue(2);
                  setTestPin(null);
                  setChallengeStatus('idle');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {/* Slope Fraction Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">Slope (Rate of Change)</div>
                <div className="mt-1 flex items-center gap-2 font-mono text-sm font-semibold text-slate-900">
                  <span>m =</span>
                  <span className={rise < 0 ? 'text-rose-700' : 'text-emerald-700'}>Rise</span>
                  <span>/</span>
                  <span className="text-sky-700">Run</span>
                  <span>=</span>
                  <FractionView value={slopeFrac} size="md" className="text-slate-900" />
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-[11px] text-slate-500">Decimal</div>
                <div className="text-sm font-bold text-slate-900">{formatDecimal(slopeDecimal, 2)}</div>
              </div>
            </div>

            {/* Slider: Rise (Δy) */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="slider-rise" className="text-sm font-medium text-slate-800">
                  Rise (<span className="font-mono">Δy</span>, vertical change)
                </label>
                <span
                  className={`text-sm font-mono tabular-nums font-bold ${
                    rise < 0 ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {rise > 0 ? `+${rise}` : rise} units
                </span>
              </div>
              <input
                id="slider-rise"
                type="range"
                min={-7}
                max={7}
                step={1}
                value={rise}
                onChange={(e) => {
                  setRise(Number(e.target.value));
                  setChallengeStatus('idle');
                }}
                className="w-full math-slider"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>−7 (down)</span>
                <span>0 (flat)</span>
                <span>+7 (up)</span>
              </div>
            </div>

            {/* Slider: Run (Δx) */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="slider-run" className="text-sm font-medium text-slate-800">
                  Run (<span className="font-mono">Δx</span>, horizontal step)
                </label>
                <span className="text-sm font-mono tabular-nums font-bold text-sky-700">+{run} units</span>
              </div>
              <input
                id="slider-run"
                type="range"
                min={1}
                max={7}
                step={1}
                value={run}
                onChange={(e) => {
                  setRun(Number(e.target.value));
                  setChallengeStatus('idle');
                }}
                className="w-full math-slider"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>+1</span>
                <span>+4</span>
                <span>+7</span>
              </div>
            </div>

            {/* Slider: Initial Value (b) */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="slider-b" className="text-sm font-medium text-slate-800">
                  Initial Value (<span className="font-mono">b</span>, y-intercept)
                </label>
                <span className="text-sm font-mono tabular-nums font-bold text-amber-800">(0, {initialValue})</span>
              </div>
              <input
                id="slider-b"
                type="range"
                min={-7}
                max={7}
                step={1}
                value={initialValue}
                onChange={(e) => {
                  setInitialValue(Number(e.target.value));
                  setChallengeStatus('idle');
                }}
                className="w-full math-slider"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>−7</span>
                <span>0 (Origin)</span>
                <span>+7</span>
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* Graph Overlay Toggles */}
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showStaircase}
                  onChange={(e) => setShowStaircase(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">Show Rise / Run Staircase</strong>
                  Repeats congruent slope triangles across the full line.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showProportionalRef}
                  onChange={(e) => setShowProportionalRef(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">Compare Proportional Shift (b = 0)</strong>
                  Shows how initial value <span className="font-mono">b</span> translates <span className="font-mono">y = mx</span> vertically.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={testPinMode}
                  onChange={(e) => {
                    setTestPinMode(e.target.checked);
                    if (!e.target.checked) setTestPin(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">Click Grid to Test Coordinates</strong>
                  Drop a pin on any grid point to check if it satisfies <span className="font-mono">y = mx + b</span>.
                </span>
              </label>
            </div>
          </section>

          {/* Match the Target Graph Challenge */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Graphing Challenge {challengeIdx + 1} of {LINEAR_GRAPH_CHALLENGES.length}
                </p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">{currentChallenge.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setChallengeIdx((i) => (i + 1) % LINEAR_GRAPH_CHALLENGES.length);
                  setChallengeStatus('idle');
                  setShowChallengeHint(false);
                }}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                Next Challenge
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{currentChallenge.prompt}</p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCheckChallenge}
                className="flex-1 py-2 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Check My Graph
              </button>
              <button
                type="button"
                onClick={() => setShowChallengeHint((h) => !h)}
                className="py-2 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Hint
              </button>
            </div>

            {showChallengeHint && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                {currentChallenge.hint}
              </p>
            )}

            {challengeStatus === 'correct' && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Graph Matched!</strong> Your line has the exact required slope (
                  <span className="font-mono">
                    {rise}/{run}
                  </span>
                  ) and initial value (<span className="font-mono">b = {initialValue}</span>).
                </div>
              </div>
            )}

            {challengeStatus === 'incorrect' && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed"
              >
                <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Not a match yet.</strong> Double-check both your initial value{' '}
                  <span className="font-mono">(0, b)</span> and your <span className="font-mono">Rise / Run</span>{' '}
                  ratio.
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
