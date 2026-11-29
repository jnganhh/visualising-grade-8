export interface Fraction {
  num: number;
  den: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 1;
  return (x * y) / gcd(x, y);
}

export function frac(num: number, den = 1): Fraction {
  if (den === 0) return { num: 0, den: 1 };
  const sign = den < 0 ? -1 : 1;
  const n = Math.round(num) * sign;
  const d = Math.abs(Math.round(den));
  if (n === 0) return { num: 0, den: 1 };
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

export function rawFrac(num: number, den = 1): Fraction {
  if (den === 0) return { num: 0, den: 1 };
  const sign = den < 0 ? -1 : 1;
  return { num: Math.round(num) * sign, den: Math.abs(Math.round(den)) };
}

export function addFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

export function divFrac(a: Fraction, b: Fraction): Fraction {
  if (b.num === 0) return { num: 0, den: 1 };
  return frac(a.num * b.den, a.den * b.num);
}

export function negFrac(a: Fraction): Fraction {
  return frac(-a.num, a.den);
}

export function absFrac(a: Fraction): Fraction {
  return frac(Math.abs(a.num), a.den);
}

export function eqFrac(a: Fraction, b: Fraction): boolean {
  const sa = frac(a.num, a.den);
  const sb = frac(b.num, b.den);
  return sa.num === sb.num && sa.den === sb.den;
}

export function toNumber(a: Fraction): number {
  return a.num / a.den;
}

export function formatDecimal(val: number, maxDecimals = 3): string {
  if (Math.abs(val) < 1e-9) return '0';
  const rounded = Number(val.toFixed(maxDecimals));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

export function formatFractionText(f: Fraction): string {
  const s = frac(f.num, f.den);
  if (s.den === 1) return `${s.num}`;
  return `${s.num}/${s.den}`;
}

export function formatMixedText(f: Fraction): string | null {
  const s = frac(f.num, f.den);
  if (s.den === 1 || Math.abs(s.num) < s.den) return null;
  const sign = s.num < 0 ? '-' : '';
  const absNum = Math.abs(s.num);
  const whole = Math.floor(absNum / s.den);
  const rem = absNum % s.den;
  if (rem === 0) return `${sign}${whole}`;
  return `${sign}${whole} ${rem}/${s.den}`;
}

/**
 * Parses user input such as "-3/4", "1.5", "-2 1/2", "4" into a simplified Fraction.
 */
export function parseRationalInput(raw: string): Fraction | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;

  // Mixed number e.g. "-1 2/3"
  const mixedMatch = cleaned.match(/^([+-]?)(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const sign = mixedMatch[1] === '-' ? -1 : 1;
    const whole = parseInt(mixedMatch[2], 10);
    const num = parseInt(mixedMatch[3], 10);
    const den = parseInt(mixedMatch[4], 10);
    if (den === 0) return null;
    return frac(sign * (whole * den + num), den);
  }

  // Fraction e.g. "-3/4"
  const fracMatch = cleaned.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fracMatch) {
    const num = parseInt(fracMatch[1], 10);
    const den = parseInt(fracMatch[2], 10);
    if (den === 0) return null;
    return frac(num, den);
  }

  // Decimal or integer e.g. "-2.25"
  const decMatch = cleaned.match(/^[+-]?(\d+(\.\d+)?|\.\d+)$/);
  if (decMatch) {
    const parts = cleaned.split('.');
    if (parts.length === 1) {
      return frac(parseInt(cleaned, 10), 1);
    }
    const decimals = parts[1].length;
    const scale = Math.pow(10, Math.min(decimals, 4));
    const n = Math.round(parseFloat(cleaned) * scale);
    return frac(n, scale);
  }

  return null;
}

export interface LinearEquationState {
  leftX: Fraction;
  leftConst: Fraction;
  rightX: Fraction;
  rightConst: Fraction;
}

export interface EquationStep {
  state: LinearEquationState;
  actionLabel: string;
  operationSummary: string;
  explanation: string;
  highlightZeroPair?: 'left' | 'right' | 'both' | 'none';
  solved?: boolean;
}

export function formatLinearSide(xCoeff: Fraction, constant: Fraction): string {
  const sx = frac(xCoeff.num, xCoeff.den);
  const sc = frac(constant.num, constant.den);

  if (sx.num === 0 && sc.num === 0) return '0';

  const parts: string[] = [];

  if (sx.num !== 0) {
    if (sx.num === 1 && sx.den === 1) {
      parts.push('x');
    } else if (sx.num === -1 && sx.den === 1) {
      parts.push('-x');
    } else if (sx.den === 1) {
      parts.push(`${sx.num}x`);
    } else {
      parts.push(`(${sx.num}/${sx.den})x`);
    }
  }

  if (sc.num !== 0) {
    const absConst = formatFractionText(absFrac(sc));
    if (parts.length === 0) {
      parts.push(sc.num < 0 ? `-${absConst}` : absConst);
    } else {
      parts.push(sc.num < 0 ? `- ${absConst}` : `+ ${absConst}`);
    }
  }

  return parts.join(' ');
}

/**
 * Generates step-by-step pedagogical solution steps for ax + b = cx + d
 */
export function generateEquationSteps(initial: LinearEquationState): EquationStep[] {
  const steps: EquationStep[] = [
    {
      state: {
        leftX: frac(initial.leftX.num, initial.leftX.den),
        leftConst: frac(initial.leftConst.num, initial.leftConst.den),
        rightX: frac(initial.rightX.num, initial.rightX.den),
        rightConst: frac(initial.rightConst.num, initial.rightConst.den),
      },
      actionLabel: 'Original Equation',
      operationSummary: 'Start balanced',
      explanation:
        'Both pans of the scale hold equal value. Keep the scale balanced by applying the exact same inverse operation to both sides.',
      highlightZeroPair: 'none',
    },
  ];

  let curr = { ...steps[0].state };

  // Step A: If there is an x term on the right side, move it to the left
  if (curr.rightX.num !== 0) {
    const deltaX = negFrac(curr.rightX);
    const absText = formatFractionText(absFrac(curr.rightX));
    const verb = curr.rightX.num > 0 ? 'Subtract' : 'Add';
    const opSign = curr.rightX.num > 0 ? '-' : '+';
    const xLabel = absText === '1' ? 'x' : `${absText}x`;

    curr = {
      leftX: addFrac(curr.leftX, deltaX),
      leftConst: curr.leftConst,
      rightX: frac(0, 1),
      rightConst: curr.rightConst,
    };

    steps.push({
      state: { ...curr },
      actionLabel: `${verb} ${xLabel} on both sides`,
      operationSummary: `${opSign} ${xLabel} to both sides`,
      explanation: `Collect variable terms on the left pan by creating zero pairs with the ${formatLinearSide(
        negFrac(deltaX),
        frac(0, 1)
      )} term on the right side.`,
      highlightZeroPair: 'right',
    });
  }

  // Step B: If there is a constant on the left side, eliminate it using zero pairs
  if (curr.leftConst.num !== 0) {
    const deltaC = negFrac(curr.leftConst);
    const absText = formatFractionText(absFrac(curr.leftConst));
    const verb = curr.leftConst.num > 0 ? 'Subtract' : 'Add';
    const opSign = curr.leftConst.num > 0 ? '-' : '+';

    curr = {
      leftX: curr.leftX,
      leftConst: frac(0, 1),
      rightX: curr.rightX,
      rightConst: addFrac(curr.rightConst, deltaC),
    };

    steps.push({
      state: { ...curr },
      actionLabel: `${verb} ${absText} on both sides`,
      operationSummary: `${opSign} ${absText} to both sides`,
      explanation: `Undo the constant term on the left pan using the inverse operation (${verb.toLowerCase()} ${absText}). Opposite tiles form zero pairs and cancel out.`,
      highlightZeroPair: 'left',
    });
  }

  // Step C: Isolate x if coefficient !== 1
  if (curr.leftX.num !== 0 && !(curr.leftX.num === 1 && curr.leftX.den === 1)) {
    const coeff = curr.leftX;
    const solution = divFrac(curr.rightConst, coeff);

    // If fractional coefficient with numerator 1 or -1, describe multiplying by denominator (or reciprocal)
    let actionLabel: string;
    let operationSummary: string;
    let explanation: string;

    if (coeff.den > 1) {
      const recip = frac(coeff.den, coeff.num);
      const recipText = formatFractionText(recip);
      actionLabel = `Multiply both sides by ${recipText}`;
      operationSummary = `× (${recipText}) on both sides`;
      explanation = `Because x is multiplied by ${formatFractionText(
        coeff
      )}, multiply both sides by its reciprocal (${recipText}) so the coefficient becomes 1.`;
    } else {
      const coeffText = formatFractionText(coeff);
      actionLabel = `Divide both sides by ${coeffText}`;
      operationSummary = `÷ (${coeffText}) on both sides`;
      explanation = `Split both pans equally by dividing by ${coeffText} to find the value of a single x tile.`;
    }

    curr = {
      leftX: frac(1, 1),
      leftConst: frac(0, 1),
      rightX: frac(0, 1),
      rightConst: solution,
    };

    steps.push({
      state: { ...curr },
      actionLabel,
      operationSummary,
      explanation,
      highlightZeroPair: 'none',
      solved: true,
    });
  } else if (curr.leftX.num === 1 && curr.leftX.den === 1) {
    steps[steps.length - 1].solved = true;
  }

  return steps;
}
