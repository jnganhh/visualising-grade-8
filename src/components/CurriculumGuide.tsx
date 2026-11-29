import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ONTARIO_CURRICULUM_STRANDS } from '../data/curriculum';

export type LabTab = 'proportions' | 'graphing' | 'signed' | 'rationals' | 'equations' | 'curriculum' | 'practice';

export interface MasteryStats {
  quizAnsweredIds: string[];
  proportionsChecks: number;
  graphingChallenges: number;
  signedChecks: number;
  equationsSolved: number;
}

interface CurriculumGuideProps {
  stats: MasteryStats;
  onNavigate: (tab: LabTab) => void;
}

export const CurriculumGuide: React.FC<CurriculumGuideProps> = ({ stats, onNavigate }) => {
  const solvedQuizCount = stats.quizAnsweredIds.length;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Ontario Curriculum (2020) <span aria-hidden="true">·</span> Grade 8 Mathematics{' '}
            <span aria-hidden="true">·</span> Number &amp; Algebra Strands
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Grade 8 Interactive Study Roadmap
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            Every lab in MapleMath 8 maps directly to Ontario Grade 8 expectations in Number Operations (Strand B) and
            Algebraic Reasoning (Strand C), including Rise/Run linear graphing and Algebra Problem Strings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <div className="text-xs text-slate-500">Quiz Mastery</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">{solvedQuizCount} / 9</div>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-500">Ratio &amp; Graph Checks</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {stats.proportionsChecks + stats.graphingChallenges}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-500">Equations &amp; Strings</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">{stats.equationsSolved}</div>
          </div>
        </div>
      </div>

      {/* Three Core Strands */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {ONTARIO_CURRICULUM_STRANDS.map((strand, index) => (
          <article
            key={strand.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">{strand.codes}</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  0{index + 1}. {strand.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{strand.summary}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-800">Curriculum Expectations</h3>
                {strand.expectations.map((exp) => (
                  <p key={exp.code} className="text-xs text-slate-600 leading-relaxed">
                    <strong className="font-mono text-slate-900">{exp.code}</strong> — {exp.text}
                  </p>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h3 className="text-xs font-semibold text-slate-800">Key Visual Takeaways</h3>
                <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                  {strand.keyTakeaways.map((item) => (
                    <li key={item} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(strand.id)}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-800 rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Open {strand.title.split(' ')[0]} Lab</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
