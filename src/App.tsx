import { useCallback, useEffect, useMemo, useState } from 'react';
import { LearningMode } from './components/LearningMode';
import { StudySetsHome } from './components/StudySetsHome';
import { StudySetView } from './components/StudySetView';
import { useHashRoute } from './hooks/useHashRoute';
import type { Flashcard, StudySet, StudySetProgress } from './types';
import {
  createDefaultProgress,
  generateId,
  loadPersistedState,
  resolveStudySets,
  savePersistedState,
  type PersistedState,
} from './utils/storage';

export function App() {
  const { route, navigate } = useHashRoute();
  const [persisted, setPersisted] = useState<PersistedState>(() =>
    loadPersistedState(),
  );

  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  const studySets = useMemo(() => resolveStudySets(persisted), [persisted]);

  const updateStudySet = useCallback(
    (setId: string, updater: (set: StudySet) => StudySet) => {
      setPersisted((prev) => {
        const allSets = resolveStudySets(prev);
        const target = allSets.find((s) => s.id === setId);
        if (!target) return prev;

        const updated = updater(target);
        if (target.isStatic) {
          return {
            ...prev,
            staticOverrides: {
              ...prev.staticOverrides,
              [setId]: { ...updated, isStatic: true },
            },
          };
        }

        return {
          ...prev,
          customSets: prev.customSets.map((s) => (s.id === setId ? updated : s)),
        };
      });
    },
    [],
  );

  const handleCreateSet = useCallback(
    (title: string) => {
      const newSet: StudySet = {
        id: generateId('set'),
        title,
        cards: [],
        createdAt: Date.now(),
      };
      setPersisted((prev) => ({
        ...prev,
        customSets: [newSet, ...prev.customSets],
      }));
      navigate({ view: 'set', setId: newSet.id });
    },
    [navigate],
  );

  const handleRenameSet = useCallback(
    (setId: string, title: string) => {
      updateStudySet(setId, (set) => ({ ...set, title }));
    },
    [updateStudySet],
  );

  const handleDeleteSet = useCallback((setId: string) => {
    setPersisted((prev) => {
      const allSets = resolveStudySets(prev);
      const target = allSets.find((s) => s.id === setId);
      const nextProgress = { ...prev.progressBySetId };
      delete nextProgress[setId];

      if (target?.isStatic) {
        const nextOverrides = { ...prev.staticOverrides };
        delete nextOverrides[setId];
        return {
          ...prev,
          staticOverrides: nextOverrides,
          deletedStaticIds: Array.from(
            new Set([...prev.deletedStaticIds, setId]),
          ),
          progressBySetId: nextProgress,
        };
      }

      return {
        ...prev,
        customSets: prev.customSets.filter((s) => s.id !== setId),
        progressBySetId: nextProgress,
      };
    });
  }, []);

  const handleAddCard = useCallback(
    (setId: string, card: Flashcard) => {
      updateStudySet(setId, (set) => ({
        ...set,
        cards: [...set.cards, card],
      }));
    },
    [updateStudySet],
  );

  const handleUpdateCard = useCallback(
    (setId: string, updatedCard: Flashcard) => {
      updateStudySet(setId, (set) => ({
        ...set,
        cards: set.cards.map((c) => (c.id === updatedCard.id ? updatedCard : c)),
      }));
    },
    [updateStudySet],
  );

  const handleDeleteCard = useCallback(
    (setId: string, cardId: string) => {
      updateStudySet(setId, (set) => ({
        ...set,
        cards: set.cards.filter((c) => c.id !== cardId),
      }));
    },
    [updateStudySet],
  );

  const handleUpdateProgress = useCallback(
    (setId: string, nextProgress: StudySetProgress) => {
      setPersisted((prev) => ({
        ...prev,
        progressBySetId: {
          ...prev.progressBySetId,
          [setId]: nextProgress,
        },
      }));
    },
    [],
  );

  const handleResetProgress = useCallback((setId: string) => {
    setPersisted((prev) => {
      const existing = prev.progressBySetId[setId] ?? createDefaultProgress();
      return {
        ...prev,
        progressBySetId: {
          ...prev.progressBySetId,
          [setId]: {
            ...existing,
            masteredCardIds: [],
            activeRound: null,
          },
        },
      };
    });
  }, []);

  const handleStartLearning = useCallback(
    (setId: string) => {
      setPersisted((prev) => {
        const existing = prev.progressBySetId[setId];
        if (existing?.activeRound && existing.activeRound.activeQueue.length === 0) {
          return {
            ...prev,
            progressBySetId: {
              ...prev.progressBySetId,
              [setId]: {
                ...existing,
                activeRound: null,
              },
            },
          };
        }
        return prev;
      });
      navigate({ view: 'learn', setId });
    },
    [navigate],
  );

  if (route.view === 'set' || route.view === 'learn') {
    const activeSet = studySets.find((s) => s.id === route.setId);
    if (!activeSet) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#16181D] px-6 text-center text-[#F5F6F8]">
          <p className="text-lg font-semibold">Study set not found</p>
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="mt-5 rounded-full bg-[#F5F6F8] px-6 py-2.5 text-sm font-semibold text-[#16181D] hover:bg-[#E2E5EA]"
          >
            Go to Study Sets
          </button>
        </div>
      );
    }

    const progress =
      persisted.progressBySetId[activeSet.id] ?? createDefaultProgress();

    if (route.view === 'learn') {
      return (
        <LearningMode
          studySet={activeSet}
          progress={progress}
          onExit={() => navigate({ view: 'set', setId: activeSet.id })}
          onUpdateProgress={(next) => handleUpdateProgress(activeSet.id, next)}
          onUpdateCard={(card) => handleUpdateCard(activeSet.id, card)}
        />
      );
    }

    return (
      <StudySetView
        studySet={activeSet}
        progress={progress}
        onBack={() => navigate({ view: 'home' })}
        onStartLearning={() => handleStartLearning(activeSet.id)}
        onResetProgress={() => handleResetProgress(activeSet.id)}
        onAddCard={(card) => handleAddCard(activeSet.id, card)}
        onUpdateCard={(card) => handleUpdateCard(activeSet.id, card)}
        onDeleteCard={(cardId) => handleDeleteCard(activeSet.id, cardId)}
      />
    );
  }

  return (
    <StudySetsHome
      studySets={studySets}
      progressBySetId={persisted.progressBySetId}
      onCreateSet={handleCreateSet}
      onRenameSet={handleRenameSet}
      onDeleteSet={handleDeleteSet}
      onOpenSet={(setId) => navigate({ view: 'set', setId })}
      onStartLearning={(setId) => handleStartLearning(setId)}
    />
  );
}

export default App;
