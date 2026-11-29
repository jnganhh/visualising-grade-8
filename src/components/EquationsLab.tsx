import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  ALGEBRA_PROBLEM_STRINGS,
  AlgebraProblemString,
  EQUATION_PRESETS,
  EquationPreset,
  ProblemStringLink,
} from '../data/curriculum';
import {
  EquationStep,
  Fraction,
  LinearEquationState,
  addFrac,
  divFrac,
  eqFrac,
  formatDecimal,
  formatFractionText,
  formatLinearSide,
  frac,
  generateEquationSteps,
  mulFrac,
  parseRationalInput,
  subFrac,
  toNumber,
} from '../utils/math';
import { FractionView, LinearSideView } from './MathDisplay';

interface EquationsLabProps {
  onSolveEquation?: () => void;
}

type LabMode = 'guided' | 'interactive' | 'strings';
type BalanceOp = 'addConst' | 'subConst' | 'addX' | 'subX' | 'mul' | 'div';
type RandomCategory = 'any' | 'integers' | 'negatives' | 'rationals' | 'both-sides';

function randChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function createRandomGrade8Equation(category: RandomCategory): {
  state: LinearEquationState;
  label: string;
} {
  const chosen: Exclude<RandomCategory, 'any'> =
    category === 'any' ? randChoice(['integers', 'negatives', 'rationals', 'both-sides']) : category;

  if (chosen === 'integers') {
    const xVal = randChoice([2, 3, 4, 5, 6, 7]);
    const a = randChoice([2, 3, 4, 5]);
    const b = randChoice([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const d = a * xVal + b;
    return {
      state: { leftX: frac(a, 1), leftConst: frac(b, 1), rightX: frac(0, 1), rightConst: frac(d, 1) },
      label: 'Random Integers',
    };
  }

  if (chosen === 'negatives') {
    const xVal = randChoice([-5, -4, -3, -2, -1, 2, 3, 4]);
    const a = randChoice([-4, -3, -2]);
    const b = randChoice([-6, -4, -3, 3, 4, 5, 7]);
    const d = a * xVal + b;
    return {
      state: { leftX: frac(a, 1), leftConst: frac(b, 1), rightX: frac(0, 1), rightConst: frac(d, 1) },
      label: 'Random Negatives',
    };
  }

  if (chosen === 'rationals') {
    const coeff = randChoice([frac(1, 2), frac(-1, 2), frac(1, 3), frac(2, 3), frac(1, 4), frac(3, 4)]);
    const mult = randChoice([-3, -2, 1, 2, 3, 4]);
    const xVal = frac(coeff.den * mult, 1);
    const b = randChoice([frac(-3, 1), frac(-2, 1), frac(-1, 1), frac(1, 1), frac(2, 1), frac(3, 1), frac(1, 2)]);
    const d = addFrac(mulFrac(coeff, xVal), b);
    return {
      state: { leftX: coeff, leftConst: b, rightX: frac(0, 1), rightConst: d },
      label: 'Random Rationals',
    };
  }

  // Variables on both sides
  const xVal = randChoice([-3, -2, 1, 2, 3, 4, 5]);
  const c = randChoice([-2, -1, 1, 2]);
  const netA = randChoice([2, 3, 4]);
  const a = c + netA;
  const b = randChoice([-5, -3, -2, 2, 3, 4]);
  const d = a * xVal + b - c * xVal;
  return {
    state: { leftX: frac(a, 1), leftConst: frac(b, 1), rightX: frac(c, 1), rightConst: frac(d, 1) },
    label: 'Random Both Sides',
  };
}

export const EquationsLab: React.FC<EquationsLabProps> = ({ onSolveEquation }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(EQUATION_PRESETS[0].id);
  const [baseEquation, setBaseEquation] = useState<LinearEquationState>(EQUATION_PRESETS[0].state);
  const [mode, setMode] = useState<LabMode>('guided');

  // Guided mode state
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Interactive mode state
  const [userSteps, setUserSteps] = useState<EquationStep[]>([]);
  const [selectedOp, setSelectedOp] = useState<BalanceOp>('subConst');
  const [opValueInput, setOpValueInput] = useState<string>('3');
  const [interactiveNote, setInteractiveNote] = useState<{ type: 'info' | 'success' | 'warn'; text: string } | null>(
    null
  );

  // Custom equation builder toggle
  const [showCustomBuilder, setShowCustomBuilder] = useState<boolean>(false);
  const [customLeftX, setCustomLeftX] = useState<string>('2');
  const [customLeftC, setCustomLeftC] = useState<string>('3');
  const [customRightX, setCustomRightX] = useState<string>('0');
  const [customRightC, setCustomRightC] = useState<string>('9');
  const [customError, setCustomError] = useState<string | null>(null);

  // Random equation generator state
  const [randomCategory, setRandomCategory] = useState<RandomCategory>('any');
  const [generatedTag, setGeneratedTag] = useState<string | null>(null);

  const handleGenerateNewProblem = () => {
    let next = createRandomGrade8Equation(randomCategory);
    // Avoid repeating the exact same equation consecutively
    for (let attempt = 0; attempt < 4; attempt++) {
      const same =
        eqFrac(next.state.leftX, baseEquation.leftX) &&
        eqFrac(next.state.leftConst, baseEquation.leftConst) &&
        eqFrac(next.state.rightX, baseEquation.rightX) &&
        eqFrac(next.state.rightConst, baseEquation.rightConst);
      if (!same) break;
      next = createRandomGrade8Equation(randomCategory);
    }
    setSelectedPresetId('generated');
    setGeneratedTag(next.label);
    setBaseEquation(next.state);
    setShowCustomBuilder(false);
    if (mode === 'strings') {
      setMode('interactive');
    }
  };

  // Algebra Problem Strings state
  const [activeStringId, setActiveStringId] = useState<string>(ALGEBRA_PROBLEM_STRINGS[0].id);
  const [stringUnlockedCount, setStringUnlockedCount] = useState<number>(1);
  const [stringSolvedIds, setStringSolvedIds] = useState<string[]>([]);
  const [stringAnswerInput, setStringAnswerInput] = useState<string>('');
  const [stringFeedback, setStringFeedback] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [showStringHint, setShowStringHint] = useState<boolean>(false);

  const activeString: AlgebraProblemString =
    ALGEBRA_PROBLEM_STRINGS.find((s) => s.id === activeStringId) ?? ALGEBRA_PROBLEM_STRINGS[0];
  const currentLinkIdx = Math.min(stringUnlockedCount - 1, activeString.links.length - 1);
  const currentLink: ProblemStringLink = activeString.links[currentLinkIdx];
  const isStringComplete = activeString.links.every((l) => stringSolvedIds.includes(l.id));

  const handleSelectString = (next: AlgebraProblemString) => {
    setActiveStringId(next.id);
    setStringUnlockedCount(1);
    setStringSolvedIds([]);
    setStringAnswerInput('');
    setStringFeedback('idle');
    setShowStringHint(false);
  };

  const handleSubmitStringLink = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRationalInput(stringAnswerInput);
    if (!parsed) {
      setStringFeedback('incorrect');
      return;
    }
    if (eqFrac(parsed, currentLink.answer)) {
      setStringFeedback('correct');
      if (!stringSolvedIds.includes(currentLink.id)) {
        setStringSolvedIds((prev) => [...prev, currentLink.id]);
        onSolveEquation?.();
      }
    } else {
      setStringFeedback('incorrect');
    }
  };

  const handleAdvanceStringLink = () => {
    if (stringUnlockedCount < activeString.links.length) {
      setStringUnlockedCount((c) => c + 1);
      setStringAnswerInput('');
      setStringFeedback('idle');
      setShowStringHint(false);
    }
  };

  const handleInspectLinkOnScale = (link: ProblemStringLink) => {
    setSelectedPresetId('custom');
    setBaseEquation(link.state);
    setMode('guided');
  };

  const guidedSteps = useMemo(() => generateEquationSteps(baseEquation), [baseEquation]);

  // Reset interactive history whenever baseEquation changes
  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
    setUserSteps([
      {
        state: baseEquation,
        actionLabel: 'Original Equation',
        operationSummary: 'Start balanced',
        explanation: 'Choose an inverse operation to apply identically to both sides until x is isolated.',
      },
    ]);
    setInteractiveNote(null);

    // Smart default value for interactive mode
    if (baseEquation.rightX.num !== 0) {
      setSelectedOp(baseEquation.rightX.num > 0 ? 'subX' : 'addX');
      setOpValueInput(formatFractionText({ num: Math.abs(baseEquation.rightX.num), den: baseEquation.rightX.den }));
    } else if (baseEquation.leftConst.num !== 0) {
      setSelectedOp(baseEquation.leftConst.num > 0 ? 'subConst' : 'addConst');
      setOpValueInput(
        formatFractionText({ num: Math.abs(baseEquation.leftConst.num), den: baseEquation.leftConst.den })
      );
    } else {
      setSelectedOp('div');
      setOpValueInput(formatFractionText(baseEquation.leftX));
    }
  }, [baseEquation]);

  // Auto-play timer for Guided Mode
  useEffect(() => {
    if (!isPlaying || mode !== 'guided') return;
    if (stepIndex >= guidedSteps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(guidedSteps.length - 1, i + 1));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isPlaying, mode, stepIndex, guidedSteps.length]);

  const activeSteps = mode === 'guided' ? guidedSteps : userSteps;
  const activeStepIdx = mode === 'guided' ? Math.min(stepIndex, guidedSteps.length - 1) : userSteps.length - 1;
  const currentStep = activeSteps[activeStepIdx] ?? activeSteps[0];
  const currState = currentStep.state;

  const isSolved =
    (eqFrac(currState.leftX, frac(1, 1)) && currState.leftConst.num === 0 && currState.rightX.num === 0) ||
    (eqFrac(currState.rightX, frac(1, 1)) && currState.rightConst.num === 0 && currState.leftX.num === 0);

  const finalSolution: Fraction | null = useMemo(() => {
    const netX = subFrac(baseEquation.leftX, baseEquation.rightX);
    if (netX.num === 0) return null;
    const netConst = subFrac(baseEquation.rightConst, baseEquation.leftConst);
    return divFrac(netConst, netX);
  }, [baseEquation]);

  const handleSelectPreset = (preset: EquationPreset) => {
    setSelectedPresetId(preset.id);
    setGeneratedTag(null);
    setBaseEquation(preset.state);
    setShowCustomBuilder(false);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const lx = parseRationalInput(customLeftX);
    const lc = parseRationalInput(customLeftC);
    const rx = parseRationalInput(customRightX);
    const rc = parseRationalInput(customRightC);

    if (!lx || !lc || !rx || !rc) {
      setCustomError('Enter valid integers, fractions (e.g. 2/3), or decimals (e.g. -0.5).');
      return;
    }
    const netX = subFrac(lx, rx);
    if (netX.num === 0) {
      setCustomError('The x coefficients on both sides cannot be equal (there must be an x term to solve).');
      return;
    }

    setCustomError(null);
    setSelectedPresetId('custom');
    setBaseEquation({
      leftX: lx,
      leftConst: lc,
      rightX: rx,
      rightConst: rc,
    });
    setShowCustomBuilder(false);
  };

  const handleApplyInteractiveOp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSolved) return;

    const val = parseRationalInput(opValueInput);
    if (!val || val.num === 0) {
      setInteractiveNote({ type: 'warn', text: 'Enter a non-zero integer, fraction (like 1/2), or decimal.' });
      return;
    }

    let nextState: LinearEquationState = { ...currState };
    let actionLabel = '';
    let operationSummary = '';
    let explanation = '';

    const valStr = formatFractionText(val);

    switch (selectedOp) {
      case 'addConst':
        nextState = {
          ...currState,
          leftConst: addFrac(currState.leftConst, val),
          rightConst: addFrac(currState.rightConst, val),
        };
        actionLabel = `Add ${valStr} to both sides`;
        operationSummary = `+ ${valStr} to both sides`;
        explanation = `Added ${valStr} to both pans to keep the scale balanced.`;
        break;
      case 'subConst':
        nextState = {
          ...currState,
          leftConst: subFrac(currState.leftConst, val),
          rightConst: subFrac(currState.rightConst, val),
        };
        actionLabel = `Subtract ${valStr} from both sides`;
        operationSummary = `− ${valStr} from both sides`;
        explanation = `Subtracted ${valStr} from both pans to keep the scale balanced.`;
        break;
      case 'addX':
        nextState = {
          ...currState,
          leftX: addFrac(currState.leftX, val),
          rightX: addFrac(currState.rightX, val),
        };
        actionLabel = `Add ${valStr === '1' ? '' : valStr}x to both sides`;
        operationSummary = `+ ${valStr === '1' ? '' : valStr}x to both sides`;
        explanation = `Added ${valStr === '1' ? '' : valStr}x to both sides.`;
        break;
      case 'subX':
        nextState = {
          ...currState,
          leftX: subFrac(currState.leftX, val),
          rightX: subFrac(currState.rightX, val),
        };
        actionLabel = `Subtract ${valStr === '1' ? '' : valStr}x from both sides`;
        operationSummary = `− ${valStr === '1' ? '' : valStr}x from both sides`;
        explanation = `Subtracted ${valStr === '1' ? '' : valStr}x from both sides.`;
        break;
      case 'mul':
        nextState = {
          leftX: mulFrac(currState.leftX, val),
          leftConst: mulFrac(currState.leftConst, val),
          rightX: mulFrac(currState.rightX, val),
          rightConst: mulFrac(currState.rightConst, val),
        };
        actionLabel = `Multiply both sides by ${valStr}`;
        operationSummary = `× (${valStr}) on both sides`;
        explanation = `Scaled every term on both pans by ×${valStr}.`;
        break;
      case 'div':
        nextState = {
          leftX: divFrac(currState.leftX, val),
          leftConst: divFrac(currState.leftConst, val),
          rightX: divFrac(currState.rightX, val),
          rightConst: divFrac(currState.rightConst, val),
        };
        actionLabel = `Divide both sides by ${valStr}`;
        operationSummary = `÷ (${valStr}) on both sides`;
        explanation = `Divided every term on both pans equally by ${valStr}.`;
        break;
    }

    const nowSolved =
      (eqFrac(nextState.leftX, frac(1, 1)) && nextState.leftConst.num === 0 && nextState.rightX.num === 0) ||
      (eqFrac(nextState.rightX, frac(1, 1)) && nextState.rightConst.num === 0 && nextState.leftX.num === 0);

    setUserSteps((prev) => [
      ...prev,
      {
        state: nextState,
        actionLabel,
        operationSummary,
        explanation,
        solved: nowSolved,
      },
    ]);

    if (nowSolved) {
      setInteractiveNote({
        type: 'success',
        text: 'Balanced and solved! You isolated x using valid inverse operations on both sides.',
      });
      onSolveEquation?.();
    } else {
      // Suggest next smart value
      if (nextState.rightX.num !== 0) {
        setSelectedOp(nextState.rightX.num > 0 ? 'subX' : 'addX');
        setOpValueInput(formatFractionText({ num: Math.abs(nextState.rightX.num), den: nextState.rightX.den }));
      } else if (nextState.leftConst.num !== 0) {
        setSelectedOp(nextState.leftConst.num > 0 ? 'subConst' : 'addConst');
        setOpValueInput(formatFractionText({ num: Math.abs(nextState.leftConst.num), den: nextState.leftConst.den }));
      } else if (nextState.leftX.den > 1) {
        setSelectedOp('mul');
        setOpValueInput(formatFractionText(frac(nextState.leftX.den, nextState.leftX.num)));
      } else {
        setSelectedOp('div');
        setOpValueInput(formatFractionText(nextState.leftX));
      }
      setInteractiveNote({ type: 'info', text: `Applied: ${actionLabel}. Continue isolating x.` });
    }
  };

  // Visual Algebra Tiles Renderer for each pan of the balance scale
  const renderPanTiles = (xCoeff: Fraction, constant: Fraction, sideName: string) => {
    const xVal = toNumber(xCoeff);
    const cVal = toNumber(constant);
    const absXWhole = Math.floor(Math.abs(xVal));
    const absXRemNum = Math.abs(xCoeff.num) % xCoeff.den;
    const xIsNeg = xCoeff.num < 0;

    const absCWhole = Math.floor(Math.abs(cVal));
    const absCRemNum = Math.abs(constant.num) % constant.den;
    const cIsNeg = constant.num < 0;

    const showCompactX = absXWhole > 5;
    const showCompactC = absCWhole > 10;

    if (xCoeff.num === 0 && constant.num === 0) {
      return (
        <div className="min-h-[84px] flex items-center justify-center text-xs font-mono text-slate-400">
          Empty pan (0)
        </div>
      );
    }

    return (
      <div className="min-h-[84px] flex flex-col justify-end items-center gap-2 p-2" aria-label={`${sideName} pan tiles`}>
        {/* Variable X Tiles */}
        {xCoeff.num !== 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {showCompactX ? (
              <div
                className={`px-3 py-2 rounded-md border text-xs font-mono font-bold ${
                  xIsNeg
                    ? 'bg-rose-50 border-rose-400 text-rose-800'
                    : 'bg-sky-600 border-sky-700 text-white'
                }`}
              >
                {formatFractionText(xCoeff)}x
              </div>
            ) : (
              <>
                {Array.from({ length: absXWhole }).map((_, idx) => (
                  <div
                    key={`x-${idx}`}
                    className={`w-12 h-8 rounded-md border flex items-center justify-center text-xs font-mono font-bold shadow-xs ${
                      xIsNeg
                        ? 'bg-rose-600 border-rose-800 text-white'
                        : 'bg-sky-600 border-sky-800 text-white'
                    }`}
                    style={
                      xIsNeg
                        ? {
                            backgroundImage:
                              'repeating-linear-gradient(135deg, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 4px, transparent 4px, transparent 8px)',
                          }
                        : undefined
                    }
                  >
                    {xIsNeg ? '−x' : 'x'}
                  </div>
                ))}
                {absXRemNum > 0 && (
                  <div
                    className={`relative h-8 px-2.5 rounded-md border-2 border-dashed flex items-center justify-center text-xs font-mono font-bold overflow-hidden ${
                      xIsNeg
                        ? 'border-rose-500 text-rose-900 bg-rose-50'
                        : 'border-sky-600 text-sky-950 bg-sky-50'
                    }`}
                    title={`Fractional variable tile: ${xIsNeg ? '-' : ''}${absXRemNum}/${xCoeff.den}x`}
                  >
                    <div
                      className={`absolute left-0 top-0 bottom-0 opacity-25 ${xIsNeg ? 'bg-rose-600' : 'bg-sky-600'}`}
                      style={{ width: `${(absXRemNum / xCoeff.den) * 100}%` }}
                    />
                    <span className="relative z-10">
                      {xIsNeg ? '−' : ''}
                      {absXRemNum}/{xCoeff.den}x
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Constant Unit Tiles */}
        {constant.num !== 0 && (
          <div className="flex flex-wrap justify-center gap-1">
            {showCompactC ? (
              <div
                className={`px-3 py-1.5 rounded border text-xs font-mono font-bold ${
                  cIsNeg
                    ? 'bg-rose-100 border-rose-400 text-rose-900'
                    : 'bg-emerald-100 border-emerald-400 text-emerald-900'
                }`}
              >
                {cIsNeg ? '' : '+'}
                {formatFractionText(constant)}
              </div>
            ) : (
              <>
                {Array.from({ length: absCWhole }).map((_, idx) => (
                  <div
                    key={`c-${idx}`}
                    className={`w-7 h-7 rounded border flex items-center justify-center text-[11px] font-mono font-bold ${
                      cIsNeg
                        ? 'bg-rose-100 border-rose-400 text-rose-800'
                        : 'bg-emerald-100 border-emerald-400 text-emerald-900'
                    }`}
                  >
                    {cIsNeg ? '−1' : '+1'}
                  </div>
                ))}
                {absCRemNum > 0 && (
                  <div
                    className={`px-2 h-7 rounded border border-dashed flex items-center justify-center text-[11px] font-mono font-bold ${
                      cIsNeg
                        ? 'bg-rose-50 border-rose-400 text-rose-800'
                        : 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    }`}
                  >
                    {cIsNeg ? '−' : '+'}
                    {absCRemNum}/{constant.den}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // Verification calculation (LS = RS) using baseEquation and finalSolution
  const verification = useMemo(() => {
    if (!finalSolution) return null;
    const lsVal = addFrac(mulFrac(baseEquation.leftX, finalSolution), baseEquation.leftConst);
    const rsVal = addFrac(mulFrac(baseEquation.rightX, finalSolution), baseEquation.rightConst);
    return {
      x: finalSolution,
      ls: lsVal,
      rs: rsVal,
      matches: eqFrac(lsVal, rsVal),
    };
  }, [baseEquation, finalSolution]);

  return (
    <div className="space-y-6">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 tracking-tight">
            Ontario Grade 8 <span aria-hidden="true">·</span> Strand C2.2 &amp; C2.3 <span aria-hidden="true">·</span>{' '}
            Algebra &amp; Equations
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Visual Balance Scale &amp; Step-by-Step Solver
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Solve linear equations with integers, negatives, and rational coefficients by connecting physical algebra
            tiles on a balance scale with symbolic inverse operations.
          </p>
        </div>

        {/* Guided vs Interactive vs Problem Strings Mode Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setMode('guided')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'guided' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Guided Steps
          </button>
          <button
            type="button"
            onClick={() => setMode('interactive')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'interactive' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Solve It Yourself
          </button>
          <button
            type="button"
            onClick={() => setMode('strings')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'strings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Problem Strings
          </button>
        </div>
      </div>

      {mode === 'strings' ? (
        /* ALGEBRA PROBLEM STRINGS WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT STAGE: Progressive Problem String Thread (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-sky-800">
                    Relational Reasoning · Link {currentLinkIdx + 1} of {activeString.links.length}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">{activeString.title}</h2>
                  <p className="text-xs text-slate-600 mt-1">{activeString.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectString(activeString)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart String
                </button>
              </div>

              {/* Progressive String History Table */}
              <div className="space-y-3">
                {activeString.links.slice(0, stringUnlockedCount).map((link, idx) => {
                  const solved = stringSolvedIds.includes(link.id);
                  const isActiveLink = idx === currentLinkIdx && !isStringComplete;

                  return (
                    <div
                      key={link.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        solved
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : isActiveLink
                          ? 'bg-slate-50 border-sky-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-semibold text-slate-400">0{idx + 1}.</span>
                          <div className="flex items-center gap-2 text-slate-900">
                            <LinearSideView xCoeff={link.state.leftX} constant={link.state.leftConst} size="md" />
                            <span className="font-mono font-bold text-slate-400">=</span>
                            <LinearSideView xCoeff={link.state.rightX} constant={link.state.rightConst} size="md" />
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {solved && (
                            <span className="inline-flex items-center gap-1.5 text-sm font-mono tabular-nums font-bold text-emerald-800">
                              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                              x = {formatFractionText(link.answer)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleInspectLinkOnScale(link)}
                            className="text-xs font-medium text-sky-700 hover:text-sky-900 underline-offset-2 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                          >
                            View on Scale
                          </button>
                        </div>
                      </div>

                      {/* Connection Prompt or Post-Solve Pattern Takeaway */}
                      {solved ? (
                        <p className="mt-2.5 pl-7 text-xs text-emerald-950 leading-relaxed">
                          <strong className="font-semibold">Pattern Noticed:</strong> {link.patternTakeaway}
                        </p>
                      ) : (
                        <div className="mt-3 pl-7 space-y-3">
                          <p className="text-xs font-medium text-slate-700 leading-relaxed">{link.connectionPrompt}</p>

                          <form onSubmit={handleSubmitStringLink} className="flex flex-wrap items-center gap-2">
                            <label htmlFor="string-ans" className="text-xs font-mono font-semibold text-slate-700">
                              x =
                            </label>
                            <input
                              id="string-ans"
                              type="text"
                              value={stringAnswerInput}
                              onChange={(e) => {
                                setStringAnswerInput(e.target.value);
                                if (stringFeedback !== 'idle') setStringFeedback('idle');
                              }}
                              placeholder="Enter fraction or integer"
                              className="w-44 px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-sky-600"
                            />
                            <button
                              type="submit"
                              className="px-4 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Check Link
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowStringHint((h) => !h)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                              {showStringHint ? 'Hide Hint' : 'Hint'}
                            </button>
                          </form>

                          {showStringHint && (
                            <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-md p-2.5 leading-relaxed">
                              {link.connectionHint}
                            </p>
                          )}

                          {stringFeedback === 'incorrect' && (
                            <div
                              role="status"
                              className="flex items-center gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-3 py-2"
                            >
                              <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                              <span>Not quite — look closely at what changed from the previous equation, or check the hint.</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Next Link Button or String Completion Summary */}
              {stringSolvedIds.includes(currentLink.id) && stringUnlockedCount < activeString.links.length && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAdvanceStringLink}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Reveal Next Link (0{stringUnlockedCount + 1})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {isStringComplete && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Problem String Complete — Big Idea</span>
                  </div>
                  <p className="text-xs text-emerald-950 leading-relaxed">{activeString.bigIdea}</p>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT DECK: Problem String Selector & Classroom Strategy Guide (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Choose a Problem String</p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">Ontario Grade 8 Sequences</h2>
              </div>

              <div className="divide-y divide-slate-100">
                {ALGEBRA_PROBLEM_STRINGS.map((str) => {
                  const active = str.id === activeString.id;
                  return (
                    <button
                      key={str.id}
                      type="button"
                      onClick={() => handleSelectString(str)}
                      className={`w-full py-3 px-2.5 -mx-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                        active ? 'bg-sky-50 text-sky-950' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="text-sm font-semibold">{str.title}</div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{str.focus}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">How to Use Problem Strings</h2>
              <ol className="list-decimal pl-4 space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>Solve the first anchor equation cleanly to establish your baseline value of x.</li>
                <li>Before solving the next link, ask: <em>"What stayed the same, and what single number changed?"</em></li>
                <li>Predict how that change scales or shifts x, then verify by clicking <strong>View on Scale</strong> anytime.</li>
              </ol>
            </section>
          </aside>
        </div>
      ) : (
        /* Two-Zone Sandbox Layout for Guided & Interactive Balance Scale */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE: Interactive Balance Scale + Algebraic Solution Ledger (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Visual Balance Scale Stage */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            {/* Current Equation + Guided Playback Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3 text-slate-900">
                <LinearSideView xCoeff={currState.leftX} constant={currState.leftConst} size="lg" />
                <span className="text-xl font-mono font-bold text-slate-400">=</span>
                <LinearSideView xCoeff={currState.rightX} constant={currState.rightConst} size="lg" />
              </div>

              {mode === 'guided' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) => Math.max(0, i - 1));
                    }}
                    disabled={activeStepIdx === 0}
                    className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Previous step"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStepIdx >= guidedSteps.length - 1) {
                        setStepIndex(0);
                        setIsPlaying(true);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-sky-700 text-white hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isPlaying ? 'Playing…' : `Step ${activeStepIdx + 1} of ${guidedSteps.length}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) => Math.min(guidedSteps.length - 1, i + 1));
                    }}
                    disabled={activeStepIdx >= guidedSteps.length - 1}
                    className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Next step"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateNewProblem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Generate New Problem
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateNewProblem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Generate New Problem
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserSteps([
                        {
                          state: baseEquation,
                          actionLabel: 'Original Equation',
                          operationSummary: 'Start balanced',
                          explanation: 'Apply the same inverse operation to both sides to isolate x.',
                        },
                      ]);
                      setInteractiveNote(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart Solve
                  </button>
                </div>
              )}
            </div>

            {/* Step Explanation Callout */}
            <div
              className={`rounded-lg p-4 border ${
                isSolved ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${isSolved ? 'text-emerald-800' : 'text-sky-800'}`}>
                  {currentStep.actionLabel}
                </span>
                <span className="text-xs font-mono text-slate-500">
                  {isSolved ? 'Solved · Scale Balanced' : 'Status: Balanced (LS = RS)'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">{currentStep.explanation}</p>
            </div>

            {/* Balance Scale Visual Container */}
            <div className="pt-2 pb-1">
              <div className="grid grid-cols-11 items-end gap-2">
                {/* Left Pan */}
                <div className="col-span-5 flex flex-col items-center">
                  <div className="w-full rounded-t-lg bg-slate-50 border border-slate-200 border-b-0">
                    {renderPanTiles(currState.leftX, currState.leftConst, 'Left')}
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full" />
                  <div className="mt-1.5 text-xs font-mono font-semibold text-slate-600">
                    Left Side: {formatLinearSide(currState.leftX, currState.leftConst)}
                  </div>
                </div>

                {/* Center Equality Indicator */}
                <div className="col-span-1 flex flex-col items-center justify-end pb-5">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-base">
                    =
                  </div>
                </div>

                {/* Right Pan */}
                <div className="col-span-5 flex flex-col items-center">
                  <div className="w-full rounded-t-lg bg-slate-50 border border-slate-200 border-b-0">
                    {renderPanTiles(currState.rightX, currState.rightConst, 'Right')}
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full" />
                  <div className="mt-1.5 text-xs font-mono font-semibold text-slate-600">
                    Right Side: {formatLinearSide(currState.rightX, currState.rightConst)}
                  </div>
                </div>
              </div>

              {/* Balance Beam & Fulcrum SVG */}
              <svg viewBox="0 0 600 58" className="w-full h-auto mt-1" aria-hidden="true">
                <line x1="72" y1="12" x2="528" y2="12" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
                <polygon points="300,14 276,52 324,52" fill="#0F172A" />
                <circle cx="300" cy="12" r="5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
                <line x1="250" y1="53" x2="350" y2="53" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
              </svg>

              {/* Tile Legend (Dual-coded text + pattern) */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-5 h-3.5 rounded bg-sky-600" />
                  <span>Positive x</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-5 h-3.5 rounded bg-rose-600"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(135deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 3px, transparent 3px, transparent 6px)',
                    }}
                  />
                  <span>Negative −x (hatched)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400" />
                  <span>Positive Unit (+1)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3.5 h-3.5 rounded bg-rose-100 border border-rose-400" />
                  <span>Negative Unit (−1)</span>
                </span>
              </div>
            </div>
          </section>

          {/* Step-by-Step Algebraic Solution Tape + Verification */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Step-by-Step Algebraic Record</h2>
              <span className="text-xs text-slate-500">Click any step to inspect the scale</span>
            </div>

            <div className="divide-y divide-slate-100">
              {activeSteps.map((s, idx) => {
                const isCurrent = idx === activeStepIdx;
                const isRevealed = mode === 'interactive' || idx <= activeStepIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (mode === 'guided') {
                        setIsPlaying(false);
                        setStepIndex(idx);
                      }
                    }}
                    className={`w-full py-3 px-3 -mx-3 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-left transition-colors ${
                      mode === 'guided' ? 'cursor-pointer hover:bg-slate-50' : ''
                    } ${isCurrent ? 'bg-sky-50/80' : ''} ${!isRevealed ? 'opacity-45' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-semibold text-slate-400 w-5">{idx + 1}.</span>
                      <div className="flex items-center gap-2 text-slate-900">
                        <LinearSideView xCoeff={s.state.leftX} constant={s.state.leftConst} size="sm" />
                        <span className="font-mono font-bold text-slate-400">=</span>
                        <LinearSideView xCoeff={s.state.rightX} constant={s.state.rightConst} size="sm" />
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-600 pl-8 sm:pl-0">{s.operationSummary}</span>
                  </button>
                );
              })}
            </div>

            {/* LS = RS Verification Box when solved */}
            {isSolved && verification && (
              <div className="pt-4 border-t border-slate-200">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-900 text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>
                      Verify Solution: x = {formatFractionText(verification.x)} (
                      {formatDecimal(toNumber(verification.x), 3)})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums text-emerald-950 pt-1">
                    <div className="bg-white/80 rounded-md p-2.5 border border-emerald-200/80">
                      <span className="text-slate-500 font-sans block mb-0.5">Left Side (LS)</span>
                      ({formatFractionText(baseEquation.leftX)})({formatFractionText(verification.x)})
                      {baseEquation.leftConst.num !== 0
                        ? ` ${baseEquation.leftConst.num < 0 ? '−' : '+'} ${formatFractionText({
                            num: Math.abs(baseEquation.leftConst.num),
                            den: baseEquation.leftConst.den,
                          })}`
                        : ''}{' '}
                      = <strong className="text-emerald-800">{formatFractionText(verification.ls)}</strong>
                    </div>
                    <div className="bg-white/80 rounded-md p-2.5 border border-emerald-200/80">
                      <span className="text-slate-500 font-sans block mb-0.5">Right Side (RS)</span>
                      {baseEquation.rightX.num !== 0
                        ? `(${formatFractionText(baseEquation.rightX)})(${formatFractionText(verification.x)}) ${
                            baseEquation.rightConst.num < 0 ? '−' : '+'
                          } ${formatFractionText({
                            num: Math.abs(baseEquation.rightConst.num),
                            den: baseEquation.rightConst.den,
                          })}`
                        : formatFractionText(baseEquation.rightConst)}{' '}
                      = <strong className="text-emerald-800">{formatFractionText(verification.rs)}</strong>
                    </div>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Since LS = RS ({formatFractionText(verification.ls)} = {formatFractionText(verification.rs)}), the
                    solution is verified.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT DECK: Interactive Inverse Operator (or Guided Presets) + Custom Builder (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Interactive Balance Action Form (shown in Interactive Mode) */}
          {mode === 'interactive' && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-sky-700">Apply to Both Sides</p>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">Choose Inverse Operation</h2>
              </div>

              <form onSubmit={handleApplyInteractiveOp} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'addConst', label: 'Add (+ c)' },
                      { id: 'subConst', label: 'Subtract (− c)' },
                      { id: 'addX', label: 'Add (+ kx)' },
                      { id: 'subX', label: 'Subtract (− kx)' },
                      { id: 'mul', label: 'Multiply (× k)' },
                      { id: 'div', label: 'Divide (÷ k)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isSolved}
                      onClick={() => setSelectedOp(item.id)}
                      className={`py-2 px-2.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedOp === item.id
                          ? 'bg-sky-50 border-sky-600 text-sky-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    disabled={isSolved}
                    value={opValueInput}
                    onChange={(e) => setOpValueInput(e.target.value)}
                    placeholder="e.g. 3 or 1/2"
                    aria-label="Operation value"
                    className="flex-1 min-w-0 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-sky-600"
                  />
                  <button
                    type="submit"
                    disabled={isSolved}
                    className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </form>

              {interactiveNote && (
                <div
                  role="status"
                  className={`p-3 rounded-lg text-xs leading-relaxed border ${
                    interactiveNote.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : interactiveNote.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {interactiveNote.text}
                </div>
              )}
            </section>
          )}

          {/* Equation Preset Library + Random Generator + Custom Equation Builder */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Grade 8 Equations</h2>
              <button
                type="button"
                onClick={() => setShowCustomBuilder((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showCustomBuilder ? 'Hide Builder' : 'Custom Equation'}
              </button>
            </div>

            {/* Fresh Random Problem Generator Controls */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="eq-gen-type" className="text-xs font-semibold text-slate-700">
                  Random Practice Type
                </label>
                <select
                  id="eq-gen-type"
                  value={randomCategory}
                  onChange={(e) => setRandomCategory(e.target.value as RandomCategory)}
                  className="px-2 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
                >
                  <option value="any">Any Grade 8 Type</option>
                  <option value="integers">Two-Step Integers</option>
                  <option value="negatives">Negative Coefficients</option>
                  <option value="rationals">Fractional Coefficients</option>
                  <option value="both-sides">Variables on Both Sides</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleGenerateNewProblem}
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-800 rounded-md transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Generate New Problem
              </button>
              {generatedTag && selectedPresetId === 'generated' && (
                <p className="text-[11px] text-sky-800 font-medium text-center">
                  Active: {generatedTag} · Solve on the scale or step through!
                </p>
              )}
            </div>

            {showCustomBuilder && (
              <form
                onSubmit={handleApplyCustom}
                className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Build <span className="font-mono">ax + b = cx + d</span> (fractions allowed)
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-600">Left x (a)</span>
                    <input
                      type="text"
                      value={customLeftX}
                      onChange={(e) => setCustomLeftX(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-600">Left const (b)</span>
                    <input
                      type="text"
                      value={customLeftC}
                      onChange={(e) => setCustomLeftC(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-600">Right x (c)</span>
                    <input
                      type="text"
                      value={customRightX}
                      onChange={(e) => setCustomRightX(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-600">Right const (d)</span>
                    <input
                      type="text"
                      value={customRightC}
                      onChange={(e) => setCustomRightC(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </label>
                </div>
                {customError && <p className="text-xs text-rose-700">{customError}</p>}
                <button
                  type="submit"
                  className="w-full py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  Load onto Balance Scale
                </button>
              </form>
            )}

            <div className="divide-y divide-slate-100">
              {EQUATION_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`w-full py-2.5 px-2.5 -mx-2.5 rounded-lg flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      active ? 'bg-sky-50 text-sky-950' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-mono tabular-nums text-sm font-semibold">{preset.displayEquation}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{preset.category}</div>
                    </div>
                    <FractionView
                      value={divFrac(
                        subFrac(preset.state.rightConst, preset.state.leftConst),
                        subFrac(preset.state.leftX, preset.state.rightX)
                      )}
                      size="sm"
                      className="text-slate-400"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
      )}
    </div>
  );
};
