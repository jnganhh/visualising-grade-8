import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { PROPORTION_SCENARIOS, ProportionScenario } from '../data/curriculum';
import { formatDecimal, parseRationalInput, toNumber } from '../utils/math';

interface ProportionsLabProps {
  onCompleteCheck?: () => void;
}

export const ProportionsLab: React.FC<ProportionsLabProps> = ({ onCompleteCheck }) => {
  const [scenarioId, setScenarioId] = useState<string>(PROPORTION_SCENARIOS[0].id);
  const scenario: ProportionScenario =
    PROPORTION_SCENARIOS.find((s) => s.id === scenarioId) ?? PROPORTION_SCENARIOS[0];

  const [k, setK] = useState<number>(scenario.defaultK);
  const [selectedX, setSelectedX] = useState<number>(scenario.defaultX);
  const [showSlopeTriangle, setShowSlopeTriangle] = useState<boolean>(true);
  const [showNonProportional, setShowNonProportional] = useState<boolean>(false);

  // Quick check state
  const [checkInput, setCheckInput] = useState<string>('');
  const [checkFeedback, setCheckFeedback] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleScenarioChange = (next: ProportionScenario) => {
    setScenarioId(next.id);
    setK(next.defaultK);
    setSelectedX(next.defaultX);
    setCheckInput('');
    setCheckFeedback('idle');
    setShowHint(false);
  };

  const currentY = Number((k * selectedX).toFixed(4));
  const nonPropB = scenario.defaultNonPropB;
  const nonPropY = Number((k * selectedX + nonPropB).toFixed(4));

  // Graph coordinate dimensions
  const width = 580;
  const height = 340;
  const padL = 62;
  const padR = 28;
  const padT = 26;
  const padB = 48;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxX = scenario.maxX;
  const maxY = useMemo(() => {
    const raw = scenario.maxK * scenario.maxX + (showNonProportional ? nonPropB : 0);
    if (raw <= 12) return 12;
    if (raw <= 25) return 25;
    if (raw <= 50) return 50;
    if (raw <= 100) return 100;
    return Math.ceil(raw / 100) * 100;
  }, [scenario.maxK, scenario.maxX, showNonProportional, nonPropB]);

  const toSvgX = (xVal: number) => padL + (xVal / maxX) * plotW;
  const toSvgY = (yVal: number) => padT + plotH - (yVal / maxY) * plotH;

  const updateXFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = width / rect.width;
    const localX = (clientX - rect.left) * scaleX;
    const ratio = (localX - padL) / plotW;
    const clamped = Math.max(0, Math.min(maxX, ratio * maxX));
    // Snap to 0.5 increments for clean Grade 8 inspection
    const snapped = Math.round(clamped * 2) / 2;
    setSelectedX(snapped);
  };

  // Determine proportional line endpoint clipped to chart box
  const propEndX = Math.min(maxX, maxY / k);
  const propEndY = k * propEndX;

  const nonPropEndX = Math.min(maxX, Math.max(0, (maxY - nonPropB) / k));
  const nonPropEndY = k * nonPropEndX + nonPropB;

  // Slope triangle anchor at x = 1 -> x = 2 (or 0 -> 1 if maxX small)
  const triX1 = selectedX >= 2 && selectedX <= maxX - 1 ? Math.floor(selectedX) - 1 : 1;
  const triX2 = triX1 + 1;
  const triY1 = k * triX1;
  const triY2 = k * triX2;
  const canShowSlopeTri = showSlopeTriangle && triX2 <= maxX && triY2 <= maxY;

  // Ratio table rows
  const tableXs = useMemo(() => {
    const base = [0, 1, 2, 3, 4];
    const filtered = base.filter((v) => v <= maxX);
    if (!filtered.includes(selectedX) && selectedX <= maxX) {
      filtered.push(selectedX);
      filtered.sort((a, b) => a - b);
    }
    return filtered;
  }, [maxX, selectedX]);

  // Quick Check target question (predict y for a specific x not currently selected)
  const challengeX = scenario.maxX;
  const expectedChallengeY = Number((k * challengeX).toFixed(3));

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRationalInput(checkInput);
    if (!parsed) {
      setCheckFeedback('incorrect');
      return;
    }
    const val = toNumber(parsed);
    if (Math.abs(val - expectedChallengeY) < 0.01) {
      setCheckFeedback('correct');
      onCompleteCheck?.();
    } else {
      setCheckFeedback('incorrect');
    }
  };

  // Visual bar segments (capped cleanly for tape diagram legibility)
  const unitBarPct = Math.min(100, Math.max(14, (k / scenario.maxK) * 88));
  const scaledCopies = Math.min(6, Math.max(1, Math.floor(selectedX)));
  const hasFractionalCopy = selectedX - Math.floor(selectedX) > 0.01 && Math.floor(selectedX) < 6;

  // Y-axis tick values
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxY * t * 10) / 10);
  const xTicks = Array.from({ length: maxX + 1 }, (_, i) => i);

  return (
    <div className="space-y-6">
      {/* Lab Heading + Scenario Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Ontario Grade 8 <span aria-hidden="true">·</span> Strand B2.8 &amp; C1.2 <span aria-hidden="true">·</span>{' '}
            Proportional Relationships
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Proportional Graphs &amp; Real-World Ratios
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Drag the point on the graph or adjust the unit rate <span className="font-mono italic font-semibold">k</span>{' '}
            to observe how every proportional relationship forms a straight line through the origin{' '}
            <span className="font-mono tabular-nums">(0, 0)</span>.
          </p>
        </div>

        {/* Interactive Scenario Filter Bar */}
        <div
          role="tablist"
          aria-label="Real-world ratio scenarios"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
        >
          {PROPORTION_SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => handleScenarioChange(item)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.title.replace('Ontario ', '').replace(' Express Speed', ' Speed').replace(' Market', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout: 65% Stage / 35% Control & Practice Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: Interactive Stage (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Interactive Coordinate Graph Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{scenario.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{scenario.context}</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-4 h-0.5 bg-sky-600" aria-hidden="true" />
                  <span>
                    Proportional: <span className="font-mono tabular-nums text-slate-900">y = {formatDecimal(k)}x</span>
                  </span>
                </span>
                {showNonProportional && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block w-4 h-0.5 border-t-2 border-dashed border-amber-600"
                      aria-hidden="true"
                    />
                    <span>
                      Non-Proportional:{' '}
                      <span className="font-mono tabular-nums text-amber-800">
                        y = {formatDecimal(k)}x + {nonPropB}
                      </span>
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Interactive SVG Coordinate Plane */}
            <div className="mt-4 select-none">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto cursor-crosshair touch-none"
                role="img"
                aria-label={`Interactive proportional graph for ${scenario.title} showing y equals ${k} times x`}
                onPointerDown={(e) => {
                  setIsDragging(true);
                  (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
                  updateXFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDragging) updateXFromClientX(e.clientX);
                }}
                onPointerUp={() => setIsDragging(false)}
                onPointerCancel={() => setIsDragging(false)}
              >
                {/* Plot Background */}
                <rect x={padL} y={padT} width={plotW} height={plotH} fill="#F8FAFC" rx={4} />

                {/* Horizontal Grid Lines & Y Ticks */}
                {yTicks.map((val) => {
                  const yPos = toSvgY(val);
                  return (
                    <g key={`y-${val}`}>
                      <line
                        x1={padL}
                        y1={yPos}
                        x2={padL + plotW}
                        y2={yPos}
                        stroke={val === 0 ? '#64748B' : '#E2E8F0'}
                        strokeWidth={val === 0 ? 1.5 : 1}
                      />
                      <text
                        x={padL - 10}
                        y={yPos + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[11px] font-mono tabular-nums"
                      >
                        {formatDecimal(val, 1)}
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Grid Lines & X Ticks */}
                {xTicks.map((val) => {
                  const xPos = toSvgX(val);
                  return (
                    <g key={`x-${val}`}>
                      <line
                        x1={xPos}
                        y1={padT}
                        x2={xPos}
                        y2={padT + plotH}
                        stroke={val === 0 ? '#64748B' : '#E2E8F0'}
                        strokeWidth={val === 0 ? 1.5 : 1}
                      />
                      <text
                        x={xPos}
                        y={padT + plotH + 18}
                        textAnchor="middle"
                        className="fill-slate-500 text-[11px] font-mono tabular-nums"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Axis Titles */}
                <text
                  x={padL + plotW / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-700 text-[12px] font-semibold"
                >
                  {scenario.xLabel} ({scenario.xUnit})
                </text>
                <text
                  x={18}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90, 18, ${padT + plotH / 2})`}
                  className="fill-slate-700 text-[12px] font-semibold"
                >
                  {scenario.yLabel} ({scenario.yUnit})
                </text>

                {/* Non-Proportional Comparison Line (optional) */}
                {showNonProportional && (
                  <g>
                    <line
                      x1={toSvgX(0)}
                      y1={toSvgY(nonPropB)}
                      x2={toSvgX(nonPropEndX)}
                      y2={toSvgY(nonPropEndY)}
                      stroke="#D97706"
                      strokeWidth={2.5}
                      strokeDasharray="6 5"
                    />
                    <circle cx={toSvgX(0)} cy={toSvgY(nonPropB)} r={4.5} fill="#D97706" />
                    <text
                      x={toSvgX(0) + 8}
                      y={toSvgY(nonPropB) - 6}
                      className="fill-amber-800 text-[11px] font-mono font-semibold"
                    >
                      (0, {nonPropB}) ≠ Origin
                    </text>
                    {nonPropY <= maxY && (
                      <circle
                        cx={toSvgX(selectedX)}
                        cy={toSvgY(nonPropY)}
                        r={5}
                        fill="#FFFFFF"
                        stroke="#D97706"
                        strokeWidth={2.5}
                      />
                    )}
                  </g>
                )}

                {/* Unit-Rate Slope Triangle (Rise / Run) */}
                {canShowSlopeTri && (
                  <g>
                    <polygon
                      points={`${toSvgX(triX1)},${toSvgY(triY1)} ${toSvgX(triX2)},${toSvgY(triY1)} ${toSvgX(
                        triX2
                      )},${toSvgY(triY2)}`}
                      fill="#0EA5E9"
                      fillOpacity={0.12}
                    />
                    {/* Run horizontal segment */}
                    <line
                      x1={toSvgX(triX1)}
                      y1={toSvgY(triY1)}
                      x2={toSvgX(triX2)}
                      y2={toSvgY(triY1)}
                      stroke="#0369A1"
                      strokeWidth={1.75}
                      strokeDasharray="3 3"
                    />
                    {/* Rise vertical segment */}
                    <line
                      x1={toSvgX(triX2)}
                      y1={toSvgY(triY1)}
                      x2={toSvgX(triX2)}
                      y2={toSvgY(triY2)}
                      stroke="#047857"
                      strokeWidth={2}
                    />
                    <text
                      x={(toSvgX(triX1) + toSvgX(triX2)) / 2}
                      y={toSvgY(triY1) + 14}
                      textAnchor="middle"
                      className="fill-sky-800 text-[10.5px] font-mono font-semibold"
                    >
                      Run +1
                    </text>
                    <text
                      x={toSvgX(triX2) + 6}
                      y={(toSvgY(triY1) + toSvgY(triY2)) / 2 + 4}
                      textAnchor="start"
                      className="fill-emerald-800 text-[10.5px] font-mono font-semibold"
                    >
                      Rise +{formatDecimal(k)}
                    </text>
                  </g>
                )}

                {/* Primary Proportional Ray y = kx */}
                <line
                  x1={toSvgX(0)}
                  y1={toSvgY(0)}
                  x2={toSvgX(propEndX)}
                  y2={toSvgY(propEndY)}
                  stroke="#0284C7"
                  strokeWidth={3}
                  strokeLinecap="round"
                />

                {/* Origin Marker (0, 0) */}
                <circle cx={toSvgX(0)} cy={toSvgY(0)} r={5} fill="#0F172A" />
                <text
                  x={toSvgX(0) + 8}
                  y={toSvgY(0) - 8}
                  className="fill-slate-800 text-[10.5px] font-mono font-semibold"
                >
                  (0, 0) Origin
                </text>

                {/* Active Draggable Point & Projection Guides */}
                {currentY <= maxY && (
                  <g>
                    <line
                      x1={toSvgX(selectedX)}
                      y1={toSvgY(0)}
                      x2={toSvgX(selectedX)}
                      y2={toSvgY(currentY)}
                      stroke="#0284C7"
                      strokeWidth={1.25}
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={toSvgX(0)}
                      y1={toSvgY(currentY)}
                      x2={toSvgX(selectedX)}
                      y2={toSvgY(currentY)}
                      stroke="#0284C7"
                      strokeWidth={1.25}
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={toSvgX(selectedX)}
                      cy={toSvgY(currentY)}
                      r={10}
                      fill="#0284C7"
                      fillOpacity={0.18}
                    />
                    <circle
                      cx={toSvgX(selectedX)}
                      cy={toSvgY(currentY)}
                      r={6}
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                    {/* Coordinate Callout Box */}
                    <g
                      transform={`translate(${
                        toSvgX(selectedX) > width - 150 ? toSvgX(selectedX) - 118 : toSvgX(selectedX) + 12
                      }, ${Math.max(padT + 8, toSvgY(currentY) - 34)})`}
                    >
                      <rect
                        x={0}
                        y={0}
                        width={106}
                        height={26}
                        rx={6}
                        fill="#0F172A"
                      />
                      <text
                        x={53}
                        y={17}
                        textAnchor="middle"
                        className="fill-white text-[11px] font-mono font-semibold tabular-nums"
                      >
                        ({formatDecimal(selectedX)}, {formatDecimal(currentY)})
                      </text>
                    </g>
                  </g>
                )}
              </svg>
              <p className="text-xs text-slate-500 mt-2">
                Click or drag across the coordinate plane to inspect any point along the proportional line.
              </p>
            </div>
          </section>

          {/* Visual Scaling Bars (Tape Diagram) & Ratio Table */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Visual Ratio Scaling Bars</h2>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  Scale Factor: ×{formatDecimal(selectedX)}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Multiplying {scenario.xLabel.toLowerCase()} by{' '}
                <span className="font-mono font-semibold text-slate-800">{formatDecimal(selectedX)}</span> scales{' '}
                {scenario.yLabel.toLowerCase()} by the exact same factor.
              </p>

              {/* Unit Rate Bar (1 : k) */}
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 text-xs font-medium text-slate-700">
                    Unit Rate (1 {scenario.xUnit})
                  </div>
                  <div className="col-span-8 sm:col-span-9">
                    <div className="h-9 w-full bg-slate-100 rounded-md overflow-hidden flex items-center p-1">
                      <div
                        className="h-full bg-emerald-600 text-white rounded flex items-center justify-center px-2 text-xs font-mono tabular-nums font-semibold transition-all duration-150"
                        style={{ width: `${Math.max(18, unitBarPct / Math.max(1, Math.min(4, selectedX)))}%` }}
                      >
                        {formatDecimal(k)} {scenario.yUnit}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scaled Quantity Bar (x : kx) */}
                <div className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 sm:col-span-3 text-xs font-medium text-slate-900">
                    Scaled ({formatDecimal(selectedX)} {scenario.xUnit})
                  </div>
                  <div className="col-span-8 sm:col-span-9">
                    {selectedX === 0 ? (
                      <div className="h-9 w-full bg-slate-100 rounded-md flex items-center px-3 text-xs font-mono text-slate-500">
                        0 {scenario.yUnit} — Proportional origin (0, 0)
                      </div>
                    ) : (
                      <div className="h-9 w-full bg-slate-100 rounded-md overflow-hidden flex items-center gap-1 p-1">
                        {Array.from({ length: scaledCopies }).map((_, idx) => (
                          <div
                            key={idx}
                            className="h-full flex-1 bg-sky-600 text-white rounded flex items-center justify-center text-[11px] font-mono tabular-nums font-semibold truncate px-1"
                            title={`Unit ${idx + 1}: ${formatDecimal(k)} ${scenario.yUnit}`}
                          >
                            +{formatDecimal(k)}
                          </div>
                        ))}
                        {hasFractionalCopy && (
                          <div
                            className="h-full bg-sky-400 text-slate-950 rounded flex items-center justify-center text-[11px] font-mono tabular-nums font-semibold px-2"
                            style={{ flex: selectedX - Math.floor(selectedX) }}
                          >
                            +{formatDecimal((selectedX - Math.floor(selectedX)) * k)}
                          </div>
                        )}
                        {selectedX > 6 && (
                          <div className="h-full bg-sky-800 text-white rounded flex items-center justify-center text-[11px] font-mono tabular-nums font-semibold px-2 shrink-0">
                            … Total {formatDecimal(currentY)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Divider */}
            <hr className="border-slate-200" />

            {/* Synchronized Ratio Table */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-base font-semibold text-slate-900">Constant Ratio Verification Table</h3>
                <span className="text-xs text-slate-500">
                  Test <span className="font-mono font-semibold text-slate-800">k = y ÷ x</span> on every row
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">
                        {scenario.xLabel} ({scenario.xUnit})
                      </th>
                      <th className="py-2.5 pr-4">
                        {scenario.yLabel} ({scenario.yUnit})
                      </th>
                      <th className="py-2.5 pr-4">Ratio y ÷ x</th>
                      {showNonProportional && (
                        <th className="py-2.5 text-amber-800">Non-Prop (kx + {nonPropB}) ÷ x</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {tableXs.map((xVal) => {
                      const yVal = Number((k * xVal).toFixed(3));
                      const npVal = Number((k * xVal + nonPropB).toFixed(3));
                      const isActive = Math.abs(xVal - selectedX) < 0.001;
                      return (
                        <tr
                          key={xVal}
                          onClick={() => setSelectedX(xVal)}
                          className={`cursor-pointer transition-colors ${
                            isActive ? 'bg-sky-50 text-slate-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <td className="py-2.5 pr-4">{formatDecimal(xVal)}</td>
                          <td className="py-2.5 pr-4">{formatDecimal(yVal)}</td>
                          <td className="py-2.5 pr-4">
                            {xVal === 0 ? (
                              <span className="text-slate-400 font-sans text-xs">Origin (0, 0)</span>
                            ) : (
                              <span className="text-emerald-700 font-semibold">
                                {formatDecimal(yVal)} ÷ {formatDecimal(xVal)} = {formatDecimal(k)}
                              </span>
                            )}
                          </td>
                          {showNonProportional && (
                            <td className="py-2.5 text-amber-800">
                              {xVal === 0 ? (
                                <span className="font-sans text-xs">y = {nonPropB} (not 0)</span>
                              ) : (
                                <span>
                                  {formatDecimal(npVal)} ÷ {formatDecimal(xVal)} = {formatDecimal(npVal / xVal, 2)}
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT ZONE: Control & Concept Deck (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Interactive Controls */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Relationship Controls</h2>
              <button
                type="button"
                onClick={() => {
                  setK(scenario.defaultK);
                  setSelectedX(scenario.defaultX);
                  setShowNonProportional(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {/* Live Equation Summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Proportional Equation</div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-900">
                y = <span className="text-sky-700">{formatDecimal(k)}</span>x
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unit rate: <strong className="text-slate-900">{scenario.unitRateSentence(k)}</strong>.
              </p>
            </div>

            {/* Slider 1: Constant of Proportionality k */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-k" className="text-sm font-medium text-slate-800">
                  Constant of Proportionality (<span className="font-mono italic">k</span>)
                </label>
                <span className="text-sm font-mono tabular-nums font-semibold text-sky-700">
                  {formatDecimal(k)} {scenario.yUnit}/{scenario.xUnit.replace(/s$/, '')}
                </span>
              </div>
              <input
                id="slider-k"
                type="range"
                min={scenario.minK}
                max={scenario.maxK}
                step={scenario.stepK}
                value={k}
                onChange={(e) => {
                  setK(parseFloat(e.target.value));
                  setCheckFeedback('idle');
                }}
                className="w-full math-slider"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>{scenario.minK}</span>
                <span>{formatDecimal((scenario.minK + scenario.maxK) / 2)}</span>
                <span>{scenario.maxK}</span>
              </div>
            </div>

            {/* Slider 2: Selected Input x */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-x" className="text-sm font-medium text-slate-800">
                  {scenario.xLabel} (<span className="font-mono italic">x</span>)
                </label>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                  {formatDecimal(selectedX)} {scenario.xUnit} → {formatDecimal(currentY)} {scenario.yUnit}
                </span>
              </div>
              <input
                id="slider-x"
                type="range"
                min={0}
                max={scenario.maxX}
                step={0.5}
                value={selectedX}
                onChange={(e) => setSelectedX(parseFloat(e.target.value))}
                className="w-full math-slider"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>0 {scenario.xUnit}</span>
                <span>{scenario.maxX / 2}</span>
                <span>
                  {scenario.maxX} {scenario.xUnit}
                </span>
              </div>
            </div>

            <hr className="border-slate-200" />

            {/* Visual Overlay Toggles */}
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSlopeTriangle}
                  onChange={(e) => setShowSlopeTriangle(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">Show Rise / Run Unit Triangle</strong>
                  Highlights how moving right by 1 unit always rises by <span className="font-mono">k</span>.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNonProportional}
                  onChange={(e) => setShowNonProportional(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 block">Compare Non-Proportional (+{nonPropB})</strong>
                  {scenario.nonPropNote}
                </span>
              </label>
            </div>
          </section>

          {/* Interactive Real-World Quick Check */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Apply Your Understanding</p>
              <h2 className="text-base font-semibold text-slate-900 mt-0.5">Quick Ratio Check</h2>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              At a constant rate of{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {formatDecimal(k)} {scenario.yUnit}
              </strong>{' '}
              per 1 {scenario.xUnit.replace(/s$/, '')}, what is the total {scenario.yLabel.toLowerCase()} for{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {challengeX} {scenario.xUnit}
              </strong>
              ?
            </p>

            <form onSubmit={handleCheckAnswer} className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={checkInput}
                  onChange={(e) => {
                    setCheckInput(e.target.value);
                    if (checkFeedback !== 'idle') setCheckFeedback('idle');
                  }}
                  placeholder={`Enter ${scenario.yUnit}`}
                  aria-label={`Answer in ${scenario.yUnit}`}
                  className="flex-1 min-w-0 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-sky-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check
                </button>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Hide Hint' : 'Show Hint'}
                </button>
              </div>
            </form>

            {showHint && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                Use <span className="font-mono font-semibold">y = k × x</span>. Multiply{' '}
                <span className="font-mono tabular-nums">
                  {formatDecimal(k)} × {challengeX}
                </span>
                .
              </p>
            )}

            {checkFeedback === 'correct' && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Correct!</strong>{' '}
                  <span className="font-mono tabular-nums">
                    {formatDecimal(k)} × {challengeX} = {formatDecimal(expectedChallengeY)} {scenario.yUnit}
                  </span>
                  . Notice that ({challengeX}, {formatDecimal(expectedChallengeY)}) lies right on the line{' '}
                  <span className="font-mono">y = {formatDecimal(k)}x</span>.
                </div>
              </div>
            )}

            {checkFeedback === 'incorrect' && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed"
              >
                <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Not quite.</strong> Check the ratio formula{' '}
                  <span className="font-mono">y = k × x</span> or slide <span className="font-mono">x</span> to{' '}
                  {challengeX} on the graph to verify visually.
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
