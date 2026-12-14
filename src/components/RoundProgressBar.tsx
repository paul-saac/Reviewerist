import { useLayoutEffect, useRef } from 'react';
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

  const itemNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const isAnimatingRef = useRef(false);

  const setItemRef = (cardId: string) => (el: HTMLDivElement | null) => {
    if (el) {
      itemNodesRef.current.set(cardId, el);
    } else {
      itemNodesRef.current.delete(cardId);
    }
  };

  // Smooth 60fps FLIP animation whenever cards reorder (Bad -> +4, OK/Good1 -> end, Good2 -> locked)
  useLayoutEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // If an animation was mid-flight (rapid clicks), capture visual positions first, then clear inline styles
    if (isAnimatingRef.current) {
      const midFlightRects = new Map<string, DOMRect>();
      itemNodesRef.current.forEach((el, id) => {
        midFlightRects.set(id, el.getBoundingClientRect());
      });
      prevRectsRef.current = midFlightRects;
      isAnimatingRef.current = false;
    }

    itemNodesRef.current.forEach((el) => {
      el.style.transition = '';
      el.style.transform = '';
      el.style.zIndex = '';
      el.style.transformOrigin = '';
    });

    const currentRects = new Map<string, DOMRect>();
    itemNodesRef.current.forEach((el, id) => {
      currentRects.set(id, el.getBoundingClientRect());
    });

    if (!prefersReducedMotion && prevRectsRef.current.size > 0) {
      const animatedNodes: HTMLDivElement[] = [];

      currentRects.forEach((nextRect, id) => {
        const prevRect = prevRectsRef.current.get(id);
        const el = itemNodesRef.current.get(id);
        if (!prevRect || !el) return;

        const dx = prevRect.left - nextRect.left;
        const dy = prevRect.top - nextRect.top;
        const scaleX = nextRect.width > 0 ? prevRect.width / nextRect.width : 1;

        if (
          Math.abs(dx) < 0.5 &&
          Math.abs(dy) < 0.5 &&
          Math.abs(scaleX - 1) < 0.01
        ) {
          return;
        }

        // Bring the card that jumped far (the rated card) above sliding neighbors
        const isJumpingCard = Math.abs(dx) > nextRect.width * 1.5;
        el.style.transition = 'none';
        el.style.zIndex = isJumpingCard ? '10' : '1';
        el.style.transformOrigin = 'left center';
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scaleX(${scaleX})`;
        animatedNodes.push(el);
      });

      if (animatedNodes.length > 0) {
        isAnimatingRef.current = true;
        // Force style flush once for all nodes
        void animatedNodes[0].offsetWidth;

        animatedNodes.forEach((el) => {
          el.style.transition =
            'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = 'translate3d(0, 0, 0) scaleX(1)';
        });

        const timer = window.setTimeout(() => {
          isAnimatingRef.current = false;
          animatedNodes.forEach((el) => {
            el.style.transition = '';
            el.style.transform = '';
            el.style.zIndex = '';
            el.style.transformOrigin = '';
          });
        }, 400);

        prevRectsRef.current = currentRects;
        return () => window.clearTimeout(timer);
      }
    }

    prevRectsRef.current = currentRects;
  }, [lockedIds, activeQueue]);

  if (total === 0) return null;

  return (
    <div
      className="relative flex w-full items-center gap-1 sm:gap-1.5"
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
          className="flex items-center gap-1 rounded-full border-[1.5px] border-[#9CA3AF] bg-[#16181D] p-[3px] transition-all duration-300 ease-out sm:gap-1.5"
          title={`${lockedIds.length} locked`}
        >
          {lockedIds.map((id) => (
            <div
              key={id}
              ref={setItemRef(id)}
              className="relative h-2 flex-1 rounded-full bg-[#22C55E] transition-colors duration-300 will-change-transform sm:h-2.5"
            />
          ))}
        </div>
      )}

      {/* Remaining active cards in exact queue order */}
      {activeQueue.map((item, idx) => {
        const isCurrent = idx === 0;
        const colorClass = getStatusColorClass(item.status);

        return (
          <div
            key={item.cardId}
            ref={setItemRef(item.cardId)}
            style={{ flex: 1 }}
            title={isCurrent ? 'Current card' : undefined}
            className={`relative flex items-center rounded-full transition-[border-color,padding] duration-300 ease-out will-change-transform ${
              isCurrent
                ? 'border-[1.5px] border-[#F5F6F8] p-[2px]'
                : 'border-[1.5px] border-transparent p-0'
            }`}
          >
            <div
              className={`w-full rounded-full transition-[background-color,height] duration-300 ease-out ${colorClass} ${
                isCurrent ? 'h-2 sm:h-2.5' : 'h-2.5 sm:h-3'
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}
