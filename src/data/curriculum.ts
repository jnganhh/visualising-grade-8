import { Fraction, frac, LinearEquationState } from '../utils/math';

export interface ProportionScenario {
  id: string;
  title: string;
  context: string;
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  defaultK: number;
  minK: number;
  maxK: number;
  stepK: number;
  defaultX: number;
  maxX: number;
  defaultNonPropB: number;
  nonPropNote: string;
  unitRateSentence: (k: number) => string;
}

export const PROPORTION_SCENARIOS: ProportionScenario[] = [
  {
    id: 'maple-syrup',
    title: 'Ontario Maple Syrup Recipe',
    context: 'Scaling a pancake batter recipe from a Lanark County sugarbush',
    xLabel: 'Batches',
    xUnit: 'batches',
    yLabel: 'Maple Syrup',
    yUnit: 'tbsp',
    defaultK: 2.5,
    minK: 0.5,
    maxK: 5,
    stepK: 0.5,
    defaultX: 4,
    maxX: 8,
    defaultNonPropB: 3,
    nonPropNote: 'Adding a flat 3 tbsp topping fee breaks proportionality because (0, 3) is not at the origin.',
    unitRateSentence: (k) => `${k} tbsp of maple syrup per 1 batch`,
  },
  {
    id: 'go-transit',
    title: 'GO Transit Express Speed',
    context: 'Constant-speed rail travel along the Lakeshore Corridor',
    xLabel: 'Travel Time',
    xUnit: 'hours',
    yLabel: 'Distance',
    yUnit: 'km',
    defaultK: 80,
    minK: 40,
    maxK: 120,
    stepK: 10,
    defaultX: 3,
    maxX: 6,
    defaultNonPropB: 25,
    nonPropNote: 'Starting 25 km east of Union Station shifts the y-intercept to (0, 25), making d/t change every hour.',
    unitRateSentence: (k) => `${k} km travelled per 1 hour`,
  },
  {
    id: 'niagara-apples',
    title: 'Niagara Orchards Market',
    context: 'Bulk pricing for fresh Honeycrisp apples by mass',
    xLabel: 'Apple Mass',
    xUnit: 'kg',
    yLabel: 'Total Cost',
    yUnit: '$ CAD',
    defaultK: 3.5,
    minK: 1.5,
    maxK: 6,
    stepK: 0.5,
    defaultX: 4,
    maxX: 8,
    defaultNonPropB: 4,
    nonPropNote: 'Charging a $4 reusable basket fee means 0 kg costs $4, so Cost ÷ Mass is no longer constant.',
    unitRateSentence: (k) => `$${k.toFixed(2)} CAD per 1 kg of apples`,
  },
  {
    id: 'scale-blueprint',
    title: 'Architectural Scale Drawing',
    context: 'Converting blueprint measurements to real-world building lengths',
    xLabel: 'Blueprint Length',
    xUnit: 'cm',
    yLabel: 'Actual Length',
    yUnit: 'm',
    defaultK: 1.5,
    minK: 0.5,
    maxK: 4,
    stepK: 0.25,
    defaultX: 6,
    maxX: 10,
    defaultNonPropB: 2,
    nonPropNote: 'Adding a fixed 2 m setback outside the blueprint scale prevents the ratio Actual/Blueprint from staying constant.',
    unitRateSentence: (k) => `${k} m of real wall per 1 cm on the blueprint`,
  },
];

export interface RationalPreset {
  id: string;
  label: string;
  note: string;
  a: Fraction;
  b: Fraction;
  op: '+' | '-' | '*' | '/';
}

export const RATIONAL_PRESETS: RationalPreset[] = [
  {
    id: 'unlike-add',
    label: 'Unlike Denominators',
    note: 'Align halves and thirds into sixths',
    a: frac(1, 2),
    b: frac(2, 3),
    op: '+',
  },
  {
    id: 'neg-pos-add',
    label: 'Negative + Positive',
    note: 'Cancel zero pairs across zero on the number line',
    a: frac(-3, 4),
    b: frac(5, 4),
    op: '+',
  },
  {
    id: 'sub-negative',
    label: 'Subtracting a Negative',
    note: 'Subtracting -2/3 moves right just like adding +2/3',
    a: frac(1, 2),
    b: frac(-2, 3),
    op: '-',
  },
  {
    id: 'part-of-part',
    label: 'Fraction × Fraction',
    note: 'Area grid shows 2/3 of 3/4',
    a: frac(2, 3),
    b: frac(3, 4),
    op: '*',
  },
  {
    id: 'signed-mul',
    label: 'Negative × Positive',
    note: 'Opposite signs produce a negative product',
    a: frac(-3, 4),
    b: frac(2, 3),
    op: '*',
  },
  {
    id: 'div-measure',
    label: 'Fraction ÷ Fraction',
    note: 'How many 1/4 strips fit inside 3/2?',
    a: frac(3, 2),
    b: frac(1, 4),
    op: '/',
  },
  {
    id: 'neg-div',
    label: 'Negative ÷ Negative',
    note: 'Same signs produce a positive quotient',
    a: frac(-3, 4),
    b: frac(-3, 8),
    op: '/',
  },
];

export interface EquationPreset {
  id: string;
  label: string;
  category: 'Integers' | 'Negatives' | 'Rationals' | 'Both Sides';
  displayEquation: string;
  state: LinearEquationState;
  hint: string;
}

export const EQUATION_PRESETS: EquationPreset[] = [
  {
    id: 'int-basic',
    label: '2x + 3 = 9',
    category: 'Integers',
    displayEquation: '2x + 3 = 9',
    state: {
      leftX: frac(2, 1),
      leftConst: frac(3, 1),
      rightX: frac(0, 1),
      rightConst: frac(9, 1),
    },
    hint: 'Remove 3 unit tiles from both pans first, then split the remaining tiles into 2 equal groups.',
  },
  {
    id: 'int-sub',
    label: '3x - 4 = 8',
    category: 'Integers',
    displayEquation: '3x - 4 = 8',
    state: {
      leftX: frac(3, 1),
      leftConst: frac(-4, 1),
      rightX: frac(0, 1),
      rightConst: frac(8, 1),
    },
    hint: 'Add +4 to both pans to cancel the -4 tiles with zero pairs, then divide by 3.',
  },
  {
    id: 'neg-coeff',
    label: '-2x + 5 = -3',
    category: 'Negatives',
    displayEquation: '-2x + 5 = -3',
    state: {
      leftX: frac(-2, 1),
      leftConst: frac(5, 1),
      rightX: frac(0, 1),
      rightConst: frac(-3, 1),
    },
    hint: 'Subtract 5 from both sides to get -2x = -8, then divide both sides by -2.',
  },
  {
    id: 'frac-half',
    label: '(1/2)x + 2 = 5',
    category: 'Rationals',
    displayEquation: '½x + 2 = 5',
    state: {
      leftX: frac(1, 2),
      leftConst: frac(2, 1),
      rightX: frac(0, 1),
      rightConst: frac(5, 1),
    },
    hint: 'Subtract 2 from both sides to find what half an x weighs, then double both sides (× 2).',
  },
  {
    id: 'frac-twothirds',
    label: '(2/3)x - 1 = 3',
    category: 'Rationals',
    displayEquation: '⅔x - 1 = 3',
    state: {
      leftX: frac(2, 3),
      leftConst: frac(-1, 1),
      rightX: frac(0, 1),
      rightConst: frac(3, 1),
    },
    hint: 'Add 1 to both sides to get (2/3)x = 4, then multiply by the reciprocal (3/2).',
  },
  {
    id: 'frac-const',
    label: '2x + 1/2 = 7/2',
    category: 'Rationals',
    displayEquation: '2x + ½ = 7/2',
    state: {
      leftX: frac(2, 1),
      leftConst: frac(1, 2),
      rightX: frac(0, 1),
      rightConst: frac(7, 2),
    },
    hint: 'Subtract 1/2 from both sides to reach 2x = 3, then divide by 2 to get x = 3/2 (or 1.5).',
  },
  {
    id: 'both-sides-1',
    label: '3x + 2 = x + 8',
    category: 'Both Sides',
    displayEquation: '3x + 2 = x + 8',
    state: {
      leftX: frac(3, 1),
      leftConst: frac(2, 1),
      rightX: frac(1, 1),
      rightConst: frac(8, 1),
    },
    hint: 'Subtract x from both pans first so x tiles appear on only one side.',
  },
  {
    id: 'both-sides-neg',
    label: '2x - 3 = -x + 6',
    category: 'Both Sides',
    displayEquation: '2x - 3 = -x + 6',
    state: {
      leftX: frac(2, 1),
      leftConst: frac(-3, 1),
      rightX: frac(-1, 1),
      rightConst: frac(6, 1),
    },
    hint: 'Add +x to both sides to eliminate the -x tile on the right, then add 3 and divide by 3.',
  },
];

export interface QuizQuestion {
  id: string;
  strand: 'proportions' | 'rationals' | 'equations';
  curriculumCode: string;
  prompt: string;
  contextDetail: string;
  expectedAnswer: Fraction;
  answerUnit?: string;
  choices?: string[]; // optional quick choices or free rational input
  hint: string;
  steps: string[];
}

export const PRACTICE_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-prop-1',
    strand: 'proportions',
    curriculumCode: 'B2.8 · Proportional Relationships',
    prompt: 'A GO Train travels at a constant speed of 210 km in 2.5 hours. How many kilometres does it travel in 1 hour (the unit rate k)?',
    contextDetail: 'Use k = y ÷ x for a proportional relationship passing through (0, 0).',
    expectedAnswer: frac(84, 1),
    answerUnit: 'km/h',
    hint: 'Divide distance (210 km) by time (2.5 hours).',
    steps: [
      'Identify the proportional formula: k = Distance ÷ Time.',
      'Calculate 210 ÷ 2.5 = 210 ÷ (5/2) = 210 × (2/5).',
      'Simplify: 42 × 2 = 84 km/h.',
    ],
  },
  {
    id: 'q-prop-2',
    strand: 'proportions',
    curriculumCode: 'C1.2 · Constant of Proportionality',
    prompt: 'A pancake recipe uses 3 tablespoons of Ontario maple syrup for every 2 cups of flour. How many tablespoons of syrup are needed for 5 cups of flour?',
    contextDetail: 'Enter a fraction (like 15/2) or decimal (like 7.5).',
    expectedAnswer: frac(15, 2),
    answerUnit: 'tbsp',
    hint: 'First find the unit rate per 1 cup of flour: 3 ÷ 2 = 1.5 tbsp/cup.',
    steps: [
      'Unit rate k = 3 ÷ 2 = 3/2 (or 1.5) tbsp per cup.',
      'Multiply by 5 cups: y = (3/2) × 5 = 15/2.',
      'As a decimal or mixed number: 7.5 tbsp (or 7 1/2 tbsp).',
    ],
  },
  {
    id: 'q-prop-3',
    strand: 'proportions',
    curriculumCode: 'C1.3 · Scale Drawings',
    prompt: 'On a scale drawing of an Ottawa community rink, 4 cm represents 14 m in real life. How many real metres does 6 cm represent?',
    contextDetail: 'Maintain the constant ratio Actual ÷ Blueprint.',
    expectedAnswer: frac(21, 1),
    answerUnit: 'm',
    hint: 'Find metres per 1 cm: 14 ÷ 4 = 3.5 m/cm, then multiply by 6.',
    steps: [
      'Scale constant k = 14 ÷ 4 = 7/2 = 3.5 m per cm.',
      'Apply to 6 cm: y = 3.5 × 6 = 21 m.',
    ],
  },
  {
    id: 'q-rat-1',
    strand: 'rationals',
    curriculumCode: 'B2.4 · Adding Signed Rationals',
    prompt: 'Evaluate:  -3/4 + 5/6',
    contextDetail: 'Enter your answer as a simplified fraction (e.g., 1/12).',
    expectedAnswer: frac(1, 12),
    hint: 'Convert both fractions to the lowest common denominator of 12.',
    steps: [
      'LCM of 4 and 6 is 12.',
      'Rewrite as equivalent fractions: -9/12 + 10/12.',
      'Combine numerators on the number line: (-9 + 10)/12 = 1/12.',
    ],
  },
  {
    id: 'q-rat-2',
    strand: 'rationals',
    curriculumCode: 'B2.4 · Subtracting a Negative',
    prompt: 'Evaluate:  1/3 - (-5/6)',
    contextDetail: 'Remember that subtracting a negative moves right on the number line.',
    expectedAnswer: frac(7, 6),
    hint: 'Rewrite 1/3 - (-5/6) as 2/6 + 5/6.',
    steps: [
      'Subtracting a negative is equivalent to adding the opposite: 1/3 + 5/6.',
      'Use common denominator 6: 2/6 + 5/6.',
      'Add numerators: 7/6 (or 1 1/6).',
    ],
  },
  {
    id: 'q-rat-3',
    strand: 'rationals',
    curriculumCode: 'B2.5 & B2.6 · Multiplying & Dividing Rationals',
    prompt: 'Evaluate:  (-2/3) ÷ (4/9)',
    contextDetail: 'Multiply by the reciprocal and simplify.',
    expectedAnswer: frac(-3, 2),
    hint: 'Keep -2/3, change ÷ to ×, and flip 4/9 to 9/4.',
    steps: [
      'Multiply by the reciprocal: (-2/3) × (9/4).',
      'Multiply numerators and denominators: -18/12.',
      'Divide top and bottom by GCD (6) to get -3/2 (or -1.5).',
    ],
  },
  {
    id: 'q-eq-1',
    strand: 'equations',
    curriculumCode: 'C2.2 · Two-Step Integer Equations',
    prompt: 'Solve for x:   -3x + 7 = -8',
    contextDetail: 'Isolate the variable term first, then divide by the coefficient.',
    expectedAnswer: frac(5, 1),
    hint: 'Subtract 7 from both sides to get -3x = -15.',
    steps: [
      'Subtract 7 from both sides: -3x = -8 - 7 = -15.',
      'Divide both sides by -3: x = (-15) ÷ (-3) = 5.',
      'Check: -3(5) + 7 = -15 + 7 = -8 (LS = RS).',
    ],
  },
  {
    id: 'q-eq-2',
    strand: 'equations',
    curriculumCode: 'C2.2 · Equations with Fractions',
    prompt: 'Solve for x:   (2/3)x - 4 = 2',
    contextDetail: 'Undo subtraction first, then multiply by the reciprocal.',
    expectedAnswer: frac(9, 1),
    hint: 'Add 4 to both sides to get (2/3)x = 6, then multiply by 3/2.',
    steps: [
      'Add 4 to both sides: (2/3)x = 6.',
      'Multiply both sides by 3/2: x = 6 × (3/2) = 18/2 = 9.',
      'Check: (2/3)(9) - 4 = 6 - 4 = 2 (LS = RS).',
    ],
  },
  {
    id: 'q-eq-3',
    strand: 'equations',
    curriculumCode: 'C2.2 · Variables on Both Sides',
    prompt: 'Solve for x:   4x - 5 = 2x + 2',
    contextDetail: 'Enter a fraction (7/2) or decimal (3.5).',
    expectedAnswer: frac(7, 2),
    hint: 'Subtract 2x from both sides to get 2x - 5 = 2, then add 5.',
    steps: [
      'Subtract 2x from both sides: 2x - 5 = 2.',
      'Add 5 to both sides: 2x = 7.',
      'Divide both sides by 2: x = 7/2 (or 3.5).',
    ],
  },
];

export interface CurriculumStrandInfo {
  id: 'proportions' | 'rationals' | 'equations';
  title: string;
  codes: string;
  summary: string;
  expectations: { code: string; text: string }[];
  keyTakeaways: string[];
}

export const ONTARIO_CURRICULUM_STRANDS: CurriculumStrandInfo[] = [
  {
    id: 'proportions',
    title: 'Proportional Relationships',
    codes: 'Strand B2.8 · C1.2 · C1.3',
    summary:
      'Represent proportional relationships visually with scaling bars, ratio tables, and straight-line graphs passing through the origin (0, 0).',
    expectations: [
      {
        code: 'B2.8',
        text: 'Compare proportional situations and determine unknown values in proportional situations, applying proportional reasoning to real-world contexts.',
      },
      {
        code: 'C1.2 & C1.3',
        text: 'Create and translate linear growing patterns into tables of values, graphs, and algebraic equations of the form y = kx.',
      },
    ],
    keyTakeaways: [
      'Every proportional graph is a straight line passing through (0, 0).',
      'The constant of proportionality k = y ÷ x equals the unit rate and the slope (Rise / Run).',
      'Adding a fixed starting value (+b) makes a relationship linear but non-proportional.',
    ],
  },
  {
    id: 'rationals',
    title: 'Rational Number Operations',
    codes: 'Strand B2.1 · B2.4 · B2.5 · B2.6',
    summary:
      'Add, subtract, multiply, and divide positive and negative fractions and decimals using fraction strips, area grids, and signed number lines.',
    expectations: [
      {
        code: 'B2.4',
        text: 'Add and subtract integers and rational numbers using visual models such as fraction strips and signed number lines.',
      },
      {
        code: 'B2.5 & B2.6',
        text: 'Multiply and divide fractions and signed rational numbers, explaining sign rules and reciprocal reasoning.',
      },
    ],
    keyTakeaways: [
      'For addition and subtraction, subdivide strips into a common denominator (LCM) before combining.',
      'Subtracting a negative rational number moves right on the number line: a - (-b) = a + b.',
      'Dividing by a fraction asks "how many fit?" and equals multiplying by its reciprocal.',
    ],
  },
  {
    id: 'equations',
    title: 'Solving Linear Equations',
    codes: 'Strand C2.2 · C2.3',
    summary:
      'Solve multi-step equations involving integers, negative coefficients, and rational numbers by maintaining balance and applying inverse operations.',
    expectations: [
      {
        code: 'C2.2',
        text: 'Solve equations that involve multiple terms, integers, and rational numbers in various contexts, and verify solutions.',
      },
      {
        code: 'C2.3',
        text: 'Use concrete visual models (balance scales and algebra tiles) to connect physical zero pairs with symbolic algebraic steps.',
      },
    ],
    keyTakeaways: [
      'Whatever operation you perform on one pan of the scale must be performed identically on the other.',
      'Undo addition/subtraction first using zero pairs, then undo multiplication/division.',
      'Always verify your final value by substituting back into the original equation (LS = RS).',
    ],
  },
];

export interface ProblemStringLink {
  id: string;
  equationDisplay: string;
  state: LinearEquationState;
  answer: Fraction;
  connectionPrompt: string;
  connectionHint: string;
  patternTakeaway: string;
}

export interface AlgebraProblemString {
  id: string;
  title: string;
  focus: string;
  description: string;
  links: ProblemStringLink[];
  bigIdea: string;
}

export const ALGEBRA_PROBLEM_STRINGS: AlgebraProblemString[] = [
  {
    id: 'string-doubling-shifting',
    title: 'String 1 · Scaling Coefficients & Shifting Constants',
    focus: 'Notice how doubling, shifting, or negating one term transforms x without restarting from scratch.',
    description: 'Each equation tweaks just one piece of the previous equation. Use the previous solution to predict the next!',
    bigIdea:
      'Doubling the coefficient of x cuts the solution in half, shifting a constant shifts the balance inversely, and negating the coefficient reflects the solution across zero.',
    links: [
      {
        id: 's1-1',
        equationDisplay: 'x + 4 = 10',
        state: { leftX: frac(1, 1), leftConst: frac(4, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(6, 1),
        connectionPrompt: 'Anchor equation: What number plus 4 equals 10?',
        connectionHint: 'Subtract 4 from both sides: 10 − 4.',
        patternTakeaway: 'Anchor established: a single x must balance 6 unit tiles.',
      },
      {
        id: 's1-2',
        equationDisplay: '2x + 4 = 10',
        state: { leftX: frac(2, 1), leftConst: frac(4, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(3, 1),
        connectionPrompt: 'Compare to Link 1 (x + 4 = 10): We doubled x to 2x while keeping +4 and 10 identical.',
        connectionHint: 'If one unknown equalled 6, then two equal unknowns sharing 6 must each be half as big.',
        patternTakeaway: 'Doubling the coefficient (1 → 2) halved the solution (6 → 3).',
      },
      {
        id: 's1-3',
        equationDisplay: '2x + 6 = 10',
        state: { leftX: frac(2, 1), leftConst: frac(6, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(2, 1),
        connectionPrompt: 'Compare to Link 2 (2x + 4 = 10): The left constant increased by +2.',
        connectionHint: 'Because the left constant grew by 2, 2x must shrink by 2 (from 6 down to 4).',
        patternTakeaway: 'Adding +2 to the left constant reduced 2x by 2, so x dropped by 1 (3 → 2).',
      },
      {
        id: 's1-4',
        equationDisplay: '2x − 4 = 10',
        state: { leftX: frac(2, 1), leftConst: frac(-4, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(7, 1),
        connectionPrompt: 'Compare to Link 2 (2x + 4 = 10): The +4 changed to −4 (a shift of 8 units!).',
        connectionHint: 'Add 4 to both sides: 2x = 14, or notice shifting left by −8 raises 2x by +8 (so x rises by +4 from 3 to 7).',
        patternTakeaway: 'Changing +4 to −4 lowered the constant by 8, so 2x had to increase by 8 (+4 per x).',
      },
      {
        id: 's1-5',
        equationDisplay: '−2x − 4 = 10',
        state: { leftX: frac(-2, 1), leftConst: frac(-4, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(-7, 1),
        connectionPrompt: 'Compare to Link 4 (2x − 4 = 10): Only the sign of 2x flipped to −2x.',
        connectionHint: 'We still need −2x = 14. What number times −2 equals +14?',
        patternTakeaway: 'Negating the coefficient flipped the sign of the solution (7 → −7) while preserving its magnitude.',
      },
    ],
  },
  {
    id: 'string-rational-scaling',
    title: 'String 2 · Fractional Coefficients & Inverse Scaling',
    focus: 'Build intuition for equations with 1/2 and 1/4 coefficients using proportional reasoning.',
    description: 'Watch how fractional coefficients magnify changes on the right side of an equation.',
    bigIdea:
      'When x is multiplied by a fraction like 1/2 or 1/4, every 1-unit change on the other side scales x by the reciprocal (×2 or ×4).',
    links: [
      {
        id: 's2-1',
        equationDisplay: '(1/2)x = 4',
        state: { leftX: frac(1, 2), leftConst: frac(0, 1), rightX: frac(0, 1), rightConst: frac(4, 1) },
        answer: frac(8, 1),
        connectionPrompt: 'Anchor equation: Half of x equals 4. What is one whole x?',
        connectionHint: 'Double both sides: 4 × 2.',
        patternTakeaway: 'Half of x is 4, so a full x is 8.',
      },
      {
        id: 's2-2',
        equationDisplay: '(1/2)x + 3 = 7',
        state: { leftX: frac(1, 2), leftConst: frac(3, 1), rightX: frac(0, 1), rightConst: frac(7, 1) },
        answer: frac(8, 1),
        connectionPrompt: 'Compare to Link 1 ((1/2)x = 4): Look at what happened to BOTH sides.',
        connectionHint: 'Both sides increased by +3 (4 + 3 = 7). Does adding 3 to both pans change x?',
        patternTakeaway: 'Adding the exact same constant (+3) to both sides leaves the solution completely unchanged (x = 8).',
      },
      {
        id: 's2-3',
        equationDisplay: '(1/2)x + 3 = 10',
        state: { leftX: frac(1, 2), leftConst: frac(3, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(14, 1),
        connectionPrompt: 'Compare to Link 2 ((1/2)x + 3 = 7): The right side grew by +3.',
        connectionHint: 'If (1/2)x grows by 3 (from 4 to 7), then a whole x grows by 2 × 3 = 6.',
        patternTakeaway: 'Increasing the right side by 3 increased x by 6 (8 → 14) because the reciprocal of 1/2 is 2.',
      },
      {
        id: 's2-4',
        equationDisplay: '(1/4)x + 3 = 10',
        state: { leftX: frac(1, 4), leftConst: frac(3, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(28, 1),
        connectionPrompt: 'Compare to Link 3 ((1/2)x + 3 = 10): The coefficient halved from 1/2 to 1/4.',
        connectionHint: 'Now a quarter of x must equal 7 instead of half of x equalling 7.',
        patternTakeaway: 'Halving the coefficient (1/2 → 1/4) doubled the solution (14 → 28).',
      },
      {
        id: 's2-5',
        equationDisplay: '−(1/4)x + 3 = 10',
        state: { leftX: frac(-1, 4), leftConst: frac(3, 1), rightX: frac(0, 1), rightConst: frac(10, 1) },
        answer: frac(-28, 1),
        connectionPrompt: 'Compare to Link 4: Only the sign of the fractional coefficient flipped.',
        connectionHint: 'We need −(1/4)x = 7, so multiply both sides by −4.',
        patternTakeaway: 'Flipping the coefficient sign reflects x from +28 to −28.',
      },
    ],
  },
  {
    id: 'string-both-sides',
    title: 'String 3 · Variables on Both Sides',
    focus: 'Use balance-scale equivalence to predict how changing terms on either pan alters x.',
    description: 'Connect equations with x on both sides by tracking net x-tiles and constant shifts.',
    bigIdea:
      'Balancing an equation with variables on both sides comes down to the net difference in x-tiles balancing the net difference in constants.',
    links: [
      {
        id: 's3-1',
        equationDisplay: '3x = x + 6',
        state: { leftX: frac(3, 1), leftConst: frac(0, 1), rightX: frac(1, 1), rightConst: frac(6, 1) },
        answer: frac(3, 1),
        connectionPrompt: 'Anchor equation: Remove one x tile from each pan. What remains?',
        connectionHint: '3x − x = 2x, so 2x balances 6.',
        patternTakeaway: 'Removing x from both sides leaves 2x = 6, so x = 3.',
      },
      {
        id: 's3-2',
        equationDisplay: '3x + 2 = x + 8',
        state: { leftX: frac(3, 1), leftConst: frac(2, 1), rightX: frac(1, 1), rightConst: frac(8, 1) },
        answer: frac(3, 1),
        connectionPrompt: 'Compare to Link 1 (3x = x + 6): Notice +2 on the left and 6 → 8 on the right.',
        connectionHint: 'Both pans gained +2 tiles, so the balance point x is identical!',
        patternTakeaway: 'Equivalent transformation: adding +2 to both sides preserves x = 3.',
      },
      {
        id: 's3-3',
        equationDisplay: '3x + 2 = x + 12',
        state: { leftX: frac(3, 1), leftConst: frac(2, 1), rightX: frac(1, 1), rightConst: frac(12, 1) },
        answer: frac(5, 1),
        connectionPrompt: 'Compare to Link 2 (3x + 2 = x + 8): The right constant grew by +4.',
        connectionHint: 'Those extra 4 units are shared by the net 2x tiles (4 ÷ 2 = +2 added to x).',
        patternTakeaway: 'Adding +4 on the right split across 2 net x-tiles raised x by +2 (3 → 5).',
      },
      {
        id: 's3-4',
        equationDisplay: '3x − 2 = x + 12',
        state: { leftX: frac(3, 1), leftConst: frac(-2, 1), rightX: frac(1, 1), rightConst: frac(12, 1) },
        answer: frac(7, 1),
        connectionPrompt: 'Compare to Link 3 (3x + 2 = x + 12): The left constant dropped from +2 to −2 (a change of 4).',
        connectionHint: 'Net 2x must cover 4 more units (2x = 14), raising x by another +2.',
        patternTakeaway: 'Lowering the left constant by 4 had the exact same effect as raising the right constant by 4 (5 → 7).',
      },
      {
        id: 's3-5',
        equationDisplay: '3x − 2 = −x + 12',
        state: { leftX: frac(3, 1), leftConst: frac(-2, 1), rightX: frac(-1, 1), rightConst: frac(12, 1) },
        answer: frac(7, 2),
        connectionPrompt: 'Compare to Link 4 (3x − 2 = x + 12): The right side changed from +x to −x.',
        connectionHint: 'Adding +x to both sides now gives 4x = 14 instead of 2x = 14 — twice as many x-tiles sharing 14!',
        patternTakeaway: 'Doubling the net x-tiles (2x → 4x) halved the solution from 7 to 7/2 (3.5).',
      },
    ],
  },
];

export interface LinearGraphChallenge {
  id: string;
  title: string;
  prompt: string;
  targetRise: number;
  targetRun: number;
  targetB: number;
  hint: string;
}

export const LINEAR_GRAPH_CHALLENGES: LinearGraphChallenge[] = [
  {
    id: 'lg-1',
    title: 'Positive Slope & Initial Value',
    prompt: 'Graph a line with an initial value of 2, a rise of 3, and a run of 2.',
    targetRise: 3,
    targetRun: 2,
    targetB: 2,
    hint: 'Place the initial value point at (0, 2), then move right 2 (Run) and up 3 (Rise) to (2, 5).',
  },
  {
    id: 'lg-2',
    title: 'Negative Rate of Change',
    prompt: 'A canoe rental starts at 6 km from camp and paddles back at a rate of −2 km every 1 hour (Initial value 6, Rise −2, Run 1).',
    targetRise: -2,
    targetRun: 1,
    targetB: 6,
    hint: 'Set Initial Value b = 6, then step right 1 (Run) and down 2 (Rise = −2).',
  },
  {
    id: 'lg-3',
    title: 'Negative Initial Value',
    prompt: 'Graph the equation y = (1/2)x − 3 using its initial value and rise/run triangle.',
    targetRise: 1,
    targetRun: 2,
    targetB: -3,
    hint: 'Start at (0, −3) on the y-axis, then step right 2 (Run) and up 1 (Rise).',
  },
  {
    id: 'lg-4',
    title: 'Direct Proportional Line',
    prompt: 'Graph a proportional relationship with slope m = 4/3 (passes through the origin!).',
    targetRise: 4,
    targetRun: 3,
    targetB: 0,
    hint: 'Every proportional line has an initial value of b = 0. From (0, 0), go right 3 and up 4.',
  },
  {
    id: 'lg-5',
    title: 'Zero Rate of Change',
    prompt: 'Graph a constant flat-fee plan where y is always 4 regardless of x (y = 0x + 4).',
    targetRise: 0,
    targetRun: 3,
    targetB: 4,
    hint: 'Set Initial Value b = 4 and Rise = 0 so the line stays perfectly horizontal.',
  },
];

