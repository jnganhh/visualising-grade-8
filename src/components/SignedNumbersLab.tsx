import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Minus, Plus, RotateCcw, Shuffle, XCircle } from 'lucide-react';
import { formatDecimal, frac, formatFractionText, parseRationalInput, eqFrac } from '../utils/math';
import { AnimatedNumberLine } from './AnimatedNumberLine';

interface SignedNumbersLabProps {
  onCompleteCheck?: () => void;
}

type SignedOp = '+' | '-' | '*' | '/';
type ContextMode = 'temperature' | 'elevation' | 'bank';

interface SignedPreset {
  id: string;
  label: string;
  note: string;
  a: number;
  b: number;
  op: SignedOp;
}

const SIGNED_PRESETS: SignedPreset[] = [
  { id: 'sp-zero-pair', label: 'Zero Pairs (−5 + 8)', note: '5 negative and 5 positive counters cancel to zero', a: -5, b: 8, op: '+' },
  { id: 'sp-sub-neg', label: 'Subtract Negative (3 − (−4))', note: 'Add 4 zero pairs, remove −4, leaving +7', a: 3, b: -4, op: '-' },
  { id: 'sp-both-neg', label: 'Two Negatives (−4 + (−3))', note: 'Combining negatives moves further left from zero', a: -4, b: -3, op: '+' },
  { id: 'sp-sub-more', label: 'Crossing Zero (2 − 6)', note: 'Start at +2 and move 6 units left past zero', a: 2, b: 6, op: '-' },
  { id: 'sp-neg-mul', label: 'Negative × Negative (−3 × −4)', note: 'Opposite of 3 groups of −4 gives +12', a: -3, b: -4, op: '*' },
  { id: 'sp-neg-div', label: 'Signed Division (−12 ÷ 4)', note: 'Split −12 into 4 equal groups of −3', a: -12, b: 4, op: '/' },
];

interface PracticeProblem {
  a: number;
  b: number;
  op: SignedOp;
}

function generateSignedPractice(): PracticeProblem {
  const ops: SignedOp[] = ['+', '-', '*', '/'];
  const op = ops[Math.floor(Math.random() * ops.length)];

  if (op === '/') {
    const divisors = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
    const quotients = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
    const b = divisors[Math.floor(Math.random() * divisors.length)];
    const q = quotients[Math.floor(Math.random() * quotients.length)];
    return { a: b * q, b, op: '/' };
  }

  if (op === '*') {
    const vals = [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
    let a = vals[Math.floor(Math.random() * vals.length)];
    let b = vals[Math.floor(Math.random() * vals.length)];
    if (a > 0 && b > 0) a = -a; // Ensure at least one negative for signed practice
    return { a, b, op: '*' };
  }

  // Add / Sub with guaranteed negative involvement
  const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  let a = randInt(-10, 10);
  let b = randInt(-10, 10);
  if (a === 0) a = -4;
  if (b === 0) b = -3;
  if (a > 0 && b > 0 && op === '+') a = -a;
  return { a, b, op };
}

export const SignedNumbersLab: React.FC<SignedNumbersLabProps> = ({ onCompleteCheck }) => {
  const [a, setA] = useState<number>(-5);
  const [b, setB] = useState<number>(8);
  const [op, setOp] = useState<SignedOp>('+');
  const [contextMode, setContextMode] = useState<ContextMode>('temperature');

  // Quick Practice state
  const [practice, setPractice] = useState<PracticeProblem>(() => ({ a: 4, b: -7, op: '-' }));
  const [practiceInput, setPracticeInput] = useState<string>('');
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [showPracticeHint, setShowPracticeHint] = useState<boolean>(false);

  const isDivByZero = op === '/' && b === 0;

  const resultFrac = useMemo(() => {
    if (isDivByZero) return frac(0, 1);
    switch (op) {
      case '+':
        return frac(a + b, 1);
      case '-':
        return frac(a - b, 1);
      case '*':
        return frac(a * b, 1);
      case '/':
        return frac(a, b);
    }
  }, [a, b, op, isDivByZero]);

  const resultNum = isDivByZero ? 0 : resultFrac.num / resultFrac.den;
  const opSymbol = op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : '+';

  // Effective second term when viewing subtraction as adding the opposite
  const effectiveB = op === '-' ? -b : b;
  const zeroPairCount =
    (op === '+' || op === '-') && ((a > 0 && effectiveB < 0) || (a < 0 && effectiveB > 0))
      ? Math.min(Math.abs(a), Math.abs(effectiveB))
      : 0;

  // For Subtraction "Take Away" model: how many zero pairs must be added to a to physically remove b?
  const subTakeAwayInfo = useMemo(() => {
    if (op !== '-') return null;
    if (b === 0) return { neededZeroPairs: 0, note: 'Subtracting 0 leaves the starting counters unchanged.' };
    const sameSign = (a >= 0 && b > 0) || (a <= 0 && b < 0);
    if (sameSign && Math.abs(a) >= Math.abs(b)) {
      return {
        neededZeroPairs: 0,
        note: `You already have enough ${b > 0 ? 'positive (+)' : 'negative (−)'} counters to remove ${b} directly.`,
      };
    }
    const haveOfTargetSign = sameSign ? Math.abs(a) : 0;
    const needed = Math.abs(b) - haveOfTargetSign;
    return {
      neededZeroPairs: needed,
      note: `Add ${needed} zero pair${needed === 1 ? '' : 's'} (+1 and −1) so you can remove ${
        b > 0 ? `+${b}` : b
      }. Removing ${b < 0 ? 'negatives leaves extra positives' : 'positives leaves extra negatives'} — the same as adding ${
        -b > 0 ? `+${-b}` : -b
      }.`,
    };
  }, [a, b, op]);

  // Canadian Real-World Story Translator
  const realWorldStory = useMemo(() => {
    if (isDivByZero) return 'Division by zero is undefined in real-world measurement contexts.';
    const resText = resultFrac.den === 1 ? `${resultFrac.num > 0 ? '+' : ''}${resultFrac.num}` : formatDecimal(resultNum, 2);

    if (contextMode === 'temperature') {
      if (op === '+') {
        return `In Thunder Bay, the morning temperature is ${a} °C and changes by ${b >= 0 ? `+${b}` : b} °C, reaching ${resText} °C.`;
      }
      if (op === '-') {
        return `Comparing Ottawa's temperature (${a} °C) minus a change of ${b} °C (${
          b < 0 ? `removing ${Math.abs(b)} °C of cold warms it up` : `cooling down by ${b} °C`
        }) results in ${resText} °C.`;
      }
      if (op === '*') {
        return `If the temperature shifts by ${b >= 0 ? `+${b}` : b} °C per hour for ${Math.abs(a)} hours (${
          a < 0 ? 'looking backward in time' : 'moving forward in time'
        }), the net change is ${resText} °C.`;
      }
      return `A total temperature shift of ${a} °C over ${Math.abs(b)} equal intervals (${
        b < 0 ? 'reversed sign direction' : 'forward intervals'
      }) averages ${resText} °C per interval.`;
    }

    if (contextMode === 'elevation') {
      const elevStr = (v: number) => (v === 0 ? 'water level (0 m)' : v > 0 ? `${v} m above water level` : `${Math.abs(v)} m below water level`);
      if (op === '+' || op === '-') {
        const netMove = op === '+' ? b : -b;
        return `A Great Lakes research drone starts at ${elevStr(a)} and moves ${
          netMove >= 0 ? `up ${netMove} m` : `down ${Math.abs(netMove)} m`
        }, ending at ${elevStr(Math.round(resultNum))}.`;
      }
      if (op === '*') {
        return `${Math.abs(a)} repeated vertical steps of ${b} m (${a < 0 ? 'opposite direction' : 'forward direction'}) place the sensor at ${resText} m relative to Lake Ontario.`;
      }
      return `Dividing a ${a} m elevation change into ${Math.abs(b)} equal segments gives ${resText} m per segment.`;
    }

    // Bank Balance ($ CAD)
    const cad = (v: number) => (v < 0 ? `−$${Math.abs(v)} CAD` : `$${v} CAD`);
    if (op === '+') {
      return `Your account starts at ${cad(a)} and you record a ${b >= 0 ? `deposit of +$${b} CAD` : `charge of −$${Math.abs(b)} CAD`}, leaving a balance of ${cad(resultNum)}.`;
    }
    if (op === '-') {
      return `Starting at ${cad(a)} and removing a ${
        b < 0 ? `charge of −$${Math.abs(b)} CAD (a refund!)` : `credit of $${b} CAD`
      } gives a new balance of ${cad(resultNum)}.`;
    }
    if (op === '*') {
      return `${Math.abs(a)} ${a < 0 ? 'reversed' : 'scheduled'} transactions of ${cad(b)} equal a net account change of ${cad(resultNum)}.`;
    }
    return `Splitting ${cad(a)} equally across ${Math.abs(b)} ${b < 0 ? 'reversed' : ''} shares equals ${cad(Number(resultNum.toFixed(2)))} each.`;
  }, [a, b, op, contextMode, isDivByZero, resultFrac, resultNum]);

  // Dual-coded Counter Chip Component
  const renderCounterChip = (sign: '+' | '-', key: string, muted = false) => (
    <span
      key={key}
      className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono font-bold border select-none ${
        sign === '+'
          ? muted
            ? 'bg-amber-100 border-amber-400 text-amber-900'
            : 'bg-sky-600 border-sky-800 text-white'
          : muted
          ? 'bg-amber-100 border-amber-400 text-amber-900'
          : 'bg-rose-600 border-rose-800 text-white'
      }`}
      style={
        sign === '-' && !muted
          ? {
              backgroundImage:
                'repeating-linear-gradient(135deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 3px, transparent 3px, transparent 6px)',
            }
          : undefined
      }
      aria-label={sign === '+' ? 'positive one counter' : 'negative one counter'}
    >
      {sign}
    </span>
  );

  // Practice Problem Checking
  const practiceExpected = useMemo(() => {
    switch (practice.op) {
      case '+':
        return frac(practice.a + practice.b, 1);
      case '-':
        return frac(practice.a - practice.b, 1);
      case '*':
        return frac(practice.a * practice.b, 1);
      case '/':
        return frac(practice.a, practice.b);
    }
  }, [practice]);

  const handleCheckPractice = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRationalInput(practiceInput);
    if (!parsed) {
      setPracticeStatus('incorrect');
      return;
    }
    if (eqFrac(parsed, practiceExpected)) {
      setPracticeStatus('correct');
      onCompleteCheck?.();
    } else {
      setPracticeStatus('incorrect');
    }
  };

  const handleNewPractice = () => {
    setPractice(generateSignedPractice());
    setPracticeInput('');
    setPracticeStatus('idle');
    setShowPracticeHint(false);
  };

  const practiceOpSym = practice.op === '*' ? '×' : practice.op === '/' ? '÷' : practice.op === '-' ? '−' : '+';

  return (
    <div className="space-y-6">
      {/* Header + Quick Presets */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Ontario Grade 8 <span aria-hidden="true">·</span> Strand B2.1, B2.4 &amp; B2.5{' '}
            <span aria-hidden="true">·</span> Signed Numbers &amp; Integers
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Signed Numbers: Counters, Zero Pairs &amp; Number Line
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Build intuition for positive and negative integers across addition, subtraction, multiplication, and division
            using two-colour zero-pair counters, directional number-line jumps, and Canadian real-world contexts.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {SIGNED_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setA(p.a);
                setB(p.b);
                setOp(p.op);
              }}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-sky-500 hover:text-sky-800 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE: Counter Mat + Signed Number Line + Real-World Story (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Expression & Counter Mat Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            {/* Live Equation Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-2xl font-mono tabular-nums font-bold">
                <span className={a < 0 ? 'text-rose-700' : 'text-sky-800'}>{a < 0 ? `−${Math.abs(a)}` : a}</span>
                <span className="text-slate-400">{opSymbol}</span>
                <span className={b < 0 ? 'text-rose-700' : 'text-sky-800'}>
                  {b < 0 ? `(−${Math.abs(b)})` : b}
                </span>
                <span className="text-slate-400">=</span>
                {isDivByZero ? (
                  <span className="text-base text-rose-700 font-sans">Undefined</span>
                ) : (
                  <span className={resultNum < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                    {resultFrac.den === 1
                      ? resultFrac.num < 0
                        ? `−${Math.abs(resultFrac.num)}`
                        : resultFrac.num
                      : `${formatFractionText(resultFrac)} (${formatDecimal(resultNum, 2)})`}
                  </span>
                )}
              </div>

              {op === '-' && (
                <div className="text-xs font-mono tabular-nums text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
                  Equivalent Add-Opposite:{' '}
                  <strong className="text-slate-900">
                    {a} + ({-b >= 0 ? `+${-b}` : -b}) = {a - b}
                  </strong>
                </div>
              )}
            </div>

            {/* VISUAL MODEL 1: Counter Mat / Sign Rule Grid */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {op === '+' || op === '-'
                    ? '01. Two-Colour Counter Mat & Zero Pairs'
                    : op === '*'
                    ? '01. Equal Signed Groups & Sign Rule Matrix'
                    : '01. Signed Equal Sharing & Sign Rule'}
                </h2>
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-600 text-white text-[10px] font-mono font-bold">
                      +
                    </span>
                    Positive (+1)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold">
                      −
                    </span>
                    Negative (−1)
                  </span>
                </div>
              </div>

              {/* Addition & Subtraction Counter Mat */}
              {(op === '+' || op === '-') && (
                <div className="space-y-4">
                  {op === '-' && subTakeAwayInfo && (
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                      <strong className="text-slate-900">Subtraction Strategy:</strong> {subTakeAwayInfo.note}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Start Counters */}
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">Starting Counters ({a})</span>
                        <span className="font-mono text-slate-500">
                          {Math.abs(a)} {a < 0 ? 'negative' : 'positive'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 min-h-[36px] items-center">
                        {a === 0 ? (
                          <span className="text-xs text-slate-400 font-mono">0 counters</span>
                        ) : (
                          Array.from({ length: Math.min(14, Math.abs(a)) }).map((_, i) =>
                            renderCounterChip(a > 0 ? '+' : '-', `a-${i}`, i < zeroPairCount)
                          )
                        )}
                      </div>
                    </div>

                    {/* Change Counters */}
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {op === '-' ? `Add Opposite (${effectiveB >= 0 ? `+${effectiveB}` : effectiveB})` : `Added Counters (${b >= 0 ? `+${b}` : b})`}
                        </span>
                        <span className="font-mono text-slate-500">
                          {Math.abs(effectiveB)} {effectiveB < 0 ? 'negative' : 'positive'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 min-h-[36px] items-center">
                        {effectiveB === 0 ? (
                          <span className="text-xs text-slate-400 font-mono">0 counters</span>
                        ) : (
                          Array.from({ length: Math.min(14, Math.abs(effectiveB)) }).map((_, i) =>
                            renderCounterChip(effectiveB > 0 ? '+' : '-', `b-${i}`, i < zeroPairCount)
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Zero Pair Cancellation Banner */}
                  {zeroPairCount > 0 && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-amber-950">
                        <strong className="font-semibold">
                          {zeroPairCount} Zero Pair{zeroPairCount === 1 ? '' : 's'} Cancelled:
                        </strong>{' '}
                        Each (+1) paired with a (−1) equals 0 and drops off the mat.
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(6, zeroPairCount) }).map((_, i) => (
                          <span
                            key={`zp-${i}`}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-mono font-bold text-amber-900"
                          >
                            +−
                          </span>
                        ))}
                        {zeroPairCount > 6 && (
                          <span className="text-xs font-mono text-amber-800">+{zeroPairCount - 6} more</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Net Remaining Counters */}
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-950">
                        Remaining Net Value: {resultFrac.num > 0 ? `+${resultFrac.num}` : resultFrac.num}
                      </span>
                      <span className="font-mono text-emerald-800">
                        {resultFrac.num === 0
                          ? 'Balanced at Zero'
                          : `${Math.abs(resultFrac.num)} ${resultFrac.num > 0 ? 'positive (+)' : 'negative (−)'} left`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 min-h-[36px] items-center">
                      {resultFrac.num === 0 ? (
                        <span className="text-xs font-mono font-semibold text-emerald-800">
                          All counters cancelled — Result = 0
                        </span>
                      ) : (
                        Array.from({ length: Math.min(20, Math.abs(resultFrac.num)) }).map((_, i) =>
                          renderCounterChip(resultFrac.num > 0 ? '+' : '-', `res-${i}`)
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Multiplication & Division Sign Rule Matrix + Grouping */}
              {(op === '*' || op === '/') && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                  {/* Sign Rule 2x2 Matrix */}
                  <div className="md:col-span-5 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3">
                    <div className="text-xs font-semibold text-slate-800">
                      Sign Rule for {op === '*' ? 'Multiplication' : 'Division'}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center font-mono text-xs">
                      {(
                        [
                          { sa: '+', sb: '+', res: '+', active: a > 0 && b > 0 },
                          { sa: '+', sb: '−', res: '−', active: a > 0 && b < 0 },
                          { sa: '−', sb: '+', res: '−', active: a < 0 && b > 0 },
                          { sa: '−', sb: '−', res: '+', active: a < 0 && b < 0 },
                        ] as const
                      ).map((cell) => (
                        <div
                          key={`${cell.sa}${cell.sb}`}
                          className={`p-2.5 rounded-md border transition-colors ${
                            cell.active
                              ? cell.res === '+'
                                ? 'bg-emerald-600 border-emerald-700 text-white font-bold'
                                : 'bg-rose-600 border-rose-700 text-white font-bold'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          ({cell.sa}) {opSymbol} ({cell.sb}) = {cell.res}
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <strong>Same signs</strong> always give a <strong>positive (+)</strong> answer;{' '}
                      <strong>opposite signs</strong> always give a <strong>negative (−)</strong> answer.
                    </p>
                  </div>

                  {/* Visual Equal Groups Explanation */}
                  <div className="md:col-span-7 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
                    {op === '*' ? (
                      <>
                        <div className="text-xs text-slate-700 leading-relaxed">
                          <strong className="text-slate-900 block mb-1">Grouping Interpretation</strong>
                          {a === 0 || b === 0
                            ? 'Any signed number multiplied by 0 equals 0.'
                            : a > 0
                            ? `${a} equal groups of ${b >= 0 ? `+${b}` : b} counters total ${a * b}.`
                            : `Start with ${Math.abs(a)} groups of ${b >= 0 ? `+${b}` : b} (which gives ${
                                Math.abs(a) * b
                              }), then the negative sign on ${a} flips the sign to ${a * b}.`}
                        </div>
                        {a !== 0 && b !== 0 && (
                          <div className="flex flex-wrap gap-2">
                            {Array.from({ length: Math.min(5, Math.abs(a)) }).map((_, gIdx) => (
                              <div
                                key={gIdx}
                                className="px-2.5 py-2 rounded-md bg-white border border-slate-200 flex items-center gap-1"
                              >
                                <span className="text-[10px] font-mono text-slate-400 mr-1">G{gIdx + 1}</span>
                                <span
                                  className={`text-xs font-mono font-bold ${
                                    a * b < 0 ? 'text-rose-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {a * b < 0 ? `−${Math.abs(b)}` : `+${Math.abs(b)}`}
                                </span>
                              </div>
                            ))}
                            {Math.abs(a) > 5 && (
                              <span className="text-xs font-mono text-slate-500 self-center">
                                … ({Math.abs(a)} groups total)
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="text-xs text-slate-700 leading-relaxed">
                          <strong className="text-slate-900 block mb-1">Partitioning Interpretation</strong>
                          {isDivByZero
                            ? 'Cannot divide into 0 groups. Move Integer B away from 0.'
                            : `Splitting ${a} into ${Math.abs(b)} equal group${Math.abs(b) === 1 ? '' : 's'}${
                                b < 0 ? ' (and reversing the sign because the divisor is negative)' : ''
                              } places ${formatFractionText(resultFrac)} in each group.`}
                        </div>
                        {!isDivByZero && (
                          <div className="flex flex-wrap gap-2">
                            {Array.from({ length: Math.min(6, Math.abs(b)) }).map((_, gIdx) => (
                              <div
                                key={gIdx}
                                className="px-2.5 py-2 rounded-md bg-white border border-slate-200 text-xs font-mono font-bold text-slate-800"
                              >
                                Group {gIdx + 1}:{' '}
                                <span className={resultNum < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                                  {formatFractionText(resultFrac)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* VISUAL MODEL 2: Animated Directional Signed Number Line */}
          <AnimatedNumberLine
            a={frac(a, 1)}
            b={frac(b, 1)}
            op={op}
            result={resultFrac}
            isDivByZero={isDivByZero}
            commonDen={1}
            title="02. Animated Directional Signed Number Line"
          />

          {/* Real-World Canadian Context Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">03. Canadian Real-World Meaning</span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                {(
                  [
                    { id: 'temperature', label: 'Temperature (°C)' },
                    { id: 'elevation', label: 'Elevation (m)' },
                    { id: 'bank', label: 'Balance ($ CAD)' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setContextMode(c.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      contextMode === c.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{realWorldStory}</p>
          </section>
        </div>

        {/* RIGHT DECK: Integer Controls + Signed Number Practice Generator (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Signed Number Controls</h2>
              <button
                type="button"
                onClick={() => {
                  setA(-5);
                  setB(8);
                  setOp('+');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {/* Operation Selector */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: '+', label: 'Add (+)' },
                  { id: '-', label: 'Sub (−)' },
                  { id: '*', label: 'Mul (×)' },
                  { id: '/', label: 'Div (÷)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOp(item.id)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    op === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Integer A Slider + Stepper */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="signed-a" className="text-sm font-medium text-slate-800">
                  First Integer (<span className="font-mono">a</span>)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setA((v) => Math.max(-12, v - 1))}
                    className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                    aria-label="Decrease first integer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    className={`w-10 text-center font-mono tabular-nums text-sm font-bold ${
                      a < 0 ? 'text-rose-700' : 'text-sky-800'
                    }`}
                  >
                    {a > 0 ? `+${a}` : a}
                  </span>
                  <button
                    type="button"
                    onClick={() => setA((v) => Math.min(12, v + 1))}
                    className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                    aria-label="Increase first integer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setA((v) => -v)}
                    className="px-2 py-1 text-[11px] font-semibold rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Flip ±
                  </button>
                </div>
              </div>
              <input
                id="signed-a"
                type="range"
                min={-12}
                max={12}
                step={1}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full math-slider"
              />
            </div>

            {/* Integer B Slider + Stepper */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="signed-b" className="text-sm font-medium text-slate-800">
                  Second Integer (<span className="font-mono">b</span>)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setB((v) => Math.max(-12, v - 1))}
                    className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                    aria-label="Decrease second integer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    className={`w-10 text-center font-mono tabular-nums text-sm font-bold ${
                      b < 0 ? 'text-rose-700' : 'text-sky-800'
                    }`}
                  >
                    {b > 0 ? `+${b}` : b}
                  </span>
                  <button
                    type="button"
                    onClick={() => setB((v) => Math.min(12, v + 1))}
                    className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                    aria-label="Increase second integer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setB((v) => -v)}
                    className="px-2 py-1 text-[11px] font-semibold rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Flip ±
                  </button>
                </div>
              </div>
              <input
                id="signed-b"
                type="range"
                min={-12}
                max={12}
                step={1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full math-slider"
              />
            </div>
          </section>

          {/* Signed Numbers Quick Practice with Random Generator */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Signed Number Drill</p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">Quick Check</h2>
              </div>
              <button
                type="button"
                onClick={handleNewPractice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                New Problem
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-2">
              <span className="text-lg font-mono tabular-nums font-bold text-slate-900">
                {practice.a} {practiceOpSym} {practice.b < 0 ? `(${practice.b})` : practice.b} = ?
              </span>
              <button
                type="button"
                onClick={() => {
                  setA(Math.max(-12, Math.min(12, practice.a)));
                  setB(Math.max(-12, Math.min(12, practice.b)));
                  setOp(practice.op);
                }}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                Model on Mat
              </button>
            </div>

            <form onSubmit={handleCheckPractice} className="flex items-center gap-2">
              <input
                type="text"
                value={practiceInput}
                onChange={(e) => {
                  setPracticeInput(e.target.value);
                  if (practiceStatus !== 'idle') setPracticeStatus('idle');
                }}
                placeholder="Enter signed integer"
                aria-label="Signed number answer"
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-sky-600"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowPracticeHint((h) => !h)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showPracticeHint ? 'Hide Hint' : 'Show Hint'}
            </button>

            {showPracticeHint && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                {practice.op === '-'
                  ? `Rewrite subtraction as adding the opposite: ${practice.a} + (${-practice.b}).`
                  : practice.op === '+'
                  ? `Start at ${practice.a} on the number line and move ${
                      practice.b >= 0 ? `right ${practice.b}` : `left ${Math.abs(practice.b)}`
                    }.`
                  : `Check the sign rule first: (${practice.a < 0 ? '−' : '+'}) ${practiceOpSym} (${
                      practice.b < 0 ? '−' : '+'
                    }) = (${practiceExpected.num < 0 ? '−' : '+'}).`}
              </p>
            )}

            {practiceStatus === 'correct' && (
              <div
                role="status"
                className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Correct!</strong> Exact answer:{' '}
                  <strong className="font-mono">{formatFractionText(practiceExpected)}</strong>.
                </span>
              </div>
            )}

            {practiceStatus === 'incorrect' && (
              <div
                role="status"
                className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs"
              >
                <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                <span>
                  <strong>Check your sign.</strong> Click <em>Model on Mat</em> or open the hint to visualize it.
                </span>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
