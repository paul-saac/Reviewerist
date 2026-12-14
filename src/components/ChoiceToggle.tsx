import { Check, X } from 'lucide-react';

interface ChoiceToggleProps {
  isCorrect: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
}

export function ChoiceToggle({
  isCorrect,
  onChange,
  ariaLabel = 'Toggle correct or wrong answer',
}: ChoiceToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isCorrect}
      aria-label={ariaLabel}
      onClick={() => onChange(!isCorrect)}
      className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
        isCorrect ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
      }`}
    >
      <span
        className={`flex h-5.5 w-5.5 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 ${
          isCorrect ? 'translate-x-6.5' : 'translate-x-1'
        }`}
      >
        {isCorrect ? (
          <Check className="h-3.5 w-3.5 stroke-[3] text-[#16A34A]" />
        ) : (
          <X className="h-3.5 w-3.5 stroke-[3] text-[#DC2626]" />
        )}
      </span>
    </button>
  );
}
