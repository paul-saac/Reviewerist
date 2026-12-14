import { Plus, X } from 'lucide-react';
import type { Choice } from '../types';
import { generateId } from '../utils/storage';
import { ChoiceToggle } from './ChoiceToggle';

interface UnifiedCardEditorProps {
  question: string;
  choices: Choice[];
  onQuestionChange: (question: string) => void;
  onChoicesChange: (choices: Choice[]) => void;
  autoFocusQuestion?: boolean;
}

export function UnifiedCardEditor({
  question,
  choices,
  onQuestionChange,
  onChoicesChange,
  autoFocusQuestion = false,
}: UnifiedCardEditorProps) {
  const safeChoices: Choice[] =
    choices.length > 0
      ? choices
      : [{ id: generateId('ch'), text: '', isCorrect: true }];

  const isMultipleChoice = safeChoices.length >= 2;
  const hasCorrectAnswer = safeChoices.some((c) => c.isCorrect);

  const handleChoiceTextChange = (choiceId: string, text: string) => {
    onChoicesChange(
      safeChoices.map((c) => (c.id === choiceId ? { ...c, text } : c)),
    );
  };

  const handleChoiceToggle = (choiceId: string, isCorrect: boolean) => {
    onChoicesChange(
      safeChoices.map((c) => (c.id === choiceId ? { ...c, isCorrect } : c)),
    );
  };

  const handleAddChoice = () => {
    if (safeChoices.length === 1) {
      // Seamlessly upgrade standard Q&A card into Multiple Choice:
      // Existing answer becomes Correct answer (green), new choice is Wrong answer (red).
      const first: Choice = { ...safeChoices[0], isCorrect: true };
      const second: Choice = {
        id: generateId('ch'),
        text: '',
        isCorrect: false,
      };
      onChoicesChange([first, second]);
      return;
    }

    onChoicesChange([
      ...safeChoices,
      { id: generateId('ch'), text: '', isCorrect: false },
    ]);
  };

  const handleRemoveChoice = (choiceId: string) => {
    const remaining = safeChoices.filter((c) => c.id !== choiceId);
    if (remaining.length === 0) {
      onChoicesChange([{ id: generateId('ch'), text: '', isCorrect: true }]);
      return;
    }
    if (remaining.length === 1) {
      // Reverts seamlessly back to standard Q&A flashcard
      onChoicesChange([{ ...remaining[0], isCorrect: true }]);
      return;
    }
    onChoicesChange(remaining);
  };

  return (
    <div className="space-y-4">
      {/* Question Field */}
      <div>
        <label className="mb-2 block text-xs font-semibold tracking-wide text-[#A1A7B3] uppercase">
          Question
        </label>
        <textarea
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
          autoFocus={autoFocusQuestion}
          rows={3}
          placeholder="Type your question..."
          className="w-full resize-y rounded-xl border border-[#323743] bg-[#16181D] px-4 py-3 text-base leading-relaxed text-[#F5F6F8] placeholder-[#687080] transition-colors focus:border-[#F5F6F8]/70 focus:outline-none"
        />
      </div>

      <div className="border-t border-[#2B303B]" />

      {/* Answer(s) Section */}
      {!isMultipleChoice ? (
        <div>
          <label className="mb-2 block text-xs font-semibold tracking-wide text-[#A1A7B3] uppercase">
            Answer
          </label>
          <textarea
            value={safeChoices[0].text}
            onChange={(e) =>
              handleChoiceTextChange(safeChoices[0].id, e.target.value)
            }
            rows={3}
            placeholder="Type the answer (or click + Add below for multiple choice)..."
            className="w-full resize-y rounded-xl border border-[#323743] bg-[#16181D] px-4 py-3 text-base leading-relaxed text-[#F5F6F8] placeholder-[#687080] transition-colors focus:border-[#F5F6F8]/70 focus:outline-none"
          />
        </div>
      ) : (
        <div className="space-y-3">
          {!hasCorrectAnswer && (
            <p className="rounded-lg border border-[#7F292E] bg-[#3E191C] px-3 py-2 text-xs font-medium text-[#FCA5A5]">
              Toggle at least one option as a Correct answer.
            </p>
          )}

          {safeChoices.map((choice, index) => (
            <div
              key={choice.id}
              className={`rounded-xl border p-3.5 transition-colors ${
                choice.isCorrect
                  ? 'border-[#1E603A] bg-[#102B1C]'
                  : 'border-[#6E252A] bg-[#2D1417]'
              }`}
            >
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-semibold ${
                      choice.isCorrect ? 'text-[#4ADE80]' : 'text-[#F87171]'
                    }`}
                  >
                    {choice.isCorrect ? 'Correct answer' : 'Wrong answer'}
                  </span>
                  <ChoiceToggle
                    isCorrect={choice.isCorrect}
                    onChange={(next) => handleChoiceToggle(choice.id, next)}
                    ariaLabel={`Mark choice ${String.fromCharCode(65 + index)} as ${choice.isCorrect ? 'wrong' : 'correct'}`}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveChoice(choice.id)}
                  aria-label={`Remove choice ${String.fromCharCode(65 + index)}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A7B3] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <textarea
                value={choice.text}
                onChange={(e) =>
                  handleChoiceTextChange(choice.id, e.target.value)
                }
                rows={2}
                placeholder={`Choice ${String.fromCharCode(65 + index)}...`}
                className="w-full resize-y rounded-lg border border-white/10 bg-[#16181D]/90 px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F6F8] placeholder-[#687080] transition-colors focus:border-white/50 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}

      {/* + Add choice button */}
      <div>
        <button
          type="button"
          onClick={handleAddChoice}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3C4250] bg-[#232730] px-4 py-2 text-sm font-medium text-[#F5F6F8] transition-colors hover:border-[#565E70] hover:bg-[#2C313C]"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>
    </div>
  );
}
