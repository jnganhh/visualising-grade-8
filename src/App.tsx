import { useEffect, useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { CurriculumGuide, LabTab, MasteryStats } from './components/CurriculumGuide';
import { EquationsLab } from './components/EquationsLab';
import { LinearGraphLab } from './components/LinearGraphLab';
import { PracticeQuiz } from './components/PracticeQuiz';
import { ProportionsLab } from './components/ProportionsLab';
import { RationalsLab } from './components/RationalsLab';
import { SignedNumbersLab } from './components/SignedNumbersLab';

const STORAGE_KEY = 'maplemath8_mastery_v1';

const DEFAULT_STATS: MasteryStats = {
  quizAnsweredIds: [],
  proportionsChecks: 0,
  graphingChallenges: 0,
  signedChecks: 0,
  equationsSolved: 0,
};

function loadStats(): MasteryStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<MasteryStats>;
    return {
      quizAnsweredIds: Array.isArray(parsed.quizAnsweredIds) ? parsed.quizAnsweredIds : [],
      proportionsChecks: typeof parsed.proportionsChecks === 'number' ? parsed.proportionsChecks : 0,
      graphingChallenges: typeof parsed.graphingChallenges === 'number' ? parsed.graphingChallenges : 0,
      signedChecks: typeof parsed.signedChecks === 'number' ? parsed.signedChecks : 0,
      equationsSolved: typeof parsed.equationsSolved === 'number' ? parsed.equationsSolved : 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

const NAV_ITEMS: { id: Exclude<LabTab, 'practice' | 'curriculum'>; label: string }[] = [
  { id: 'proportions', label: 'Proportions' },
  { id: 'graphing', label: 'Graphing' },
  { id: 'signed', label: 'Signed Numbers' },
  { id: 'rationals', label: 'Rationals' },
  { id: 'equations', label: 'Equations' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<LabTab>('proportions');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [stats, setStats] = useState<MasteryStats>(() => loadStats());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [stats]);

  const handleSelectTab = (tab: LabTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkQuizSolved = (questionId: string) => {
    setStats((prev) =>
      prev.quizAnsweredIds.includes(questionId)
        ? prev
        : { ...prev, quizAnsweredIds: [...prev.quizAnsweredIds, questionId] }
    );
  };

  const handleResetProgress = () => {
    setStats(DEFAULT_STATS);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('proportions')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MapleMath 8
          </button>

          {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
          <nav aria-label="Primary mathematics labs" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    isActive
                      ? 'text-sky-800 border-sky-700 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Back to Hub + Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="https://jnganhh.github.io/marcus-hub/"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back to Hub</span>
            </a>
            <button
              type="button"
              onClick={() => handleSelectTab('practice')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'practice'
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              Practice Quiz
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-md text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                    isActive ? 'bg-sky-50 text-sky-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Interactive Workspace */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {activeTab === 'proportions' && (
          <ProportionsLab
            onCompleteCheck={() =>
              setStats((prev) => ({ ...prev, proportionsChecks: prev.proportionsChecks + 1 }))
            }
          />
        )}

        {activeTab === 'graphing' && (
          <LinearGraphLab
            onCompleteChallenge={() =>
              setStats((prev) => ({ ...prev, graphingChallenges: prev.graphingChallenges + 1 }))
            }
          />
        )}

        {activeTab === 'signed' && (
          <SignedNumbersLab
            onCompleteCheck={() =>
              setStats((prev) => ({ ...prev, signedChecks: prev.signedChecks + 1 }))
            }
          />
        )}

        {activeTab === 'rationals' && <RationalsLab />}

        {activeTab === 'equations' && (
          <EquationsLab
            onSolveEquation={() =>
              setStats((prev) => ({ ...prev, equationsSolved: prev.equationsSolved + 1 }))
            }
          />
        )}

        {activeTab === 'curriculum' && <CurriculumGuide stats={stats} onNavigate={handleSelectTab} />}

        {activeTab === 'practice' && (
          <PracticeQuiz solvedIds={stats.quizAnsweredIds} onMarkSolved={handleMarkQuizSolved} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            MapleMath 8 <span aria-hidden="true">·</span> Aligned to the Ontario Grade 8 Mathematics Curriculum
            (Strands B2, C1 &amp; C2)
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('curriculum')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Curriculum Expectations
            </button>
            <button
              type="button"
              onClick={handleResetProgress}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Reset Local Progress
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
