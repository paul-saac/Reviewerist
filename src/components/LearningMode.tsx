import {
  Check,
  CheckCircle2,
  Frown,
  Meh,
  Pencil,
  RotateCcw,
  Settings,
  Smile,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Flashcard,
  Rating,
  RoundState,
  SortOrder,
  StudySet,
  StudySetProgress,
} from '../types';
import {
  applyRating,
  createRound,
  getRatingSubLabels,
  isCardPlayable,
  isMultipleChoiceCard,
  shuffleChoicesForTurn,
  syncRoundWithCards,
} from '../utils/roundEngine';
import { EditFlashcardModal } from './EditFlashcardModal';
import { RoundProgressBar } from './RoundProgressBar';
import { SessionSettingsModal } from './SessionSettingsModal';

interface LearningModeProps {
  studySet: StudySet;
  progress: StudySetProgress;
  onExit: () => void;
  onUpdateProgress: (next: StudySetProgress) => void;
  onUpdateCard: (updatedCard: Flashcard) => void;
}

export function LearningMode({
  studySet,
  progress,
  onExit,
  onUpdateProgress,
  onUpdateCard,
}: LearningModeProps) {
  const playableCards = useMemo(
    () => studySet.cards.filter(isCardPlayable),
    [studySet.cards],
  );
  const cardMap = useMemo(
    () => new Map(studySet.cards.map((c) => [c.id, c])),
    [studySet.cards],
  );

  // Initialize or restore active round
  const activeRound = useMemo<RoundState>(() => {
    if (progress.activeRound) {
      const synced = syncRoundWithCards(progress.activeRound, studySet.cards);
      if (synced.roundCardIds.length > 0) {
        return synced;
      }
    }
    const fresh = createRound(
      studySet.id,
      studySet.cards,
      progress.masteredCardIds,
      progress.sortOrder,
    );
    if (fresh.roundCardIds.length > 0) {
      return fresh;
    }
    // If every playable card was previously mastered and user entered Learning Mode, start fresh round 1
    return createRound(studySet.id, studySet.cards, [], progress.sortOrder);
  }, [
    progress.activeRound,
    progress.masteredCardIds,
    progress.sortOrder,
    studySet.cards,
    studySet.id,
  ]);

  // Persist freshly created round if progress.activeRound was null
  useEffect(() => {
    if (!progress.activeRound && activeRound.roundCardIds.length > 0) {
      const masteredSet = new Set(progress.masteredCardIds);
      const allAlreadyMastered =
        playableCards.length > 0 &&
        playableCards.every((c) => masteredSet.has(c.id));

      onUpdateProgress({
        ...progress,
        masteredCardIds: allAlreadyMastered ? [] : progress.masteredCardIds,
        activeRound,
      });
    }
  }, [activeRound, onUpdateProgress, playableCards, progress]);

  // Per-turn card interaction state
  const [turnCounter, setTurnCounter] = useState(0);
  const [turnSeed, setTurnSeed] = useState(() =>
    Math.floor(Math.random() * 0xffffffff),
  );
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedChoiceIds, setSelectedChoiceIds] = useState<string[]>([]);
  const [mcqSubmitted, setMcqSubmitted] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const currentItem = activeRound.activeQueue[0] ?? null;
  const currentCard = currentItem
    ? cardMap.get(currentItem.cardId) ?? null
    : null;
  const isRoundComplete =
    activeRound.roundCardIds.length > 0 && activeRound.activeQueue.length === 0;

  const resetCardInteraction = useCallback(() => {
    setShowAnswer(false);
    setSelectedChoiceIds([]);
    setMcqSubmitted(false);
    setTurnCounter((c) => c + 1);
    setTurnSeed(Math.floor(Math.random() * 0xffffffff));
  }, []);

  const isMcq = currentCard ? isMultipleChoiceCard(currentCard) : false;
  const displayedChoices = useMemo(
    () =>
      currentCard ? shuffleChoicesForTurn(currentCard.choices, turnSeed) : [],
    [currentCard, turnSeed],
  );
  const correctChoiceIds = useMemo(
    () =>
      currentCard
        ? currentCard.choices.filter((c) => c.isCorrect).map((c) => c.id)
        : [],
    [currentCard],
  );
  const isMultiSelectMcq = isMcq && correctChoiceIds.length > 1;

  const isMcqAnswerCorrect = useMemo(() => {
    if (!mcqSubmitted || !isMcq) return false;
    if (selectedChoiceIds.length !== correctChoiceIds.length) return false;
    const selectedSet = new Set(selectedChoiceIds);
    return correctChoiceIds.every((id) => selectedSet.has(id));
  }, [correctChoiceIds, isMcq, mcqSubmitted, selectedChoiceIds]);

  const canRate = Boolean(currentCard) && (!isMcq || mcqSubmitted);

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (mcqSubmitted || !currentCard) return;

      if (!isMultiSelectMcq) {
        setSelectedChoiceIds([choiceId]);
        setMcqSubmitted(true);
        return;
      }

      setSelectedChoiceIds((prev) =>
        prev.includes(choiceId)
          ? prev.filter((id) => id !== choiceId)
          : [...prev, choiceId],
      );
    },
    [currentCard, isMultiSelectMcq, mcqSubmitted],
  );

  const handleRate = useCallback(
    (rating: Rating) => {
      if (!canRate) return;
      const nextRound = applyRating(activeRound, rating);
      const justFinished =
        nextRound.roundCardIds.length > 0 &&
        nextRound.activeQueue.length === 0;

      const nextMastered = justFinished
        ? Array.from(
            new Set([...progress.masteredCardIds, ...nextRound.lockedIds]),
          )
        : progress.masteredCardIds;

      onUpdateProgress({
        ...progress,
        masteredCardIds: nextMastered,
        activeRound: nextRound,
      });
      resetCardInteraction();
    },
    [activeRound, canRate, onUpdateProgress, progress, resetCardInteraction],
  );

  const handleApplySortOrder = (newSort: SortOrder) => {
    // Automatically resets current round progress and starts fresh using the new sort order
    const fresh = createRound(
      studySet.id,
      studySet.cards,
      progress.masteredCardIds,
      newSort,
    );
    const roundToStart =
      fresh.roundCardIds.length > 0
        ? fresh
        : createRound(studySet.id, studySet.cards, [], newSort);

    onUpdateProgress({
      ...progress,
      sortOrder: newSort,
      activeRound: roundToStart,
    });
    resetCardInteraction();
  };

  const handleRestartRound = () => {
    const fresh = createRound(
      studySet.id,
      studySet.cards,
      progress.masteredCardIds,
      progress.sortOrder,
    );
    const roundToStart =
      fresh.roundCardIds.length > 0
        ? fresh
        : createRound(studySet.id, studySet.cards, [], progress.sortOrder);

    onUpdateProgress({
      ...progress,
      activeRound: roundToStart,
    });
    resetCardInteraction();
  };

  const handleExit = useCallback(() => {
    if (isRoundComplete) {
      onUpdateProgress({
        ...progress,
        activeRound: null,
      });
    }
    onExit();
  }, [isRoundComplete, onExit, onUpdateProgress, progress]);

  const handleStartNextRound = () => {
    const nextRound = createRound(
      studySet.id,
      studySet.cards,
      progress.masteredCardIds,
      progress.sortOrder,
    );
    if (nextRound.roundCardIds.length > 0) {
      onUpdateProgress({
        ...progress,
        activeRound: nextRound,
      });
    } else {
      // All cards mastered — reset progress and start from Round 1
      const freshRound = createRound(
        studySet.id,
        studySet.cards,
        [],
        progress.sortOrder,
      );
      onUpdateProgress({
        ...progress,
        masteredCardIds: [],
        activeRound: freshRound,
      });
    }
    resetCardInteraction();
  };

  // Keyboard shortcuts for desktop studying (disabled while modals open)
  useEffect(() => {
    if (isEditOpen || isSettingsOpen || isRoundComplete || !currentCard) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (!isMcq && !showAnswer) {
          e.preventDefault();
          setShowAnswer(true);
          return;
        }
        if (isMultiSelectMcq && !mcqSubmitted && selectedChoiceIds.length > 0) {
          e.preventDefault();
          setMcqSubmitted(true);
          return;
        }
      }

      if (canRate) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('bad');
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          handleRate('ok');
          return;
        }
        if (e.key === '3') {
          e.preventDefault();
          handleRate('good');
          return;
        }
      }

      // Letter keys A-H select MCQ choice in its current randomized display position
      if (isMcq && !mcqSubmitted && e.key.length === 1) {
        const code = e.key.toUpperCase().charCodeAt(0) - 65;
        if (code >= 0 && code < displayedChoices.length) {
          e.preventDefault();
          handleSelectChoice(displayedChoices[code].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    canRate,
    currentCard,
    displayedChoices,
    handleRate,
    handleSelectChoice,
    isEditOpen,
    isMcq,
    isMultiSelectMcq,
    isRoundComplete,
    isSettingsOpen,
    mcqSubmitted,
    selectedChoiceIds.length,
    showAnswer,
  ]);

  const subLabels = useMemo(
    () => getRatingSubLabels(activeRound),
    [activeRound],
  );

  const playableIds = useMemo(
    () => new Set(playableCards.map((c) => c.id)),
    [playableCards],
  );
  const totalMasteredInSet = progress.masteredCardIds.filter((id) =>
    playableIds.has(id),
  ).length;
  const remainingUnmasteredInSet = Math.max(
    0,
    playableCards.length - totalMasteredInSet,
  );

  if (playableCards.length === 0) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#16181D] px-6 text-center text-[#F5F6F8]">
        <p className="text-lg font-semibold">No playable flashcards yet</p>
        <p className="mt-2 max-w-sm text-sm text-[#9AA1AF]">
          Add at least one complete flashcard (question + answer or multiple
          choice with a correct option) to start learning.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-6 rounded-full bg-[#F5F6F8] px-6 py-2.5 text-sm font-semibold text-[#16181D] hover:bg-[#E2E5EA]"
        >
          Back to Study Set
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#16181D] text-[#F5F6F8]">
      {/* Top Bar */}
      <header className="mx-auto w-full max-w-4xl px-4 pt-3.5 pb-2 sm:px-6 sm:pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit learning mode"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#C8CDD8] transition-colors hover:bg-[#252932] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-semibold text-[#F5F6F8] sm:text-lg">
              Learn: {studySet.title}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-[#22262F] px-2.5 py-1 text-xs font-medium text-[#A1A7B3]">
              {activeRound.lockedIds.length} / {activeRound.roundCardIds.length}
            </span>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Learning settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#323744] bg-[#1E2128] text-[#D1D5DB] transition-colors hover:border-[#4C5466] hover:bg-[#272B35] hover:text-white"
            >
              <Settings className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* 20-Segment Progress Bar */}
        <div className="mt-4">
          <RoundProgressBar round={activeRound} />
        </div>
      </header>

      {/* Main Study Stage */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-4 sm:px-6 sm:py-6">
        {isRoundComplete ? (
          <div className="mx-auto w-full max-w-lg rounded-2xl border border-[#2E3440] bg-[#1E2128] p-7 text-center sm:p-9">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#134227] text-[#22C55E]">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h2 className="text-2xl font-semibold text-[#F5F6F8]">
              Round complete
            </h2>
            <p className="mt-2 text-sm text-[#A1A7B3]">
              You locked all {activeRound.lockedIds.length} flashcards in this
              round.
            </p>

            <div className="mt-5 rounded-xl border border-[#2C313C] bg-[#16181D] px-4 py-3 text-xs text-[#9AA1AF]">
              Study set progress:{' '}
              <span className="font-semibold text-[#F5F6F8]">
                {totalMasteredInSet} / {playableCards.length}
              </span>{' '}
              cards locked
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleStartNextRound}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F5F6F8] px-5 py-3 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA]"
              >
                {remainingUnmasteredInSet > 0 ? (
                  <>Next Round ({Math.min(20, remainingUnmasteredInSet)} cards)</>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Study Set Again
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExit}
                className="rounded-full border border-[#383E4C] bg-[#252932] px-5 py-3 text-sm font-medium text-[#E5E7EB] transition-colors hover:bg-[#2F3440]"
              >
                Back to Study Set
              </button>
            </div>
          </div>
        ) : currentCard ? (
          <div
            key={`${currentCard.id}-${turnCounter}`}
            className="animate-card-in flex flex-col overflow-hidden rounded-2xl border border-[#2D323E] bg-[#1E2128] shadow-xl"
          >
            {/* Card Top Bar */}
            <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2 sm:px-7 sm:pt-5">
              <div className="flex items-center gap-2">
                {currentItem?.status === 'good1' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20613B] bg-[#133824] px-2.5 py-0.5 text-xs font-medium text-[#86EFAC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                    Good (1/2)
                  </span>
                )}
                {currentItem?.status === 'ok' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#875519] bg-[#452D11] px-2.5 py-0.5 text-xs font-medium text-[#FCD34D]">
                    OK · Review again
                  </span>
                )}
                {currentItem?.status === 'bad' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7F292E] bg-[#3E191C] px-2.5 py-0.5 text-xs font-medium text-[#FCA5A5]">
                    Bad · Try again
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                aria-label="Edit flashcard"
                title="Edit flashcard"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#9AA1AF] transition-colors hover:bg-[#2A2F3A] hover:text-[#F5F6F8]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            </div>

            {/* Card Body */}
            <div className="flex min-h-[260px] flex-1 flex-col justify-center px-5 py-5 sm:min-h-[340px] sm:px-8 sm:py-7">
              {!isMcq ? (
                /* Standard Q&A Flip Flashcard */
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <p className="max-w-2xl whitespace-pre-wrap text-lg font-medium leading-relaxed text-[#F5F6F8] sm:text-2xl">
                    {currentCard.question}
                  </p>

                  {showAnswer ? (
                    <div className="mt-7 w-full max-w-2xl border-t border-[#2E3340] pt-6">
                      <p className="mb-2 text-xs font-semibold tracking-wide text-[#8F96A4] uppercase">
                        Answer
                      </p>
                      <p className="whitespace-pre-wrap text-base leading-relaxed text-[#E5E7EB] sm:text-xl">
                        {currentCard.choices[0]?.text}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAnswer(true)}
                      className="mt-8 rounded-full border border-[#3F4656] bg-[#262A33] px-6 py-2.5 text-sm font-medium text-[#F5F6F8] transition-colors hover:border-[#5D667B] hover:bg-[#2F3440]"
                    >
                      Show answer
                    </button>
                  )}
                </div>
              ) : (
                /* Multiple Choice Flashcard */
                <div className="flex flex-1 flex-col">
                  <p className="whitespace-pre-wrap text-base font-medium leading-relaxed text-[#F5F6F8] sm:text-xl">
                    {currentCard.question}
                  </p>

                  <p className="mt-3 mb-4 text-center text-xs font-medium text-[#8F96A4]">
                    {isMultiSelectMcq
                      ? `Select ${correctChoiceIds.length} correct answers`
                      : 'Select 1 correct answer'}
                  </p>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                    {displayedChoices.map((choice, index) => {
                      const letter = String.fromCharCode(65 + index);
                      const isSelected = selectedChoiceIds.includes(choice.id);

                      let styleClass =
                        'border-[#313643] bg-[#181B21] text-[#E5E7EB] hover:border-[#4D5568] hover:bg-[#21252E]';
                      let badgeClass = 'text-[#9AA1AF]';

                      if (!mcqSubmitted && isSelected) {
                        styleClass =
                          'border-[#F5F6F8] bg-[#262B35] text-[#F5F6F8]';
                        badgeClass = 'text-[#F5F6F8]';
                      } else if (mcqSubmitted) {
                        if (choice.isCorrect) {
                          styleClass =
                            'border-[#22C55E] bg-[#123722] text-[#86EFAC]';
                          badgeClass = 'text-[#4ADE80]';
                        } else if (isSelected && !choice.isCorrect) {
                          styleClass =
                            'border-[#EF4444] bg-[#3E191C] text-[#FCA5A5]';
                          badgeClass = 'text-[#F87171]';
                        } else {
                          styleClass =
                            'border-[#2A2E39] bg-[#181B21]/60 text-[#7E8594]';
                          badgeClass = 'text-[#687080]';
                        }
                      }

                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={mcqSubmitted}
                          onClick={() => handleSelectChoice(choice.id)}
                          className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${styleClass}`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 shrink-0 text-sm font-bold ${badgeClass}`}
                            >
                              {letter}
                            </span>
                            <span className="whitespace-pre-wrap text-sm leading-snug sm:text-base">
                              {choice.text}
                            </span>
                          </div>

                          {mcqSubmitted && choice.isCorrect && (
                            <Check className="h-4.5 w-4.5 shrink-0 text-[#4ADE80]" />
                          )}
                          {mcqSubmitted && isSelected && !choice.isCorrect && (
                            <X className="h-4.5 w-4.5 shrink-0 text-[#F87171]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isMultiSelectMcq && !mcqSubmitted && (
                    <div className="mt-5 flex justify-center">
                      <button
                        type="button"
                        disabled={selectedChoiceIds.length === 0}
                        onClick={() => setMcqSubmitted(true)}
                        className="rounded-full bg-[#F5F6F8] px-6 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] disabled:opacity-35"
                      >
                        Check answer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* MCQ Result Banner */}
            {isMcq && mcqSubmitted && (
              <div
                className={`flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold ${
                  isMcqAnswerCorrect
                    ? 'bg-[#123823] text-[#86EFAC]'
                    : 'bg-[#3E191C] text-[#FCA5A5]'
                }`}
              >
                {isMcqAnswerCorrect ? (
                  <>
                    <Check className="h-4 w-4 stroke-[2.5]" />
                    <span>Correct!</span>
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4 stroke-[2.5]" />
                    <span>Incorrect</span>
                  </>
                )}
              </div>
            )}
          </div>
        ) : null}
      </main>

      {/* Bottom 3-Button Rating Bar (NO "Perfect" button) */}
      {!isRoundComplete && currentCard && (
        <footer className="safe-bottom mx-auto w-full max-w-lg px-4 pt-1 pb-4 sm:px-6 sm:pb-6">
          {!canRate && isMcq && (
            <p className="mb-2 text-center text-xs text-[#7E8594]">
              Select an answer above to rate this flashcard
            </p>
          )}

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {/* BAD */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                disabled={!canRate}
                onClick={() => handleRate('bad')}
                className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-[#7F292E] bg-[#3E191C] py-3 text-[#FCA5A5] transition-colors hover:bg-[#522024] active:scale-[0.98] disabled:opacity-35 sm:py-3.5"
              >
                <Frown className="h-5 w-5 text-[#EF4444]" />
                <span className="text-sm font-semibold text-white">Bad</span>
              </button>
              <span className="mt-1.5 text-[11px] font-medium text-[#8F96A4]">
                {subLabels.bad}
              </span>
            </div>

            {/* OK */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                disabled={!canRate}
                onClick={() => handleRate('ok')}
                className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-[#875519] bg-[#452D11] py-3 text-[#FCD34D] transition-colors hover:bg-[#5A3A14] active:scale-[0.98] disabled:opacity-35 sm:py-3.5"
              >
                <Meh className="h-5 w-5 text-[#F59E0B]" />
                <span className="text-sm font-semibold text-white">OK</span>
              </button>
              <span className="mt-1.5 text-[11px] font-medium text-[#8F96A4]">
                {subLabels.ok}
              </span>
            </div>

            {/* GOOD (1st pass = dark green, 2nd pass = locks bright green) */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                disabled={!canRate}
                onClick={() => handleRate('good')}
                className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl border py-3 transition-colors active:scale-[0.98] disabled:opacity-35 sm:py-3.5 ${
                  currentItem?.status === 'good1'
                    ? 'border-[#22C55E] bg-[#134227] text-[#86EFAC] hover:bg-[#195734]'
                    : 'border-[#20613B] bg-[#133824] text-[#86EFAC] hover:bg-[#1A4B30]'
                }`}
              >
                <Smile
                  className={`h-5 w-5 ${
                    currentItem?.status === 'good1'
                      ? 'text-[#22C55E]'
                      : 'text-[#4ADE80]'
                  }`}
                />
                <span className="text-sm font-semibold text-white">Good</span>
              </button>
              <span
                className={`mt-1.5 text-[11px] font-medium ${
                  currentItem?.status === 'good1'
                    ? 'text-[#4ADE80]'
                    : 'text-[#8F96A4]'
                }`}
              >
                {subLabels.good}
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* Session Settings Modal */}
      {isSettingsOpen && (
        <SessionSettingsModal
          sortOrder={activeRound.sortOrder}
          onApplySortOrder={handleApplySortOrder}
          onRestartRound={handleRestartRound}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Inline Edit Flashcard Modal */}
      {isEditOpen && currentCard && (
        <EditFlashcardModal
          card={currentCard}
          onClose={() => setIsEditOpen(false)}
          onSave={(updated) => {
            onUpdateCard(updated);
            resetCardInteraction();
          }}
        />
      )}
    </div>
  );
}
