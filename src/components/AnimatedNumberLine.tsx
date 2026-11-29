import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { Fraction, absFrac, formatDecimal, formatFractionText, toNumber } from '../utils/math';

export type NumberLineOp = '+' | '-' | '*' | '/';

interface AnimatedNumberLineProps {
  a: Fraction;
  b: Fraction;
  op: NumberLineOp;
  result: Fraction;
  isDivByZero?: boolean;
  commonDen?: number;
  title?: string;
  revealResult?: boolean;
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Evaluates a point (x, y) and tangent angle (deg) on a quadratic Bezier curve
 * M(x0, y0) Q(cx, cy) (x1, y1) at parameter t in [0, 1].
 */
function evalQuadBezier(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number) {
  const mt = 1 - t;
  const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
  const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
  const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
  const dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

/**
 * Splits a quadratic Bezier from 0 to t into its partial quadratic Bezier control points
 * using de Casteljau's algorithm so the drawn arc grows smoothly behind the moving arrow!
 */
function partialQuadPath(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const qx = x0 + (cx - x0) * c;
  const qy = y0 + (cy - y0) * c;
  const rx = cx + (x1 - cx) * c;
  const ry = cy + (y1 - cy) * c;
  const ex = qx + (rx - qx) * c;
  const ey = qy + (ry - qy) * c;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} Q ${qx.toFixed(2)} ${qy.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

export const AnimatedNumberLine: React.FC<AnimatedNumberLineProps> = ({
  a,
  b,
  op,
  result,
  isDivByZero = false,
  commonDen = 1,
  title = '02. Animated Number Line Model',
  revealResult = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  const valA = toNumber(a);
  const valB = toNumber(b);
  const valRes = isDivByZero ? 0 : toNumber(result);
  const effectiveDelta = op === '-' ? -valB : valB;

  const animKey = `${a.num}/${a.den}|${op}|${b.num}/${b.den}|${replayNonce}`;

  // Respect prefers-reduced-motion; otherwise smoothly auto-play on parameter change
  const reducedMotionRef = useRef(false);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    if (reducedMotionRef.current || isDivByZero) {
      setProgress(1);
      setIsPlaying(false);
      return;
    }
    setProgress(0);
    setIsPlaying(true);
  }, [animKey, isDivByZero]);

  // Animation duration scales cleanly with operation complexity
  const durationMs = useMemo(() => {
    if (op === '+' || op === '-') return 2200;
    if (op === '*') return a.num < 0 ? 2900 : 2300;
    return 2500;
  }, [op, a.num]);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    if (!isPlaying || isDivByZero) return;
    let rafId = 0;
    const startOffset = progressRef.current >= 0.999 ? 0 : progressRef.current;
    const startTime = performance.now() - startOffset * durationMs;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const next = Math.min(1, elapsed / durationMs);
      setProgress(next);
      if (next < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, durationMs, isDivByZero]);

  // Compute smart bounding window for all key visual landmarks
  const bounds = useMemo(() => {
    const pts: number[] = [0, valA];
    if (!isDivByZero) pts.push(valRes);
    if (op === '*') {
      // Include intermediate positive-multiplier position when a < 0 so reflection arc fits inside
      if (a.num < 0) pts.push(Math.abs(valA) * valB);
      pts.push(valB);
    }
    if (op === '/' && !isDivByZero) {
      pts.push(valB);
    }
    const minVal = Math.min(...pts);
    const maxVal = Math.max(...pts);

    const isFracMode = commonDen > 1 || a.den > 1 || b.den > 1;
    const pad = isFracMode ? 1 : 2;
    const defaultMin = isFracMode ? -2 : -8;
    const defaultMax = isFracMode ? 2 : 8;

    const minInt = Math.min(defaultMin, Math.floor(minVal) - pad);
    const maxInt = Math.max(defaultMax, Math.ceil(maxVal) + pad);
    return {
      min: Math.max(-60, minInt),
      max: Math.min(60, maxInt),
    };
  }, [valA, valB, valRes, op, a.num, a.den, b.den, commonDen, isDivByZero]);

  const svgW = 660;
  const svgH = 204;
  const padL = 36;
  const padR = 36;
  const trackW = svgW - padL - padR;
  const axisY = 132;
  const span = Math.max(1, bounds.max - bounds.min);

  const toX = (v: number) => {
    const clamped = Math.max(bounds.min, Math.min(bounds.max, v));
    return padL + ((clamped - bounds.min) / span) * trackW;
  };

  // Determine tick density cleanly so labels never overlap
  const labelStep = span > 45 ? 10 : span > 26 ? 5 : span > 15 ? 2 : 1;
  const subDiv =
    commonDen > 1 && commonDen <= 6 && span <= 6
      ? commonDen
      : commonDen > 1 && commonDen <= 4 && span <= 8
      ? commonDen
      : commonDen > 1 && span <= 10
      ? 2
      : 1;

  // Build discrete step checkpoints for the "Step" button
  const stepStops = useMemo(() => {
    if (op === '+' || op === '-') return [0, 0.28, 0.64, 1];
    if (op === '*') return a.num < 0 ? [0, 0.32, 0.62, 1] : [0, 0.33, 0.66, 1];
    return [0, 0.22, 0.6, 0.9, 1];
  }, [op, a.num]);

  const handleStepForward = () => {
    setIsPlaying(false);
    const nextStop = stepStops.find((s) => s > progress + 0.02);
    setProgress(nextStop ?? 0);
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else if (progress >= 0.99) {
      setProgress(0);
      setReplayNonce((n) => n + 1);
      setIsPlaying(true);
    } else {
      setIsPlaying(true);
    }
  };

  // ---------------- OPERATION 1: ADDITION & SUBTRACTION HOPS ----------------
  const addSubHops = useMemo(() => {
    if (op !== '+' && op !== '-') return [];
    if (Math.abs(effectiveDelta) < 1e-9) return [];

    // Decide hop step size (unit integers or common-denominator slices, max 12 visible hops)
    const unitStep = commonDen > 1 ? 1 / commonDen : 1;
    const rawCount = Math.round(Math.abs(effectiveDelta) / unitStep);
    const sign = effectiveDelta > 0 ? 1 : -1;

    if (rawCount >= 1 && rawCount <= 12) {
      return Array.from({ length: rawCount }, (_, idx) => ({
        from: valA + sign * idx * unitStep,
        to: valA + sign * (idx + 1) * unitStep,
        label:
          commonDen > 1
            ? `${sign > 0 ? '+' : '−'}1/${commonDen}`
            : `${sign > 0 ? '+1' : '−1'}`,
      }));
    }
    // Single clean sweeping jump if more than 12 tiny steps
    return [
      {
        from: valA,
        to: valRes,
        label: `${effectiveDelta > 0 ? '+' : '−'}${formatFractionText(absFrac(b))}`,
      },
    ];
  }, [op, effectiveDelta, commonDen, valA, valRes, b]);

  // ---------------- OPERATION 2: MULTIPLICATION JUMPS ----------------
  const mulModel = useMemo(() => {
    if (op !== '*') return null;
    if (a.num === 0 || b.num === 0) {
      return { kind: 'zero' as const };
    }
    // Integer multiplier (a.den === 1): repeated equal jumps of size valB
    if (a.den === 1) {
      const count = Math.abs(a.num);
      const needsReflect = a.num < 0;
      const visibleCount = Math.min(10, count);
      const jumps = Array.from({ length: visibleCount }, (_, idx) => ({
        from: idx * valB,
        to: (idx + 1) * valB,
        idx: idx + 1,
      }));
      return {
        kind: 'repeated' as const,
        count,
        visibleCount,
        jumps,
        needsReflect,
        preReflectPos: count * valB,
      };
    }

    // Fractional multiplier (a.den > 1): take |a.num|/|a.den| of b
    return {
      kind: 'fractional' as const,
      partsPerWhole: a.den,
      takenParts: Math.abs(a.num),
      needsReflect: a.num < 0,
      preReflectPos: (Math.abs(a.num) / a.den) * valB,
    };
  }, [op, a, b, valB]);

  // ---------------- OPERATION 3: DIVISION GROUPING ----------------
  const divModel = useMemo(() => {
    if (op !== '/' || isDivByZero) return null;
    const dividendMag = Math.abs(valA);
    const divisorMag = Math.abs(valB);
    if (divisorMag < 1e-9) return null;

    const totalGroups = dividendMag / divisorMag;
    const fullGroups = Math.floor(totalGroups + 1e-9);
    const remainderRatio = Math.max(0, totalGroups - fullGroups);
    const hasRemainder = remainderRatio > 0.005;
    const dir = valA >= 0 ? 1 : -1;

    const cappedFull = Math.min(12, fullGroups);
    const groups: {
      index: number;
      from: number;
      to: number;
      isRemainder: boolean;
      remLabel?: string;
    }[] = [];

    for (let i = 0; i < cappedFull; i++) {
      groups.push({
        index: i + 1,
        from: dir * i * divisorMag,
        to: dir * (i + 1) * divisorMag,
        isRemainder: false,
      });
    }

    if (hasRemainder && fullGroups < 12) {
      // Express remainder cleanly as fraction of divisor
      const remNum = Math.abs(result.num) % result.den;
      const remLabel = remNum > 0 ? `+${remNum}/${result.den} grp` : `+${formatDecimal(remainderRatio, 2)} grp`;
      groups.push({
        index: fullGroups + 1,
        from: dir * fullGroups * divisorMag,
        to: valA,
        isRemainder: true,
        remLabel,
      });
    }

    const sameSign = (valA >= 0 && valB > 0) || (valA <= 0 && valB < 0);

    return {
      totalGroups,
      fullGroups,
      hasRemainder,
      capped: fullGroups > 12,
      groups,
      sameSign,
      dir,
    };
  }, [op, isDivByZero, valA, valB, result]);

  // Live Status Narrative shown right above the number line
  const statusNarrative = useMemo(() => {
    if (isDivByZero) return 'Division by zero is undefined — choose a non-zero divisor.';

    if (op === '+' || op === '-') {
      if (progress < 0.28) {
        return `Step 1: Move arrow from 0 to starting value ${formatFractionText(a)}.`;
      }
      const subFlip =
        op === '-' && b.num < 0
          ? `Subtracting negative (${formatFractionText(b)}) reverses direction → Moving Right +${formatFractionText(
              absFrac(b)
            )}`
          : effectiveDelta > 0
          ? `Moving Right +${formatFractionText(absFrac(b))} (${addSubHops.length} hop${addSubHops.length === 1 ? '' : 's'})`
          : effectiveDelta < 0
          ? `Moving Left −${formatFractionText(absFrac(b))} (${addSubHops.length} hop${addSubHops.length === 1 ? '' : 's'})`
          : 'Zero change — arrow stays at starting value.';
      return progress >= 0.99 ? `${subFlip} · Landed at ${formatFractionText(result)}` : subFlip;
    }

    if (op === '*') {
      if (!mulModel || mulModel.kind === 'zero') {
        return 'Multiplying by 0 makes 0 jumps — stays at 0.';
      }
      if (mulModel.kind === 'repeated') {
        if (mulModel.needsReflect && progress >= 0.6) {
          return `Negative multiplier (${formatFractionText(a)}): Reflect across 0 to the opposite side → ${formatFractionText(
            result
          )}.`;
        }
        return `Repeated Jumps: ${mulModel.count} equal jump${mulModel.count === 1 ? '' : 's'} of ${formatFractionText(
          b
        )} starting from 0.`;
      }
      return `Part of a Jump: Split ${formatFractionText(b)} into ${mulModel.partsPerWhole} equal parts, take ${
        mulModel.takenParts
      }${mulModel.needsReflect ? ', then reflect across 0' : ''} → ${formatFractionText(result)}.`;
    }

    // Division
    if (!divModel) return '';
    if (progress < 0.2) {
      return `Dividend Span: Measure total length from 0 to ${formatFractionText(a)}.`;
    }
    const signText = divModel.sameSign ? 'Same signs → Positive quotient' : 'Opposite signs → Negative quotient';
    return `Grouping by |${formatFractionText(b)}|: ${divModel.fullGroups} full group${
      divModel.fullGroups === 1 ? '' : 's'
    }${divModel.hasRemainder ? ' + partial group' : ''} fit inside ${formatFractionText(a)} (${signText}).`;
  }, [op, isDivByZero, progress, a, b, result, effectiveDelta, addSubHops.length, mulModel, divModel]);

  // Helper to render the moving directional arrowhead badge at (x, y) rotated by angle
  const renderMovingArrowHead = (x: number, y: number, angleDeg: number, fill: string, label?: string) => (
    <g>
      <circle cx={x} cy={y} r={9} fill={fill} fillOpacity={0.18} />
      <g transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${angleDeg.toFixed(1)})`}>
        <polygon points="8,0 -5,-5.5 -2.5,0 -5,5.5" fill={fill} stroke="#FFFFFF" strokeWidth={1.2} />
      </g>
      {label && (
        <g transform={`translate(${Math.max(46, Math.min(svgW - 46, x)).toFixed(1)}, ${Math.max(18, y - 16).toFixed(1)})`}>
          <rect x={-32} y={-11} width={64} height={18} rx={4} fill={fill} />
          <text x={0} y={1.5} textAnchor="middle" className="fill-white text-[10px] font-mono font-bold tabular-nums">
            {label}
          </text>
        </g>
      )}
    </g>
  );

  // ---------------- SVG VISUAL CONTENT BY OPERATION ----------------
  const renderAddSubVisual = () => {
    const startPhase = easeInOutCubic(progress / 0.28);
    const currStartVal = valA * startPhase;
    const x0 = toX(0);
    const xA = toX(valA);

    const hopsPhase = Math.max(0, Math.min(1, (progress - 0.28) / 0.72));
    const totalHops = addSubHops.length;
    const hopColor = effectiveDelta >= 0 ? '#047857' : '#BE123C';
    const startColor = valA >= 0 ? '#0284C7' : '#BE123C';

    // Determine active moving arrow position
    let runner: { x: number; y: number; angle: number; color: string; label?: string } | null = null;

    if (progress < 0.28 && Math.abs(valA) > 1e-6) {
      const cx = (x0 + xA) / 2;
      const cy = axisY + 34;
      const pt = evalQuadBezier(x0, axisY + 10, cx, cy, xA, axisY + 10, startPhase);
      runner = { x: pt.x, y: pt.y, angle: pt.angle, color: startColor, label: formatDecimal(currStartVal, 2) };
    }

    return (
      <g>
        {/* Phase 1 Vector: 0 -> a (drawn cleanly beneath axis so hops above stay uncluttered) */}
        {Math.abs(valA) > 1e-6 && (
          <g>
            <path
              d={partialQuadPath(x0, axisY + 10, (x0 + xA) / 2, axisY + 34, xA, axisY + 10, startPhase)}
              fill="none"
              stroke={startColor}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            {startPhase > 0.65 && (
              <text
                x={(x0 + xA) / 2}
                y={axisY + 46}
                textAnchor="middle"
                className={`text-[10.5px] font-mono font-semibold tabular-nums ${
                  valA >= 0 ? 'fill-sky-800' : 'fill-rose-700'
                }`}
              >
                Start: {formatFractionText(a)}
              </text>
            )}
          </g>
        )}

        {/* Marker at Start A */}
        {startPhase >= 0.95 && <circle cx={xA} cy={axisY} r={5} fill={startColor} stroke="#FFFFFF" strokeWidth={1.5} />}

        {/* Phase 2 Animated Hop Arcs from a -> result */}
        {progress >= 0.28 &&
          totalHops > 0 &&
          addSubHops.map((hop, idx) => {
            const hopStartT = idx / totalHops;
            const hopEndT = (idx + 1) / totalHops;
            if (hopsPhase <= hopStartT) return null;

            const localT = easeInOutCubic((hopsPhase - hopStartT) / (hopEndT - hopStartT));
            const hx0 = toX(hop.from);
            const hx1 = toX(hop.to);
            const hopW = Math.abs(hx1 - hx0);
            const arcLift = Math.min(62, Math.max(26, hopW * 0.55));
            const hcx = (hx0 + hx1) / 2;
            const hcy = axisY - 12 - arcLift;

            if (localT < 0.999 || (idx === totalHops - 1 && hopsPhase < 1)) {
              const pt = evalQuadBezier(hx0, axisY - 10, hcx, hcy, hx1, axisY - 10, localT);
              runner = {
                x: pt.x,
                y: pt.y,
                angle: pt.angle,
                color: hopColor,
                label: totalHops > 1 ? `Hop ${idx + 1}/${totalHops}` : hop.label,
              };
            }

            return (
              <g key={idx}>
                <path
                  d={partialQuadPath(hx0, axisY - 10, hcx, hcy, hx1, axisY - 10, localT)}
                  fill="none"
                  stroke={hopColor}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  markerEnd={localT >= 0.98 ? `url(#anl-arr-${effectiveDelta >= 0 ? 'emerald' : 'rose'}-${uid})` : undefined}
                />
                {localT >= 0.85 && totalHops <= 8 && (
                  <text
                    x={hcx}
                    y={hcy + arcLift * 0.35}
                    textAnchor="middle"
                    className={`text-[10px] font-mono font-bold tabular-nums ${
                      effectiveDelta >= 0 ? 'fill-emerald-800' : 'fill-rose-700'
                    }`}
                  >
                    {hop.label}
                  </text>
                )}
              </g>
            );
          })}

        {/* Active Moving Arrow */}
        {runner && renderMovingArrowHead(runner.x, runner.y, runner.angle, runner.color, runner.label)}
      </g>
    );
  };

  const renderMulVisual = () => {
    if (!mulModel || mulModel.kind === 'zero') {
      return (
        <text x={toX(0)} y={axisY - 30} textAnchor="middle" className="fill-slate-600 text-[11px] font-mono font-semibold">
          0 jumps → Result = 0
        </text>
      );
    }

    if (mulModel.kind === 'repeated') {
      const jumpWindow = mulModel.needsReflect ? 0.6 : 1.0;
      const jumpPhase = Math.min(1, progress / jumpWindow);
      const totalVis = mulModel.visibleCount;
      const jumpColor = mulModel.needsReflect ? '#475569' : valB >= 0 ? '#0284C7' : '#BE123C';
      const reflectColor = valRes >= 0 ? '#047857' : '#BE123C';

      let runner: { x: number; y: number; angle: number; color: string; label?: string } | null = null;

      return (
        <g>
          {/* Sequential Repeated Equal Jumps */}
          {mulModel.jumps.map((jmp, idx) => {
            const t0 = idx / totalVis;
            const t1 = (idx + 1) / totalVis;
            if (jumpPhase <= t0) return null;

            const localT = easeInOutCubic((jumpPhase - t0) / (t1 - t0));
            const jx0 = toX(jmp.from);
            const jx1 = toX(jmp.to);
            const lift = Math.min(58, Math.max(26, Math.abs(jx1 - jx0) * 0.45));
            const jcx = (jx0 + jx1) / 2;
            const jcy = axisY - 10 - lift;

            if (progress < jumpWindow && (localT < 0.999 || idx === totalVis - 1)) {
              const pt = evalQuadBezier(jx0, axisY - 10, jcx, jcy, jx1, axisY - 10, localT);
              runner = {
                x: pt.x,
                y: pt.y,
                angle: pt.angle,
                color: jumpColor,
                label: `Jump ${jmp.idx}/${mulModel.count}`,
              };
            }

            return (
              <g key={jmp.idx} opacity={mulModel.needsReflect && progress >= jumpWindow ? 0.42 : 1}>
                <path
                  d={partialQuadPath(jx0, axisY - 10, jcx, jcy, jx1, axisY - 10, localT)}
                  fill="none"
                  stroke={jumpColor}
                  strokeWidth={2.4}
                  strokeDasharray={mulModel.needsReflect ? '5 4' : undefined}
                  strokeLinecap="round"
                  markerEnd={
                    localT >= 0.98
                      ? `url(#anl-arr-${mulModel.needsReflect ? 'slate' : valB >= 0 ? 'sky' : 'rose'}-${uid})`
                      : undefined
                  }
                />
                {localT >= 0.8 && totalVis <= 6 && (
                  <text
                    x={jcx}
                    y={jcy + lift * 0.34}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-mono font-bold tabular-nums"
                  >
                    {valB >= 0 ? `+${formatFractionText(b)}` : formatFractionText(b)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Reflection Sweep Across 0 for Negative Multiplier (a < 0) */}
          {mulModel.needsReflect && progress >= jumpWindow && (() => {
            const refT = easeInOutCubic((progress - jumpWindow) / (1 - jumpWindow));
            const rx0 = toX(mulModel.preReflectPos);
            const rx1 = toX(valRes);
            const rcx = toX(0);
            const rcy = axisY - 108;
            const pt = evalQuadBezier(rx0, axisY - 10, rcx, rcy, rx1, axisY - 10, refT);
            if (refT < 0.999) {
              runner = { x: pt.x, y: pt.y, angle: pt.angle, color: reflectColor, label: 'Reflect ×(−)' };
            }
            return (
              <g>
                <path
                  d={partialQuadPath(rx0, axisY - 10, rcx, rcy, rx1, axisY - 10, refT)}
                  fill="none"
                  stroke={reflectColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                  markerEnd={refT >= 0.98 ? `url(#anl-arr-${valRes >= 0 ? 'emerald' : 'rose'}-${uid})` : undefined}
                />
                {refT >= 0.5 && (
                  <text
                    x={rcx}
                    y={axisY - 68}
                    textAnchor="middle"
                    className={`text-[11px] font-mono font-bold ${valRes >= 0 ? 'fill-emerald-800' : 'fill-rose-700'}`}
                  >
                    Opposite Direction (× −1)
                  </text>
                )}
              </g>
            );
          })()}

          {runner && renderMovingArrowHead(runner.x, runner.y, runner.angle, runner.color, runner.label)}
        </g>
      );
    }

    // Fractional multiplier: (a.num / a.den) of b
    const p1 = easeInOutCubic(Math.min(1, progress / 0.38));
    const p2 = easeInOutCubic(Math.max(0, Math.min(1, (progress - 0.38) / (mulModel.needsReflect ? 0.34 : 0.62))));
    const p3 = mulModel.needsReflect ? easeInOutCubic(Math.max(0, (progress - 0.72) / 0.28)) : 0;

    const x0 = toX(0);
    const xB = toX(valB);
    const xPre = toX(mulModel.preReflectPos);
    const xFinal = toX(valRes);
    const sweepColor = valRes >= 0 ? '#047857' : '#BE123C';

    let runner: { x: number; y: number; angle: number; color: string; label?: string } | null = null;
    if (progress < 0.38) {
      const cx = (x0 + xB) / 2;
      const pt = evalQuadBezier(x0, axisY - 10, cx, axisY - 56, xB, axisY - 10, p1);
      runner = { x: pt.x, y: pt.y, angle: pt.angle, color: '#0284C7', label: `Base ${formatFractionText(b)}` };
    } else if (!mulModel.needsReflect || progress < 0.72) {
      const currX = x0 + (xPre - x0) * p2;
      if (p2 < 0.999) {
        runner = {
          x: currX,
          y: axisY - 26,
          angle: xPre >= x0 ? 0 : 180,
          color: '#047857',
          label: `${mulModel.takenParts}/${mulModel.partsPerWhole} of b`,
        };
      }
    } else if (p3 < 0.999) {
      const pt = evalQuadBezier(xPre, axisY - 12, toX(0), axisY - 96, xFinal, axisY - 12, p3);
      runner = { x: pt.x, y: pt.y, angle: pt.angle, color: sweepColor, label: 'Reflect (−)' };
    }

    return (
      <g>
        {/* Base span 0 -> b */}
        <path
          d={partialQuadPath(x0, axisY - 10, (x0 + xB) / 2, axisY - 56, xB, axisY - 10, p1)}
          fill="none"
          stroke="#0284C7"
          strokeWidth={2}
          strokeDasharray="4 4"
        />
        {/* Partition ticks along 0 -> b */}
        {progress >= 0.35 &&
          Array.from({ length: mulModel.partsPerWhole + 1 }).map((_, idx) => {
            const px = toX((idx / mulModel.partsPerWhole) * valB);
            return <line key={idx} x1={px} y1={axisY - 34} x2={px} y2={axisY - 18} stroke="#64748B" strokeWidth={1.5} />;
          })}
        {/* Highlighted fraction-of-b bar */}
        {progress >= 0.38 && (
          <rect
            x={Math.min(x0, x0 + (xPre - x0) * p2)}
            y={axisY - 34}
            width={Math.abs((xPre - x0) * p2)}
            height={16}
            rx={3}
            fill={mulModel.needsReflect ? '#94A3B8' : '#047857'}
            fillOpacity={0.35}
            stroke={mulModel.needsReflect ? '#475569' : '#047857'}
            strokeWidth={1.8}
          />
        )}
        {/* Optional Reflection for negative fractional multiplier */}
        {mulModel.needsReflect && progress >= 0.72 && (
          <path
            d={partialQuadPath(xPre, axisY - 12, toX(0), axisY - 96, xFinal, axisY - 12, p3)}
            fill="none"
            stroke={sweepColor}
            strokeWidth={2.8}
            markerEnd={p3 >= 0.98 ? `url(#anl-arr-${valRes >= 0 ? 'emerald' : 'rose'}-${uid})` : undefined}
          />
        )}
        {runner && renderMovingArrowHead(runner.x, runner.y, runner.angle, runner.color, runner.label)}
      </g>
    );
  };

  const renderDivVisual = () => {
    if (!divModel || isDivByZero) return null;

    const spanT = easeInOutCubic(Math.min(1, progress / 0.2));
    const groupPhase = Math.max(0, Math.min(1, (progress - 0.2) / 0.72));
    const totalShown = divModel.groups.length;
    const x0 = toX(0);
    const xA = toX(valA);

    let frontierX = x0 + (xA - x0) * spanT;
    let frontierLabel: string | undefined = progress < 0.2 ? `Dividend ${formatFractionText(a)}` : undefined;
    let frontierColor = '#0284C7';

    return (
      <g>
        {/* Phase 1: Dividend Total Baseline Bracket beneath axis */}
        <g>
          <line
            x1={x0}
            y1={axisY + 40}
            x2={x0 + (xA - x0) * spanT}
            y2={axisY + 40}
            stroke="#334155"
            strokeWidth={2.5}
          />
          <line x1={x0} y1={axisY + 34} x2={x0} y2={axisY + 46} stroke="#334155" strokeWidth={2} />
          {spanT >= 0.95 && (
            <>
              <line x1={xA} y1={axisY + 34} x2={xA} y2={axisY + 46} stroke="#334155" strokeWidth={2} />
              <text
                x={(x0 + xA) / 2}
                y={axisY + 56}
                textAnchor="middle"
                className="fill-slate-700 text-[10.5px] font-mono font-semibold tabular-nums"
              >
                Dividend Span: {formatFractionText(a)} (measuring groups of |{formatFractionText(b)}|)
              </text>
            </>
          )}
        </g>

        {/* Phase 2: Sequential Animated Measurement Grouping Bars above axis */}
        {progress >= 0.2 &&
          divModel.groups.map((grp, idx) => {
            const t0 = idx / Math.max(1, totalShown);
            const t1 = (idx + 1) / Math.max(1, totalShown);
            if (groupPhase <= t0) return null;

            const localT = easeInOutCubic((groupPhase - t0) / (t1 - t0));
            const gx0 = toX(grp.from);
            const gx1 = toX(grp.to);
            const currGx1 = gx0 + (gx1 - gx0) * localT;
            const leftEdge = Math.min(gx0, currGx1);
            const barW = Math.max(1, Math.abs(currGx1 - gx0));

            const fillColor = grp.isRemainder
              ? '#D97706'
              : idx % 2 === 0
              ? '#0284C7'
              : '#047857';

            if (localT < 0.999 || idx === totalShown - 1) {
              frontierX = currGx1;
              frontierColor = fillColor;
              frontierLabel = grp.isRemainder ? grp.remLabel : `Group ${grp.index}`;
            }

            return (
              <g key={grp.index}>
                {/* Grouping Block */}
                <rect
                  x={leftEdge}
                  y={axisY - 52}
                  width={barW}
                  height={32}
                  rx={4}
                  fill={fillColor}
                  fillOpacity={grp.isRemainder ? 0.26 : 0.2}
                  stroke={fillColor}
                  strokeWidth={2}
                  strokeDasharray={grp.isRemainder ? '4 3' : undefined}
                />
                {/* Group Number Label inside block */}
                {barW >= 24 && localT >= 0.65 && (
                  <text
                    x={leftEdge + barW / 2}
                    y={axisY - 32}
                    textAnchor="middle"
                    className="text-[10.5px] font-mono font-bold tabular-nums"
                    fill={fillColor}
                  >
                    {grp.isRemainder ? grp.remLabel : `G${grp.index}`}
                  </text>
                )}
                {/* Top Bracket Arch connecting group endpoints */}
                <path
                  d={`M ${gx0.toFixed(1)} ${axisY - 56} Q ${((gx0 + currGx1) / 2).toFixed(1)} ${axisY - 72} ${currGx1.toFixed(
                    1
                  )} ${axisY - 56}`}
                  fill="none"
                  stroke={fillColor}
                  strokeWidth={1.6}
                />
              </g>
            );
          })}

        {/* Moving Measurement Caliper Arrow at leading edge while animating */}
        {progress > 0.01 && progress < 0.95 && (
          renderMovingArrowHead(
            frontierX,
            progress < 0.2 ? axisY + 40 : axisY - 64,
            divModel.dir >= 0 ? 0 : 180,
            frontierColor,
            frontierLabel
          )
        )}

        {/* Group Count Summary Pill inside SVG when complete */}
        {progress >= 0.92 && (
          <g>
            <rect x={svgW / 2 - 148} y={14} width={296} height={24} rx={6} fill="#F1F5F9" stroke="#CBD5E1" />
            <text
              x={svgW / 2}
              y={30}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-mono font-semibold tabular-nums"
            >
              {divModel.capped ? `${divModel.fullGroups}+` : formatFractionText(absFrac(result))} groups of |
              {formatFractionText(b)}| · {divModel.sameSign ? 'Same signs (+)' : 'Opposite signs (−)'}
            </text>
          </g>
        )}
      </g>
    );
  };

  const showFinalMarker = !isDivByZero && revealResult && progress >= 0.95;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      {/* Header + Interactive Animation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
            Range [{bounds.min}, {bounds.max}]
            {subDiv > 1 ? ` · Sub-ticks 1/${subDiv}` : ' · Left = Negative (−), Right = Positive (+)'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isDivByZero}
            onClick={handlePlayPause}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : progress >= 0.99 ? 'Replay' : 'Animate'}
          </button>

          <button
            type="button"
            disabled={isDivByZero}
            onClick={handleStepForward}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Step
          </button>

          <button
            type="button"
            disabled={isDivByZero}
            onClick={() => {
              setProgress(0);
              setReplayNonce((n) => n + 1);
              setIsPlaying(true);
            }}
            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
            aria-label="Restart animation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Motion Narrative Strip */}
      <div className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3">
        <span>{statusNarrative}</span>
        <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
          {Math.round(progress * 100)}%
        </span>
      </div>

      {/* Animated SVG Canvas */}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[520px] h-auto"
          role="img"
          aria-label={`Animated number line for ${formatFractionText(a)} ${op} ${formatFractionText(b)}`}
        >
          <defs>
            <marker id={`anl-arr-sky-${uid}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#0284C7" />
            </marker>
            <marker id={`anl-arr-emerald-${uid}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#047857" />
            </marker>
            <marker id={`anl-arr-rose-${uid}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#BE123C" />
            </marker>
            <marker id={`anl-arr-slate-${uid}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,1 L6,3.5 L0,6 Z" fill="#475569" />
            </marker>
          </defs>

          {/* Main Number Line Axis with end arrows */}
          <line x1={padL - 14} y1={axisY} x2={svgW - padR + 14} y2={axisY} stroke="#334155" strokeWidth={2} />
          <polygon points={`${padL - 18},${axisY} ${padL - 11},${axisY - 4} ${padL - 11},${axisY + 4}`} fill="#334155" />
          <polygon
            points={`${svgW - padR + 18},${axisY} ${svgW - padR + 11},${axisY - 4} ${svgW - padR + 11},${axisY + 4}`}
            fill="#334155"
          />

          {/* Integer & Fractional Ticks */}
          {Array.from({ length: span * subDiv + 1 }).map((_, idx) => {
            const v = bounds.min + idx / subDiv;
            const isInt = idx % subDiv === 0;
            const intVal = Math.round(v);
            const x = toX(v);
            const showLabel = isInt && (intVal === 0 || intVal % labelStep === 0);

            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={intVal === 0 && isInt ? axisY - 10 : isInt ? axisY - 7 : axisY - 4}
                  x2={x}
                  y2={intVal === 0 && isInt ? axisY + 10 : isInt ? axisY + 7 : axisY + 4}
                  stroke={intVal === 0 && isInt ? '#0F172A' : isInt ? '#475569' : '#CBD5E1'}
                  strokeWidth={intVal === 0 && isInt ? 2.5 : isInt ? 1.4 : 1}
                />
                {showLabel && (
                  <text
                    x={x}
                    y={axisY + 24}
                    textAnchor="middle"
                    className={`text-[11px] font-mono tabular-nums ${
                      intVal === 0 ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                    }`}
                  >
                    {intVal}
                  </text>
                )}
              </g>
            );
          })}

          {/* Operation-Specific Animated Layer */}
          {!isDivByZero && (op === '+' || op === '-') && renderAddSubVisual()}
          {!isDivByZero && op === '*' && renderMulVisual()}
          {!isDivByZero && op === '/' && renderDivVisual()}

          {/* Final Result Landing Pin */}
          {showFinalMarker && (
            <g>
              <circle
                cx={toX(valRes)}
                cy={axisY}
                r={12}
                fill={valRes < 0 ? '#BE123C' : '#047857'}
                fillOpacity={0.2}
              />
              <circle
                cx={toX(valRes)}
                cy={axisY}
                r={6.5}
                fill={valRes < 0 ? '#BE123C' : '#047857'}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <rect
                x={Math.max(8, Math.min(svgW - 116, toX(valRes) - 54))}
                y={svgH - 26}
                width={108}
                height={22}
                rx={5}
                fill="#0F172A"
              />
              <text
                x={Math.max(62, Math.min(svgW - 62, toX(valRes)))}
                y={svgH - 11.5}
                textAnchor="middle"
                className="fill-white text-[11px] font-mono font-semibold tabular-nums"
              >
                = {formatFractionText(result)}
                {result.den !== 1 ? ` (${formatDecimal(valRes, 2)})` : ''}
              </text>
            </g>
          )}
        </svg>
      </div>
    </section>
  );
};
