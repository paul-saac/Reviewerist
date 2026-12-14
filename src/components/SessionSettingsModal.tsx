import { ChevronDown, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import type { SortOrder } from '../types';

interface SessionSettingsModalProps {
  sortOrder: SortOrder;
  onApplySortOrder: (sortOrder: SortOrder) => void;
  onRestartRound: () => void;
  onClose: () => void;
}

type PendingAction = 'save' | 'restart' | null;

export function SessionSettingsModal({
  sortOrder,
  onApplySortOrder,
  onRestartRound,
  onClose,
}: SessionSettingsModalProps) {
  const [draftSortOrder, setDraftSortOrder] = useState<SortOrder>(sortOrder);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const hasChanges = draftSortOrder !== sortOrder;

  const handleConfirm = () => {
    if (pendingAction === 'save') {
      onApplySortOrder(draftSortOrder);
    } else if (pendingAction === 'restart') {
      onRestartRound();
    }
    setPendingAction(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom relative w-full max-w-md rounded-t-2xl border border-[#323744] bg-[#1E2128] p-5 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#F5F6F8] sm:text-lg">
            Learning settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA1AF] transition-colors hover:bg-[#2B303B] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Active Mode Card */}
          <div className="flex items-center justify-between rounded-xl border border-[#F5F6F8]/60 bg-[#232730] px-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-[#F5F6F8]">
                Flashcard Mode
              </p>
              <p className="mt-0.5 text-xs text-[#A1A7B3]">
                20-card round · Spaced repetition queue
              </p>
            </div>
            <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#F5F6F8]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F5F6F8]" />
            </span>
          </div>

          {/* Sort by (staged — applied only after Save + confirmation) */}
          <div>
            <label
              htmlFor="session-sort-by"
              className="mb-2 block text-sm font-medium text-[#D1D5DB]"
            >
              Sort by
            </label>
            <div className="relative">
              <select
                id="session-sort-by"
                value={draftSortOrder}
                onChange={(e) => {
                  setDraftSortOrder(e.target.value as SortOrder);
                }}
                className="w-full cursor-pointer appearance-none rounded-xl border border-[#3A404E] bg-[#16181D] py-3 pr-10 pl-4 text-sm font-medium text-[#F5F6F8] transition-colors hover:border-[#525B6E] focus:border-[#F5F6F8]/70 focus:outline-none"
              >
                <option value="oldest" className="bg-[#1E2128] text-[#F5F6F8]">
                  Oldest first
                </option>
                <option value="random" className="bg-[#1E2128] text-[#F5F6F8]">
                  Random
                </option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#A1A7B3]" />
            </div>
          </div>

          {/* Restart round (opens confirmation warning modal) */}
          <div className="border-t border-[#2B303B] pt-4">
            <button
              type="button"
              onClick={() => setPendingAction('restart')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#3A404E] bg-[#252932] px-4 py-2.5 text-sm font-medium text-[#E5E7EB] transition-colors hover:bg-[#2F3440]"
            >
              <RotateCcw className="h-4 w-4" />
              Restart current round
            </button>
          </div>

          {/* Save button */}
          <button
            type="button"
            disabled={!hasChanges}
            onClick={() => setPendingAction('save')}
            className="w-full rounded-full bg-[#F5F6F8] py-3 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] disabled:bg-[#2B303B] disabled:text-[#6B7280]"
          >
            Save
          </button>
        </div>

        {/* Confirmation warning modal for Save changes or Restart current round */}
        {pendingAction && (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={() => setPendingAction(null)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#3A404E] bg-[#1E2128] p-6 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-[#F5F6F8]">
                {pendingAction === 'save'
                  ? 'Heads up!'
                  : 'Restart current round?'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A7B3]">
                {pendingAction === 'save'
                  ? "The changes you've made will reload the session, and you'll lose your current progress."
                  : "This will reset all progress in the current round and start it over from the beginning."}
              </p>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="flex-1 rounded-full border border-[#3E4554] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#F5F6F8] transition-colors hover:bg-[#2A2F3A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 rounded-full bg-[#F5F6F8] px-4 py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA]"
                >
                  {pendingAction === 'save' ? 'Apply changes' : 'Restart round'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
