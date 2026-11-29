import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { PRACTICE_QUIZ_QUESTIONS, QuizQuestion } from '../data/curriculum';
import { eqFrac, formatDecimal, formatFractionText, parseRationalInput, toNumber } from '../utils/math';

interface PracticeQuizProps {
  solvedIds: string[];
  onMarkSolved: (questionId: string) => void;
}

type StrandFilter = 'all' | 'proportions' | 'rationals' | 'equations';

export const PracticeQuiz: React.FC<PracticeQuizProps> = ({ solvedIds, onMarkSolved }) => {
  const [filter, setFilter] = useState<StrandFilter>('all');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, 'idle' | 'correct' | 'incorrect'>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [solutionsOpen, setSolutionsOpen] = useState<Record<string, boolean>>({});

  const visibleQuestions: QuizQuestion[] = useMemo(() => {
    if (filter === 'all') return PRACTICE_QUIZ_QUESTIONS;
    return PRACTICE_QUIZ_QUESTIONS.filter((q) => q.strand === filter);
  }, [filter]);

  const handleSubmit = (q: QuizQuestion, e: React.FormEvent) => {
    e.preventDefault();
    const raw = inputs[q.id] ?? '';
    const parsed = parseRationalInput(raw);
    if (!parsed) {
      setStatuses((prev) => ({ ...prev, [q.id]: 'incorrect' }));
      return;
    }

    if (eqFrac(parsed, q.expectedAnswer)) {
      setStatuses((prev) => ({ ...prev, [q.id]: 'correct' }));
      setSolutionsOpen((prev) => ({ ...prev, [q.id]: true }));
      onMarkSolved(q.id);
    } else {
      setStatuses((prev) => ({ ...prev, [q.id]: 'incorrect' }));
    }
  };

  const resetInputs = () => {
    setInputs({});
    setStatuses({});
    setHintsOpen({});
    setSolutionsOpen({});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Ontario Grade 8 <span aria-hidden="true">·</span> Mastery Assessment <span aria-hidden="true">·</span>{' '}
            {solvedIds.length} of {PRACTICE_QUIZ_QUESTIONS.length} Solved
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Grade 8 Practice Check
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Enter exact fractions (like <span className="font-mono">-3/2</span>), mixed numbers (
            <span className="font-mono">7 1/2</span>), or decimals (<span className="font-mono">7.5</span>). Every
            question includes a worked step-by-step solution.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Topics' },
                { id: 'proportions', label: 'Proportions' },
                { id: 'rationals', label: 'Rationals' },
                { id: 'equations', label: 'Equations' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetInputs}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 bg-white rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Form
          </button>
        </div>
      </div>

      {/* Question Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleQuestions.map((q, index) => {
          const status = statuses[q.id] ?? 'idle';
          const alreadySolved = solvedIds.includes(q.id);
          const showHint = !!hintsOpen[q.id];
          const showSol = !!solutionsOpen[q.id];

          return (
            <article
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Question {index + 1} <span aria-hidden="true">·</span> {q.curriculumCode}
                  </span>
                  {alreadySolved && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  )}
                </div>

                <h2 className="text-base font-semibold text-slate-900 leading-snug">{q.prompt}</h2>
                <p className="text-xs text-slate-500">{q.contextDetail}</p>

                <form onSubmit={(e) => handleSubmit(q, e)} className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1 min-w-0">
                    <input
                      type="text"
                      value={inputs[q.id] ?? ''}
                      onChange={(e) => {
                        setInputs((prev) => ({ ...prev, [q.id]: e.target.value }));
                        if (status !== 'idle') setStatuses((prev) => ({ ...prev, [q.id]: 'idle' }));
                      }}
                      placeholder="Type fraction or decimal"
                      aria-label={`Answer for question ${index + 1}`}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-sky-600"
                    />
                    {q.answerUnit && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 pointer-events-none">
                        {q.answerUnit}
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Check
                  </button>
                </form>

                {status === 'correct' && (
                  <div
                    role="status"
                    className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Correct!</strong> Exact value: <span className="font-mono font-semibold">{formatFractionText(q.expectedAnswer)}</span>
                      {q.expectedAnswer.den !== 1 && ` (${formatDecimal(toNumber(q.expectedAnswer), 3)})`}
                      {q.answerUnit ? ` ${q.answerUnit}` : ''}.
                    </span>
                  </div>
                )}

                {status === 'incorrect' && (
                  <div
                    role="status"
                    className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs"
                  >
                    <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Try again.</strong> Check your signs and inverse operations, or inspect the hint below.
                    </span>
                  </div>
                )}

                {showHint && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                    <strong className="text-slate-900">Hint:</strong> {q.hint}
                  </p>
                )}

                {showSol && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold text-slate-900">Step-by-Step Solution</div>
                    <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700">
                      {q.steps.map((st, sIdx) => (
                        <li key={sIdx} className="leading-relaxed">
                          {st}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setHintsOpen((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Hide Hint' : 'Hint'}
                </button>
                <button
                  type="button"
                  onClick={() => setSolutionsOpen((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                  className="font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
                >
                  {showSol ? 'Hide Steps' : 'Show Solution Steps'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
