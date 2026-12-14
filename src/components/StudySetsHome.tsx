import {
  BookOpen,
  Layers,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { StudySet, StudySetProgress } from '../types';
import { isCardPlayable } from '../utils/roundEngine';

interface StudySetsHomeProps {
  studySets: StudySet[];
  progressBySetId: Record<string, StudySetProgress>;
  onCreateSet: (title: string) => void;
  onRenameSet: (setId: string, title: string) => void;
  onDeleteSet: (setId: string) => void;
  onOpenSet: (setId: string) => void;
  onStartLearning: (setId: string) => void;
}

export function StudySetsHome({
  studySets,
  progressBySetId,
  onCreateSet,
  onRenameSet,
  onDeleteSet,
  onOpenSet,
  onStartLearning,
}: StudySetsHomeProps) {
  const [modalMode, setModalMode] = useState<'create' | 'rename' | null>(null);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<StudySet | null>(null);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingSetId(null);
    setTitleInput('');
  };

  const openRenameModal = (set: StudySet) => {
    setModalMode('rename');
    setEditingSetId(set.id);
    setTitleInput(set.title);
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingSetId(null);
    setTitleInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) return;

    if (modalMode === 'create') {
      onCreateSet(trimmed);
    } else if (modalMode === 'rename' && editingSetId) {
      onRenameSet(editingSetId, trimmed);
    }
    closeModal();
  };

  return (
    <div className="min-h-dvh bg-[#16181D] text-[#F5F6F8]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#272B35] bg-[#16181D]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#343A47] bg-[#21252E]">
              <Layers className="h-4.5 w-4.5 text-[#F5F6F8]" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-[#F5F6F8] sm:text-xl">
              Reviewerist
            </h1>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] px-4 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>New Study Set</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-baseline justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[#F5F6F8] sm:text-2xl">
              Study Sets
            </h2>
            <p className="mt-1 text-sm text-[#8F96A4]">
              {studySets.length === 0
                ? 'Create a study set to add flashcards and start 20-card learning rounds.'
                : `${studySets.length} ${studySets.length === 1 ? 'set' : 'sets'} available`}
            </p>
          </div>
        </div>

        {studySets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#323744] bg-[#1C1F26] px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#343A47] bg-[#242832]">
              <BookOpen className="h-6 w-6 text-[#B5BCC9]" />
            </div>
            <h3 className="text-lg font-semibold text-[#F5F6F8]">
              No study sets yet
            </h3>
            <p className="mt-1.5 max-w-sm text-sm text-[#8F96A4]">
              Start by creating your first study set and adding Q&amp;A or
              multiple-choice flashcards.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F5F6F8] px-5 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Create Study Set
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studySets.map((set) => {
              const playableCards = set.cards.filter(isCardPlayable);
              const playableIds = new Set(playableCards.map((c) => c.id));
              const progress = progressBySetId[set.id];
              const masteredCount = (progress?.masteredCardIds ?? []).filter(
                (id) => playableIds.has(id),
              ).length;
              const totalPlayable = playableCards.length;
              const percent =
                totalPlayable > 0
                  ? Math.round((masteredCount / totalPlayable) * 100)
                  : 0;
              const hasActiveRound =
                Boolean(progress?.activeRound) &&
                (progress?.activeRound?.activeQueue.length ?? 0) > 0;

              return (
                <div
                  key={set.id}
                  onClick={() => onOpenSet(set.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenSet(set.id);
                    }
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#2C313C] bg-[#1E2128] p-5 text-left transition-all duration-150 hover:border-[#4D5568] hover:bg-[#22262F] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold leading-snug text-[#F5F6F8] transition-colors group-hover:text-white">
                        {set.title}
                      </h3>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openRenameModal(set);
                          }}
                          aria-label={`Rename ${set.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F96A4] transition-colors hover:bg-[#2A2F3A] hover:text-[#F5F6F8]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(set);
                          }}
                          aria-label={`Delete ${set.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F96A4] transition-colors hover:bg-[#3E191C] hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#9AA1AF]">
                      <span>
                        {set.cards.length}{' '}
                        {set.cards.length === 1 ? 'flashcard' : 'flashcards'}
                      </span>
                      {totalPlayable > 0 && (
                        <span>
                          {masteredCount} / {totalPlayable} locked
                        </span>
                      )}
                    </div>

                    {/* Subtle progress track */}
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2B303B]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          percent === 100 && totalPlayable > 0
                            ? 'bg-[#22C55E]'
                            : 'bg-[#D1D5DB]'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={totalPlayable === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartLearning(set.id);
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F5F6F8] px-4 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] disabled:bg-[#2B303B] disabled:text-[#6B7280]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {hasActiveRound ? 'Continue' : 'Start Learning'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create / Rename Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#323744] bg-[#1E2128] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#F5F6F8]">
                {modalMode === 'create' ? 'New Study Set' : 'Rename Study Set'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA1AF] hover:bg-[#2B303B] hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#A1A7B3]">
                  Study set title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. Management Information System"
                  className="w-full rounded-xl border border-[#353B48] bg-[#16181D] px-4 py-3 text-sm text-[#F5F6F8] placeholder-[#687080] focus:border-[#F5F6F8]/70 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-[#383E4C] px-4 py-2 text-sm font-medium text-[#D1D5DB] hover:bg-[#2A2F3A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!titleInput.trim()}
                  className="rounded-full bg-[#F5F6F8] px-5 py-2 text-sm font-semibold text-[#16181D] hover:bg-[#E2E5EA] disabled:opacity-40"
                >
                  {modalMode === 'create' ? 'Create' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#323744] bg-[#1E2128] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-[#F5F6F8]">
              Delete study set?
            </h3>
            <p className="mt-2 text-sm text-[#A1A7B3]">
              This will remove{' '}
              <span className="font-medium text-[#F5F6F8]">
                {deleteTarget.title}
              </span>{' '}
              and its flashcards from this device.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#383E4C] px-4 py-2 text-sm font-medium text-[#D1D5DB] hover:bg-[#2A2F3A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteSet(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-full bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
