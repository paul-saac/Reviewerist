import { X } from 'lucide-react';
import { useState } from 'react';
import type { Choice, Flashcard } from '../types';
import { isCardPlayable } from '../utils/roundEngine';
import { generateId } from '../utils/storage';
import { UnifiedCardEditor } from './UnifiedCardEditor';

interface EditFlashcardModalProps {
  card: Flashcard;
  onClose: () => void;
  onSave: (updatedCard: Flashcard) => void;
}

export function EditFlashcardModal({
  card,
  onClose,
  onSave,
}: EditFlashcardModalProps) {
  const [question, setQuestion] = useState(card.question);
  const [choices, setChoices] = useState<Choice[]>(() =>
    card.choices.map((c) => ({ ...c })),
  );

  const draftCard: Flashcard = {
    ...card,
    question,
    choices,
  };

  const canSave = isCardPlayable(draftCard);

  const handleClear = () => {
    setQuestion('');
    setChoices((prev) =>
      prev.length >= 2
        ? prev.map((c) => ({ ...c, text: '' }))
        : [{ id: generateId('ch'), text: '', isCorrect: true }],
    );
  };

  const handleSave = () => {
    if (!canSave) return;
    onSave(draftCard);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-[#323744] bg-[#1E2128] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2B303B] px-5 py-4">
          <h2 className="text-base font-semibold text-[#F5F6F8] sm:text-lg">
            Edit flashcard
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit flashcard modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA1AF] transition-colors hover:bg-[#2B303B] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <UnifiedCardEditor
            question={question}
            choices={choices}
            onQuestionChange={setQuestion}
            onChoicesChange={setChoices}
          />
        </div>

        {/* Footer */}
        <div className="safe-bottom flex items-center gap-3 border-t border-[#2B303B] px-5 py-4">
          <button
            type="button"
            onClick={handleClear}
            className="rounded-full border border-[#3B4252] bg-transparent px-6 py-2.5 text-sm font-semibold text-[#E5E7EB] transition-colors hover:bg-[#2A2F3A]"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="flex-1 rounded-full bg-[#F5F6F8] py-2.5 text-sm font-semibold text-[#16181D] transition-colors hover:bg-[#E2E5EA] disabled:opacity-35"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
