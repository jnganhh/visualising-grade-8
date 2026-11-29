import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Play, Plus, RotateCcw } from 'lucide-react';
import { RATIONAL_PRESETS, RationalPreset } from '../data/curriculum';
import {
  Fraction,
  addFrac,
  divFrac,
  formatDecimal,
  formatFractionText,
  formatMixedText,
  lcm,
  mulFrac,
  rawFrac,
  subFrac,
  toNumber,
} from '../utils/math';
import { AnimatedNumberLine } from './AnimatedNumberLine';
import { FractionView } from './MathDisplay';

type Operation = '+' | '-' | '*' | '/';

const DENOM_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12];

export const RationalsLab: React.FC = () => {
  const [aNum, setANum] = useState<number>(1);
  const [aDen, setADen] = useState<number>(2);
  const [bNum, setBNum] = useState<number>(2);
  const [bDen, setBDen] = useState<number>(3);
  const [op, setOp] = useState<Operation>('+');

  // Progressive disclosure steps: 1 (Setup), 2 (Align / Model), 3 (Combine & Simplify)
  const [step, setStep] = useState<1 | 2 | 3>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const fracA: Fraction = useMemo(() => rawFrac(aNum, aDen), [aNum, aDen]);
  const fracB: Fraction = useMemo(() => rawFrac(bNum, bDen), [bNum, bDen]);

  // Guard division by zero
  const isDivByZero = op === '/' && bNum === 0;

  const result: Fraction = useMemo(() => {
    if (isDivByZero) return { num: 0, den: 1 };
    switch (op) {
      case '+':
        return addFrac(fracA, fracB);
      case '-':
        return subFrac(fracA, fracB);
      case '*':
        return mulFrac(fracA, fracB);
      case '/':
        return divFrac(fracA, fracB);
    }
  }, [fracA, fracB, op, isDivByZero]);

  const commonDen = useMemo(() => lcm(aDen, bDen), [aDen, bDen]);
  const aScaledNum = aNum * (commonDen / aDen);
  const bScaledNum = bNum * (commonDen / bDen);
  // Effective second addend for subtraction: a - b = a + (-b)
  const effectiveBScaledNum = op === '-' ? -bScaledNum : bScaledNum;
  const combinedRawNum = aScaledNum + effectiveBScaledNum;

  useEffect(() => {
    if (!isPlaying) return;
    if (step >= 3) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3));
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [isPlaying, step]);

  const applyPreset = (preset: RationalPreset) => {
    setANum(preset.a.num);
    setADen(preset.a.den);
    setBNum(preset.b.num);
    setBDen(preset.b.den);
    setOp(preset.op);
    setStep(3);
    setIsPlaying(false);
  };

  const opSymbol = op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : '+';

  // Step-by-step textual guidance
  const stepDescriptions = useMemo(() => {
    const aStr = formatFractionText(fracA);
    const bStr = formatFractionText(fracB);
    const resStr = formatFractionText(result);

    if (op === '+' || op === '-') {
      const subNote =
        op === '-' && bNum < 0
          ? `Subtracting a negative (${bStr}) is the same as adding its opposite (+${formatFractionText({
              num: -bNum,
              den: bDen,
            })}).`
          : op === '-'
          ? `Subtracting ${bStr} moves left by ${bStr} (same as adding ${formatFractionText({
              num: -bNum,
              den: bDen,
            })}).`
          : `Adding ${bStr} moves ${bNum >= 0 ? 'right' : 'left'} on the number line.`;

      return [
        {
          title: 'Step 1 · Represent Each Rational Number',
          body: `Start with ${aStr} and ${bStr}. Notice their denominators (${aDen} and ${bDen}). ${subNote}`,
        },
        {
          title: `Step 2 · Align Strips to Common Denominator (${commonDen})`,
          body: `Subdivide both fraction strips into equal 1/${commonDen} pieces: ${aStr} = ${aScaledNum}/${commonDen} and ${
            op === '-' ? `−(${bStr})` : bStr
          } = ${effectiveBScaledNum}/${commonDen}.`,
        },
        {
          title: 'Step 3 · Combine Pieces & Simplify',
          body: `Combine numerators: (${aScaledNum}) + (${effectiveBScaledNum}) = ${combinedRawNum}/${commonDen}${
            combinedRawNum !== result.num || commonDen !== result.den ? `, which simplifies to ${resStr}` : ''
          } (${formatDecimal(toNumber(result))}).`,
        },
      ];
    }

    if (op === '*') {
      const signRule =
        aNum === 0 || bNum === 0
          ? 'Multiplying by zero always equals 0.'
          : (aNum > 0 && bNum > 0) || (aNum < 0 && bNum < 0)
          ? 'Same signs (+)×(+) or (−)×(−) produce a positive product.'
          : 'Opposite signs (−)×(+) or (+)×(−) produce a negative product.';

      return [
        {
          title: 'Step 1 · Determine the Sign & Partition Sizes',
          body: `Model ${aStr} × ${bStr} as "${Math.abs(aNum)}/${aDen} of ${Math.abs(bNum)}/${bDen}". ${signRule}`,
        },
        {
          title: 'Step 2 · Overlap Horizontal & Vertical Strips',
          body: `Divide each whole horizontally into ${aDen} rows and vertically into ${bDen} columns, creating ${
            aDen * bDen
          } equal sub-rectangles per whole. Shade ${Math.abs(aNum)} × ${Math.abs(bNum)} = ${
            Math.abs(aNum * bNum)
          } overlapping cells.`,
        },
        {
          title: 'Step 3 · Apply Sign & Reduce to Lowest Terms',
          body: `Product = (${aNum} × ${bNum}) / (${aDen} × ${bDen}) = ${aNum * bNum}/${
            aDen * bDen
          } = ${resStr} (${formatDecimal(toNumber(result))}).`,
        },
      ];
    }

    // Division
    const signRule =
      bNum === 0
        ? 'Division by zero is undefined.'
        : (aNum >= 0 && bNum > 0) || (aNum <= 0 && bNum < 0)
        ? 'Same signs produce a positive quotient.'
        : 'Opposite signs produce a negative quotient.';

    return [
      {
        title: 'Step 1 · Measurement Question ("How Many Fit?")',
        body: isDivByZero
          ? 'Cannot divide by 0. Choose a non-zero numerator for the second fraction.'
          : `Ask: How many groups of ${Math.abs(bNum)}/${bDen} fit inside ${Math.abs(aNum)}/${aDen}? ${signRule}`,
      },
      {
        title: `Step 2 · Align Strips to Common Denominator (${commonDen})`,
        body: isDivByZero
          ? 'Division by zero has no valid strip grouping.'
          : `Convert both strips to ${commonDen}ths: ${Math.abs(aScaledNum)}/${commonDen} ÷ ${Math.abs(
              bScaledNum
            )}/${commonDen} = ${Math.abs(aScaledNum)} ÷ ${Math.abs(bScaledNum)}.`,
      },
      {
        title: 'Step 3 · Multiply by Reciprocal & Simplify',
        body: isDivByZero
          ? 'Select a non-zero divisor to compute the quotient.'
          : `Equivalently: (${aStr}) × (${bDen * (bNum < 0 ? -1 : 1)}/${Math.abs(bNum)}) = ${resStr} (${formatDecimal(
              toNumber(result)
            )}).`,
      },
    ];
  }, [fracA, fracB, result, op, aNum, aDen, bNum, bDen, commonDen, aScaledNum, bScaledNum, effectiveBScaledNum, combinedRawNum, isDivByZero]);

  // Strip Helper for Add / Sub / Div
  const maxStripWholes = useMemo(() => {
    const maxAbs = Math.max(
      1,
      Math.ceil(Math.abs(aNum) / aDen),
      Math.ceil(Math.abs(bNum) / bDen),
      op === '+' || op === '-' ? Math.ceil(Math.abs(combinedRawNum) / commonDen) : 1
    );
    return Math.min(4, maxAbs);
  }, [aNum, aDen, bNum, bDen, op, combinedRawNum, commonDen]);

  const renderFractionStrip = (
    signedCount: number,
    denom: number,
    label: string,
    sublabel: string,
    highlightZeroPairs = 0,
    isResult = false
  ) => {
    const totalSlots = maxStripWholes * denom;
    const absFilled = Math.min(totalSlots, Math.abs(signedCount));
    const isNeg = signedCount < 0;

    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-800">{label}</span>
          <span className="font-mono tabular-nums text-slate-500">
            {sublabel} {isNeg ? '(Negative −)' : signedCount > 0 ? '(Positive +)' : '(Zero)'}
          </span>
        </div>

        <div className="relative h-10 w-full bg-slate-100 rounded-md border border-slate-200 overflow-hidden flex">
          {Array.from({ length: totalSlots }).map((_, idx) => {
            const filled = idx < absFilled;
            const isWholeBoundary = (idx + 1) % denom === 0 && idx < totalSlots - 1;
            const isCancelledPair = highlightZeroPairs > 0 && idx >= absFilled - highlightZeroPairs && idx < absFilled;

            let bgClass = 'bg-transparent';
            if (filled) {
              if (isCancelledPair) {
                bgClass = 'bg-amber-200 text-amber-950';
              } else if (isResult) {
                bgClass = isNeg ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white';
              } else {
                bgClass = isNeg ? 'bg-rose-500 text-white' : 'bg-sky-600 text-white';
              }
            }

            return (
              <div
                key={idx}
                className={`h-full flex-1 flex items-center justify-center text-[10px] font-mono tabular-nums font-semibold transition-colors border-r ${
                  isWholeBoundary ? 'border-r-2 border-slate-700' : 'border-slate-300/80'
                } last:border-r-0 ${bgClass}`}
                style={
                  filled && isNeg && !isCancelledPair
                    ? {
                        backgroundImage:
                          'repeating-linear-gradient(135deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 4px, transparent 4px, transparent 8px)',
                      }
                    : undefined
                }
              >
                {filled && totalSlots <= 16 ? (isCancelledPair ? '0' : isNeg ? '−' : '+') : ''}
              </div>
            );
          })}
        </div>

        {/* Whole unit ruler marks underneath */}
        <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400 px-0.5">
          {Array.from({ length: maxStripWholes + 1 }).map((_, w) => (
            <span key={w}>{w === 0 ? '0' : `${isNeg ? '−' : ''}${w}`}</span>
          ))}
        </div>
      </div>
    );
  };

  // Zero pairs count when adding opposite signs
  const zeroPairCount =
    (op === '+' || op === '-') &&
    ((aScaledNum > 0 && effectiveBScaledNum < 0) || (aScaledNum < 0 && effectiveBScaledNum > 0))
      ? Math.min(Math.abs(aScaledNum), Math.abs(effectiveBScaledNum))
      : 0;

  // Area Grid helper for Multiplication
  const renderAreaModel = () => {
    const wholesX = Math.max(1, Math.min(3, Math.ceil(Math.abs(bNum) / bDen)));
    const wholesY = Math.max(1, Math.min(3, Math.ceil(Math.abs(aNum) / aDen)));
    const cols = wholesX * bDen;
    const rows = wholesY * aDen;
    const activeCols = Math.min(cols, Math.abs(bNum));
    const activeRows = Math.min(rows, Math.abs(aNum));
    const isNegProd = aNum * bNum < 0;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Horizontal rows: <strong className="font-mono text-slate-900">{Math.abs(aNum)}/{aDen}</strong> · Vertical
            columns: <strong className="font-mono text-slate-900">{Math.abs(bNum)}/{bDen}</strong>
          </span>
          <span className="font-mono font-semibold text-slate-900">
            Overlap: {activeRows * activeCols} of {aDen * bDen} per whole ({isNegProd ? 'Negative −' : 'Positive +'})
          </span>
        </div>

        <div className="max-w-md mx-auto">
          <div
            className="grid border-2 border-slate-700 rounded-md overflow-hidden bg-slate-50"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              aspectRatio: `${wholesX} / ${wholesY}`,
              maxHeight: '220px',
            }}
          >
            {Array.from({ length: rows * cols }).map((_, i) => {
              const r = Math.floor(i / cols);
              const c = i % cols;
              const inA = r < activeRows;
              const inB = c < activeCols;
              const both = inA && inB;

              const rightWhole = (c + 1) % bDen === 0 && c < cols - 1;
              const bottomWhole = (r + 1) % aDen === 0 && r < rows - 1;

              let cellColor = 'bg-white';
              if (both && step >= 2) {
                cellColor = isNegProd ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white';
              } else if (inA && !inB) {
                cellColor = 'bg-sky-100';
              } else if (inB && !inA) {
                cellColor = 'bg-indigo-100';
              } else if (both) {
                cellColor = 'bg-sky-200';
              }

              return (
                <div
                  key={i}
                  className={`border-r border-b border-slate-300 flex items-center justify-center text-[10px] font-mono font-semibold ${
                    rightWhole ? 'border-r-2 border-r-slate-700' : ''
                  } ${bottomWhole ? 'border-b-2 border-b-slate-700' : ''} ${cellColor}`}
                >
                  {both && step >= 2 && rows * cols <= 48 ? (isNegProd ? '−' : '+') : ''}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Sign Rule: ({aNum < 0 ? '−' : '+'}) × ({bNum < 0 ? '−' : '+'}) = ({aNum * bNum < 0 ? '−' : '+'})</span>
            <span className="font-mono tabular-nums">
              1 unit square = {aDen} × {bDen} = {aDen * bDen} parts
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Division Measurement Strips helper
  const renderDivisionStrips = () => {
    if (isDivByZero) {
      return (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900">
          Division by zero is undefined. Increase or decrease Operand B numerator away from 0.
        </div>
      );
    }

    const dividendParts = Math.abs(aScaledNum);
    const divisorParts = Math.abs(bScaledNum);
    const fullGroups = Math.floor(dividendParts / divisorParts);
    const remParts = dividendParts % divisorParts;
    const totalVisibleParts = Math.max(dividendParts, divisorParts, commonDen);
    const cappedParts = Math.min(36, totalVisibleParts);

    return (
      <div className="space-y-4">
        <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Aligned to <strong className="font-mono text-slate-900">1/{commonDen}</strong> units: How many groups of{' '}
            <strong className="font-mono text-slate-900">
              {divisorParts}/{commonDen}
            </strong>{' '}
            fit inside{' '}
            <strong className="font-mono text-slate-900">
              {dividendParts}/{commonDen}
            </strong>
            ?
          </span>
          <span className="font-mono font-semibold text-emerald-800">
            {fullGroups} full group{fullGroups === 1 ? '' : 's'}
            {remParts > 0 ? ` + ${remParts}/${divisorParts} of a group` : ''}
          </span>
        </div>

        {/* Dividend Strip Grouped by Divisor */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            Dividend |A| = {dividendParts}/{commonDen} (grouped by {divisorParts}/{commonDen})
          </div>
          <div className="h-11 w-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden flex">
            {Array.from({ length: cappedParts }).map((_, idx) => {
              const inDividend = idx < dividendParts;
              const groupIdx = Math.floor(idx / divisorParts);
              const isGroupEnd = (idx + 1) % divisorParts === 0 && idx < dividendParts;
              const isOddGroup = groupIdx % 2 === 0;

              let bg = 'bg-transparent';
              if (inDividend) {
                if (step >= 2) {
                  bg = isOddGroup ? 'bg-sky-600 text-white' : 'bg-emerald-600 text-white';
                } else {
                  bg = 'bg-sky-500 text-white';
                }
              }

              return (
                <div
                  key={idx}
                  className={`h-full flex-1 flex items-center justify-center text-[10px] font-mono font-semibold border-r ${
                    isGroupEnd && step >= 2 ? 'border-r-2 border-slate-900' : 'border-slate-300/70'
                  } last:border-r-0 ${bg}`}
                >
                  {inDividend && step >= 2 && idx % divisorParts === 0 && cappedParts <= 24 ? `G${groupIdx + 1}` : ''}
                </div>
              );
            })}
          </div>
        </div>

        {/* Reference Divisor Strip */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-700">
            One Divisor Group |B| = {divisorParts}/{commonDen}
          </div>
          <div className="h-8 w-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden flex">
            {Array.from({ length: cappedParts }).map((_, idx) => (
              <div
                key={idx}
                className={`h-full flex-1 border-r border-slate-300/70 last:border-r-0 ${
                  idx < divisorParts ? 'bg-amber-500/90' : 'bg-transparent'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const mixedResult = formatMixedText(result);

  return (
    <div className="space-y-6">
      {/* Header + Presets */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Ontario Grade 8 <span aria-hidden="true">·</span> Strand B2.1, B2.4, B2.5 &amp; B2.6{' '}
            <span aria-hidden="true">·</span> Rational Number Operations
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Fraction Strips &amp; Signed Number Lines
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Build positive and negative rational expressions to see how common denominators, zero pairs, area grids, and
            number-line jumps explain every operation.
          </p>
        </div>

        {/* Preset Quick Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {RATIONAL_PRESETS.slice(0, 5).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-sky-500 hover:text-sky-800 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE: Fraction Strips + Signed Number Line (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Expression Banner + Step Playback */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3 text-slate-900">
                <FractionView value={fracA} unsimplified size="lg" className={aNum < 0 ? 'text-rose-700' : 'text-sky-800'} />
                <span className="text-xl font-mono font-bold text-slate-500">{opSymbol}</span>
                <span className="inline-flex items-center">
                  {bNum < 0 && <span className="text-lg font-mono text-slate-400 mr-0.5">(</span>}
                  <FractionView value={fracB} unsimplified size="lg" className={bNum < 0 ? 'text-rose-700' : 'text-sky-800'} />
                  {bNum < 0 && <span className="text-lg font-mono text-slate-400 ml-0.5">)</span>}
                </span>
                <span className="text-xl font-mono font-bold text-slate-400">=</span>
                {isDivByZero ? (
                  <span className="text-base font-semibold text-rose-700">Undefined</span>
                ) : step >= 3 ? (
                  <FractionView
                    value={result}
                    size="lg"
                    className={result.num < 0 ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'}
                  />
                ) : (
                  <span className="text-xl font-mono font-bold text-slate-400">?</span>
                )}
              </div>

              {/* Step Walkthrough Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1));
                  }}
                  disabled={step === 1}
                  className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (step >= 3) {
                      setStep(1);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-sky-700 text-white hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {isPlaying ? 'Playing…' : `Step ${step} of 3`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3));
                  }}
                  disabled={step === 3}
                  className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Next step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Step Callout */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-semibold text-sky-800">{stepDescriptions[step - 1].title}</div>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">{stepDescriptions[step - 1].body}</p>
            </div>

            {/* VISUAL MODEL 1: Fraction Strips / Area Grid / Measurement Strips */}
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {op === '+' || op === '-'
                    ? '01. Interactive Fraction Strips'
                    : op === '*'
                    ? '01. Partitioned Fraction Area Grid'
                    : '01. Measurement Grouping Strips'}
                </h2>
                {(op === '+' || op === '-') && (
                  <span className="text-xs text-slate-500">
                    {step >= 2 ? `Aligned to common denominator ${commonDen}` : 'Original denominators'}
                  </span>
                )}
              </div>

              {(op === '+' || op === '-') && (
                <div className="space-y-4">
                  {renderFractionStrip(
                    step >= 2 ? aScaledNum : aNum,
                    step >= 2 ? commonDen : aDen,
                    `First Rational: ${formatFractionText(fracA)}`,
                    step >= 2 ? `= ${aScaledNum}/${commonDen}` : `${aNum}/${aDen}`,
                    step >= 2 ? zeroPairCount : 0
                  )}

                  {renderFractionStrip(
                    step >= 2 ? effectiveBScaledNum : op === '-' ? -bNum : bNum,
                    step >= 2 ? commonDen : bDen,
                    op === '-'
                      ? `Subtract ${formatFractionText(fracB)} (Add Opposite: ${formatFractionText({
                          num: -bNum,
                          den: bDen,
                        })})`
                      : `Second Rational: ${formatFractionText(fracB)}`,
                    step >= 2 ? `= ${effectiveBScaledNum}/${commonDen}` : `${op === '-' ? -bNum : bNum}/${bDen}`,
                    step >= 2 ? zeroPairCount : 0
                  )}

                  {zeroPairCount > 0 && step >= 2 && (
                    <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                      Zero Pairs Highlighted: {zeroPairCount} positive 1/{commonDen} strip
                      {zeroPairCount === 1 ? '' : 's'} cancel out {zeroPairCount} negative 1/{commonDen} strip
                      {zeroPairCount === 1 ? '' : 's'} (sum = 0).
                    </p>
                  )}

                  {step >= 3 && (
                    <div className="pt-2 border-t border-slate-200">
                      {renderFractionStrip(
                        combinedRawNum,
                        commonDen,
                        `Result: ${formatFractionText(result)}`,
                        `Raw ${combinedRawNum}/${commonDen} → Simplified ${formatFractionText(result)}`,
                        0,
                        true
                      )}
                    </div>
                  )}
                </div>
              )}

              {op === '*' && renderAreaModel()}
              {op === '/' && renderDivisionStrips()}
            </div>
          </section>

          {/* VISUAL MODEL 2: Animated Signed Number Line */}
          <AnimatedNumberLine
            a={fracA}
            b={fracB}
            op={op}
            result={result}
            isDivByZero={isDivByZero}
            commonDen={commonDen}
            title="02. Animated Signed Number Line Model"
            revealResult={step >= 3}
          />
        </div>

        {/* RIGHT DECK: Rational Number Controls & Presets (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Build Expression</h2>
              <button
                type="button"
                onClick={() => applyPreset(RATIONAL_PRESETS[0])}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {/* Operation Segmented Switcher */}
            <div>
              <span className="text-xs font-medium text-slate-500 block mb-2">Operation</span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { op: '+', label: 'Add (+)' },
                    { op: '-', label: 'Sub (−)' },
                    { op: '*', label: 'Mul (×)' },
                    { op: '/', label: 'Div (÷)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.op}
                    type="button"
                    onClick={() => {
                      setOp(item.op);
                      setStep(3);
                    }}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      op === item.op
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Operand A Builder */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">First Rational (A)</span>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  {formatFractionText(fracA)} = {formatDecimal(toNumber(fracA), 3)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setANum((n) => (n === 0 ? -1 : -n))}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    aNum < 0
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-sky-50 border-sky-300 text-sky-800'
                  }`}
                >
                  Sign: {aNum < 0 ? 'Negative (−)' : 'Positive (+)'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setANum((n) => Math.max(-12, n - 1))}
                    className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Decrease numerator A"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono tabular-nums text-sm font-semibold">{aNum}</span>
                  <button
                    type="button"
                    onClick={() => setANum((n) => Math.min(12, n + 1))}
                    className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Increase numerator A"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="den-a" className="text-xs text-slate-600">
                  Denominator (parts per whole)
                </label>
                <select
                  id="den-a"
                  value={aDen}
                  onChange={(e) => setADen(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                >
                  {DENOM_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d === 1 ? '1 (Integer)' : d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Operand B Builder */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Second Rational (B)</span>
                <span className="text-xs font-mono tabular-nums text-slate-600">
                  {formatFractionText(fracB)} = {formatDecimal(toNumber(fracB), 3)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setBNum((n) => (n === 0 ? -1 : -n))}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    bNum < 0
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-sky-50 border-sky-300 text-sky-800'
                  }`}
                >
                  Sign: {bNum < 0 ? 'Negative (−)' : 'Positive (+)'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBNum((n) => Math.max(-12, n - 1))}
                    className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Decrease numerator B"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-mono tabular-nums text-sm font-semibold">{bNum}</span>
                  <button
                    type="button"
                    onClick={() => setBNum((n) => Math.min(12, n + 1))}
                    className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Increase numerator B"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="den-b" className="text-xs text-slate-600">
                  Denominator (parts per whole)
                </label>
                <select
                  id="den-b"
                  value={bDen}
                  onChange={(e) => setBDen(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                >
                  {DENOM_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d === 1 ? '1 (Integer)' : d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Exact Equivalent Forms */}
            {!isDivByZero && (
              <div className="border-t border-slate-200 pt-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-[11px] text-slate-500">Simplified</div>
                  <div className="mt-1 font-mono tabular-nums text-sm font-bold text-slate-900">
                    {formatFractionText(result)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Mixed Form</div>
                  <div className="mt-1 font-mono tabular-nums text-sm font-bold text-slate-900">
                    {mixedResult ?? formatFractionText(result)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Decimal</div>
                  <div className="mt-1 font-mono tabular-nums text-sm font-bold text-slate-900">
                    {formatDecimal(toNumber(result), 3)}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* All Ontario Grade 8 Guided Examples */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Curated Grade 8 Examples</h2>
            <div className="divide-y divide-slate-100">
              {RATIONAL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 -mx-2 rounded-md transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{p.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{p.note}</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
