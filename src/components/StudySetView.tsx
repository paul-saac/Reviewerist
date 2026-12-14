import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Choice, Flashcard, StudySet, StudySetProgress } from '../types';
import { isCardPlayable, isMultipleChoiceCard } from '../utils/roundEngine';
import { generateId } from '../utils/storage';
import { UnifiedCardEditor } from './UnifiedCardEditor';

interface StudySetViewProps {
  studySet: StudySet;
  progress: StudySetProgress;
  onBack: () => void;
  onStartLearning: () => void;
  onResetProgress: () => void;
  onAddCard: (card: Flashcard) => void;
  onUpdateCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
}

type ListSort = 'oldest' | 'newest';

export function StudySetView({
  studySet,
  progress,
  onBack,
  onStartLearning,
  onResetProgress,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
}: StudySetViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [listSort, setListSort] = useState<ListSort>('oldest');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    () => studySet.cards[0]?.id ?? null,
  );
  // On mobile (< lg), switch between list view and full-width editor view
  const [mobileEditing, setMobileEditing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const playableCards = useMemo(
    () => studySet.cards.filter(isCardPlayable),
    [studySet.cards],
  );
  const playableIds = useMemo(
    () => new Set(playableCards.map((c) => c.id)),
    [playableCards],
  );
  const masteredCount = useMemo(
    () =>
      progress.masteredCardIds.filter((id) => playableIds.has(id)).length,
    [progress.masteredCardIds, playableIds],
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = studySet.cards.filter((card) => {
      if (!q) return true;
      if (card.question.toLowerCase().includes(q)) return true;
      return card.choices.some((c) => c.text.toLowerCase().includes(q));
    });

    const indexed = list.map((card, index) => ({ card, index }));
    indexed.sort((a, b) =>
      listSort === 'oldest'
        ? a.card.createdAt - b.card.createdAt || a.index - b.index
        : b.card.createdAt - a.card.createdAt || b.index - a.index,
    );
    return indexed.map((item) => item.card);
  }, [studySet.cards, searchQuery, listSort]);

  const activeCard = useMemo(() => {
    if (selectedCardId) {
      const found = studySet.cards.find((c) => c.id === selectedCardId);
      if (found) return found;
    }
    return filteredCards[0] ?? studySet.cards[0] ?? null;
  }, [selectedCardId, studySet.cards, filteredCards]);

  const activeIndexInFiltered = useMemo(() => {
    if (!activeCard) return -1;
    return filteredCards.findIndex((c) => c.id === activeCard.id);
  }, [activeCard, filteredCards]);

  const handleCreateNewCard = () => {
    const newCard: Flashcard = {
      id: generateId('card'),
      question: '',
      createdAt: Date.now(),
      choices: [{ id: generateId('ch'), text: '', isCorrect: true }],
    };
    onAddCard(newCard);
    setSelectedCardId(newCard.id);
    setMobileEditing(true);
  };

  const handleSelectCard = (cardId: string) => {
    setSelectedCardId(cardId);
    setMobileEditing(true);
  };

  const handleQuestionChange = (question: string) => {
    if (!activeCard) return;
    onUpdateCard({ ...activeCard, question });
  };

  const handleChoicesChange = (choices: Choice[]) => {
    if (!activeCard) return;
    onUpdateCard({ ...activeCard, choices });
  };

  const handleDeleteActiveCard = (cardId: string) => {
    const idx = filteredCards.findIndex((c) => c.id === cardId);
    const nextCandidate =
      filteredCards[idx + 1]?.id ?? filteredCards[idx - 1]?.id ?? null;
    onDeleteCard(cardId);
    setSelectedCardId(nextCandidate);
    if (!nextCandidate) {
      setMobileEditing(false);
    }
  };

  const goPrev = () => {
    if (activeIndexInFiltered > 0) {
      setSelectedCardId(filteredCards[activeIndexInFiltered - 1].id);
    }
  };

  const goNext = () => {
    if (
      activeIndexInFiltered >= 0 &&
      activeIndexInFiltered < filteredCards.length - 1
    ) {
      setSelectedCardId(filteredCards[activeIndexInFiltered + 1].id);
    }
  };

  const hasActiveRound =
    Boolean(progress.activeRound) &&
    (progress.activeRound?.activeQueue.length ?? 0) > 0;
  const remainingUnmastered = Math.max(0, playableCards.length - masteredCount);
  const nextRoundCount = Math.min(
    20,
    remainingUnmastered > 0 ? remainingUnmastered : playableCards.length,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#16181D] text-[#F5F6F8]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 border-b border-[#272B35] bg-[#16181D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Study Sets"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#C8CDD8] transition-colors hover:bg-[#252932] hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-base font-semibold text-[#F5F6F8] sm:text-lg">
                {studySet.title}
              </h1>
              <span className="shrink-0 rounded-md bg-[#262A33] px-2 py-0.5 text-xs font-medium text-[#A1A7B3]">
                {studySet.cards.length}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(masteredCount > 0 || hasActiveRound) && (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                title="Reset study progress for this set"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#343A47] bg-[#21252E] px-3 text-xs font-medium text-[#C8CDD8] transition-colors hover:bg-[#2B303B] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}

            <button
              type="button"
              disabled={playableCards.length === 0}
              onClick={onStartLearning}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F5F6F8] px-4 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] disabled:bg-[#2B303B] disabled:text-[#6B7280] sm:px-5"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {hasActiveRound
                  ? 'Continue Round'
                  : playableCards.length === 0
                    ? 'Start Learning'
                    : `Learn ${nextRoundCount}`}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="border-b border-[#22262F] bg-[#16181D]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7B8291]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flashcards..."
              className="w-full rounded-xl border border-[#2F3440] bg-[#1E2128] py-2 pr-3 pl-10 text-sm text-[#F5F6F8] placeholder-[#757C8A] focus:border-[#565E70] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            {playableCards.length > 0 && (
              <span className="hidden text-xs text-[#8F96A4] sm:inline">
                {masteredCount} / {playableCards.length} locked
              </span>
            )}

            <div className="relative">
              <select
                value={listSort}
                onChange={(e) => setListSort(e.target.value as ListSort)}
                aria-label="Sort flashcards list"
                className="cursor-pointer appearance-none rounded-xl border border-[#2F3440] bg-[#1E2128] py-2 pr-9 pl-3.5 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#485062] focus:border-[#565E70] focus:outline-none"
              >
                <option value="oldest" className="bg-[#1E2128] text-[#F5F6F8]">
                  Sort: Oldest first
                </option>
                <option value="newest" className="bg-[#1E2128] text-[#F5F6F8]">
                  Sort: Newest first
                </option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A7B3]" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split-Pane Workspace (Desktop) / Stacked Switcher (Mobile) */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-6 px-4 py-5 pb-16 sm:px-6">
        {/* Left Sidebar: Full Uncut Card List (flows naturally with page scroll for Ctrl+F) */}
        <aside
          className={`flex w-full flex-col lg:w-96 lg:shrink-0 xl:w-[420px] ${
            mobileEditing ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <button
            type="button"
            onClick={handleCreateNewCard}
            className="mb-3.5 flex w-full items-center justify-center gap-2 rounded-full border border-[#3A404E] bg-[#1E2128] py-2.5 text-sm font-medium text-[#F5F6F8] transition-colors hover:border-[#5A6376] hover:bg-[#262B35]"
          >
            <Plus className="h-4 w-4" />
            New card
          </button>

          {filteredCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#2F3440] bg-[#1B1E25] px-4 py-10 text-center">
              <p className="text-sm text-[#8F96A4]">
                {studySet.cards.length === 0
                  ? 'No flashcards yet. Click "New card" to add one.'
                  : 'No flashcards match your search.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCards.map((card, idx) => {
                const isSelected = activeCard?.id === card.id;
                const playable = isCardPlayable(card);
                const isMcq = isMultipleChoiceCard(card);
                const isMastered = progress.masteredCardIds.includes(card.id);

                return (
                  <div
                    key={card.id}
                    onClick={() => handleSelectCard(card.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectCard(card.id);
                      }
                    }}
                    className={`group relative cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#F5F6F8]/80 bg-[#232730]'
                        : 'border-[#2B303B] bg-[#1E2128] hover:border-[#3E4554]'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#8F96A4]">
                          #{idx + 1} · {isMcq ? 'Multiple choice' : 'Q&A'}
                        </span>
                        {isMastered && (
                          <span
                            className="h-2 w-2 rounded-full bg-[#22C55E]"
                            title="Locked"
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {!playable && (
                          <span
                            title="Incomplete card"
                            className="text-[#EF4444]"
                          >
                            <AlertCircle className="h-4 w-4" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteActiveCard(card.id);
                          }}
                          aria-label="Delete flashcard"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#7B8291] opacity-100 transition-colors hover:bg-[#3E191C] hover:text-[#FCA5A5] lg:opacity-0 lg:group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Full uncut question text for Ctrl+F searchability */}
                    <p className="whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-[#F5F6F8]">
                      {card.question.trim() || (
                        <span className="italic text-[#6D7483]">
                          Empty question...
                        </span>
                      )}
                    </p>

                    {/* Full uncut choices or answer for Ctrl+F searchability */}
                    {isMcq ? (
                      <ul className="mt-2.5 space-y-1 border-t border-[#2A2F3A] pt-2.5">
                        {card.choices.map((choice, cIdx) => (
                          <li
                            key={choice.id}
                            className={`flex items-start gap-1.5 text-xs leading-snug ${
                              choice.isCorrect
                                ? 'font-medium text-[#86EFAC]'
                                : 'text-[#9AA1AF]'
                            }`}
                          >
                            <span className="shrink-0 font-semibold">
                              {String.fromCharCode(65 + cIdx)}.
                            </span>
                            <span className="whitespace-pre-wrap break-words">
                              {choice.text.trim() || 'Empty choice...'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 border-t border-[#2A2F3A] pt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#9AA1AF]">
                        {card.choices[0]?.text.trim() || 'Empty answer...'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Main Editor Pane (sticky on desktop while scrolling full card list) */}
        <section
          className={`flex flex-1 flex-col lg:sticky lg:top-20 lg:max-h-[calc(100dvh-100px)] lg:overflow-y-auto lg:pr-1 ${
            mobileEditing ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Mobile Back-to-List Bar */}
          <div className="mb-3 flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setMobileEditing(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#343A47] bg-[#1E2128] px-3.5 py-1.5 text-xs font-medium text-[#E5E7EB]"
            >
              <ChevronLeft className="h-4 w-4" />
              All Cards
            </button>

            {activeCard && activeIndexInFiltered >= 0 && (
              <span className="text-xs text-[#8F96A4]">
                Card {activeIndexInFiltered + 1} of {filteredCards.length}
              </span>
            )}
          </div>

          {!activeCard ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#2B303B] bg-[#1E2128] p-8 text-center">
              <p className="text-sm text-[#9AA1AF]">
                Select a flashcard or create a new one to start editing.
              </p>
              <button
                type="button"
                onClick={handleCreateNewCard}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] px-5 py-2.5 text-sm font-semibold text-[#16181D] hover:bg-[#E2E5EA]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Add Flashcard
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col">
              <div className="rounded-2xl border border-[#2C313C] bg-[#1E2128] p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="rounded-md bg-[#262A33] px-2.5 py-1 text-xs font-medium text-[#B5BCC9]">
                    {isMultipleChoiceCard(activeCard)
                      ? 'Multiple Choice Card'
                      : 'Standard Flashcard'}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDeleteActiveCard(activeCard.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#9AA1AF] transition-colors hover:bg-[#3E191C] hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>

                <UnifiedCardEditor
                  key={activeCard.id}
                  question={activeCard.question}
                  choices={activeCard.choices}
                  onQuestionChange={handleQuestionChange}
                  onChoicesChange={handleChoicesChange}
                />
              </div>

              {/* Card Navigation Footer */}
              <div className="mt-4 flex items-center justify-center gap-3 pb-6">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndexInFiltered <= 0}
                  aria-label="Previous flashcard"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#343A47] bg-[#1E2128] text-[#E5E7EB] transition-colors hover:bg-[#2A2F3A] disabled:opacity-35"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="min-w-[80px] text-center text-xs font-medium text-[#9AA1AF]">
                  {activeIndexInFiltered >= 0
                    ? `${activeIndexInFiltered + 1} / ${filteredCards.length}`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={
                    activeIndexInFiltered < 0 ||
                    activeIndexInFiltered >= filteredCards.length - 1
                  }
                  aria-label="Next flashcard"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#343A47] bg-[#1E2128] text-[#E5E7EB] transition-colors hover:bg-[#2A2F3A] disabled:opacity-35"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Reset study progress confirmation modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#3A404E] bg-[#1E2128] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-[#F5F6F8]">
              Reset study progress?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A7B3]">
              This will clear all locked cards and your active round progress
              for{' '}
              <span className="font-medium text-[#F5F6F8]">
                {studySet.title}
              </span>
              .
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 rounded-full border border-[#3E4554] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#F5F6F8] transition-colors hover:bg-[#2A2F3A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetConfirm(false);
                }}
                className="flex-1 rounded-full bg-[#F5F6F8] px-4 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA]"
              >
                Reset progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
