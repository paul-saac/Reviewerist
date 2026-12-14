import { RotateCcw, X } from 'lucide-react';
import type { SortOrder } from '../types';

interface SessionSettingsModalProps {
  sortOrder: SortOrder;
  onChangeSortOrder: (sortOrder: SortOrder) => void;
  onRestartRound: () => void;
  onClose: () => void;
}

export function SessionSettingsModal({
  sortOrder,
  onChangeSortOrder,
  onRestartRound,
  onClose,
}: SessionSettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom w-full max-w-md rounded-t-2xl border border-[#323744] bg-[#1E2128] p-5 shadow-2xl sm:rounded-2xl"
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

          {/* Sort by */}
          <div>
            <label
              htmlFor="session-sort-by"
              className="mb-2 block text-sm font-medium text-[#D1D5DB]"
            >
              Sort by
            </label>
            <select
              id="session-sort-by"
              value={sortOrder}
              onChange={(e) => {
                onChangeSortOrder(e.target.value as SortOrder);
              }}
              className="w-full rounded-xl border border-[#3A404E] bg-[#16181D] px-4 py-3 text-sm font-medium text-[#F5F6F8] focus:border-[#F5F6F8]/70 focus:outline-none"
            >
              <option value="oldest">Oldest first</option>
              <option value="random">Random</option>
            </select>
          </div>

          {/* Restart round */}
          <div className="border-t border-[#2B303B] pt-4">
            <button
              type="button"
              onClick={() => {
                onRestartRound();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#3A404E] bg-[#252932] px-4 py-2.5 text-sm font-medium text-[#E5E7EB] transition-colors hover:bg-[#2F3440]"
            >
              <RotateCcw className="h-4 w-4" />
              Restart current round
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
