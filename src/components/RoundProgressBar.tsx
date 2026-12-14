import type { CardStatus, RoundState } from '../types';

interface RoundProgressBarProps {
  round: RoundState;
}

function getStatusColorClass(status: CardStatus): string {
  switch (status) {
    case 'bad':
      return 'bg-[#EF4444]';
    case 'ok':
      return 'bg-[#F59E0B]';
    case 'good1':
      return 'bg-[#166534]';
    case 'unseen':
    default:
      return 'bg-[#363B47]';
  }
}

export function RoundProgressBar({ round }: RoundProgressBarProps) {
  const { lockedIds, activeQueue } = round;
  const total = lockedIds.length + activeQueue.length;

  if (total === 0) return null;

  return (
    <div
      className="flex w-full items-center gap-1 sm:gap-1.5"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={lockedIds.length}
      aria-label={`${lockedIds.length} of ${total} flashcards locked`}
    >
      {/* Locked bright-green cards grouped inside a rounded outline on the left */}
      {lockedIds.length > 0 && (
        <div
          style={{ flex: lockedIds.length }}
          className="flex items-center gap-1 rounded-full border-[1.5px] border-[#9CA3AF] bg-[#16181D] p-[3px] sm:gap-1.5"
          title={`${lockedIds.length} locked`}
        >
          {lockedIds.map((id) => (
            <div
              key={id}
              className="h-2 flex-1 rounded-full bg-[#22C55E] transition-all duration-200 sm:h-2.5"
            />
          ))}
        </div>
      )}

      {/* Remaining active cards in exact queue order */}
      {activeQueue.map((item, idx) => {
        const isCurrent = idx === 0;
        const colorClass = getStatusColorClass(item.status);

        if (isCurrent) {
          return (
            <div
              key={`${item.cardId}-active`}
              style={{ flex: 1 }}
              className="flex items-center rounded-full border-[1.5px] border-[#F5F6F8] p-[2px]"
              title="Current card"
            >
              <div
                className={`h-2 w-full rounded-full transition-colors duration-200 sm:h-2.5 ${colorClass}`}
              />
            </div>
          );
        }

        return (
          <div
            key={item.cardId}
            style={{ flex: 1 }}
            className={`h-2.5 rounded-full transition-colors duration-200 sm:h-3 ${colorClass}`}
          />
        );
      })}
    </div>
  );
}
