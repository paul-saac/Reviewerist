import type {
  Choice,
  Flashcard,
  Rating,
  RoundCardItem,
  RoundState,
  SortOrder,
} from '../types';

export const ROUND_SIZE = 20;

export function isMultipleChoiceCard(card: Flashcard): boolean {
  return card.choices.length >= 2;
}

export function isCardPlayable(card: Flashcard): boolean {
  if (!card.question.trim()) return false;
  if (card.choices.length === 0) return false;

  if (card.choices.length === 1) {
    return card.choices[0].text.trim().length > 0;
  }

  const hasNonEmptyChoices = card.choices.every((c) => c.text.trim().length > 0);
  const hasCorrectChoice = card.choices.some((c) => c.isCorrect);
  return hasNonEmptyChoices && hasCorrectChoice;
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Randomly arranges choices for a Multiple Choice flashcard on a given turn
 * using a pure seeded shuffle so the order stays stable while answering,
 * then changes randomly every time a card appears.
 */
export function shuffleChoicesForTurn(
  choices: readonly Choice[],
  seed: number,
): Choice[] {
  if (choices.length <= 1) {
    return [...choices];
  }
  return shuffleArray(choices, createSeededRng(seed));
}

export function sortCardsForStudy(
  cards: readonly Flashcard[],
  sortOrder: SortOrder,
  rng: () => number = Math.random,
): Flashcard[] {
  if (sortOrder === 'random') {
    return shuffleArray(cards, rng);
  }
  // Oldest first, preserving original order as tie-breaker
  return cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => a.card.createdAt - b.card.createdAt || a.index - b.index)
    .map((entry) => entry.card);
}

/**
 * Creates a round of up to 20 playable flashcards from the remaining unmastered cards.
 * If all playable cards are already mastered, returns an empty round (caller can offer reset).
 */
export function createRound(
  studySetId: string,
  cards: readonly Flashcard[],
  masteredCardIds: readonly string[],
  sortOrder: SortOrder,
  rng: () => number = Math.random,
): RoundState {
  const masteredSet = new Set(masteredCardIds);
  const playableUnmastered = cards.filter(
    (card) => isCardPlayable(card) && !masteredSet.has(card.id),
  );

  const ordered = sortCardsForStudy(playableUnmastered, sortOrder, rng);
  const batch = ordered.slice(0, ROUND_SIZE);

  return {
    studySetId,
    sortOrder,
    lockedIds: [],
    activeQueue: batch.map((card) => ({
      cardId: card.id,
      status: 'unseen',
    })),
    roundCardIds: batch.map((card) => card.id),
  };
}

/**
 * Applies a Bad / OK / Good rating to the current active card (activeQueue[0]):
 * - Bad: marks red (resets good1), re-inserts 4 cards ahead (index 3 in remaining queue, or end if fewer remain).
 * - OK: marks orange/amber (resets good1), moves to the end of activeQueue.
 * - Good (1st time — unseen/bad/ok): marks dark green ('good1'), moves to the end of activeQueue.
 * - Good (2nd time — already 'good1'): locks card into bright-green lockedIds and removes from activeQueue.
 */
export function applyRating(round: RoundState, rating: Rating): RoundState {
  if (round.activeQueue.length === 0) {
    return round;
  }

  const [current, ...rest] = round.activeQueue;

  if (rating === 'bad') {
    const insertIndex = Math.min(3, rest.length);
    const updated: RoundCardItem = {
      cardId: current.cardId,
      status: 'bad',
    };
    const nextQueue = [
      ...rest.slice(0, insertIndex),
      updated,
      ...rest.slice(insertIndex),
    ];
    return {
      ...round,
      activeQueue: nextQueue,
    };
  }

  if (rating === 'ok') {
    const updated: RoundCardItem = {
      cardId: current.cardId,
      status: 'ok',
    };
    return {
      ...round,
      activeQueue: [...rest, updated],
    };
  }

  // rating === 'good'
  if (current.status === 'good1') {
    return {
      ...round,
      lockedIds: [...round.lockedIds, current.cardId],
      activeQueue: rest,
    };
  }

  const updated: RoundCardItem = {
    cardId: current.cardId,
    status: 'good1',
  };
  return {
    ...round,
    activeQueue: [...rest, updated],
  };
}

/**
 * Changes sort order during an active session:
 * - If no cards have been rated/locked yet, pulls a fresh 20-card batch across the set using the new sort order.
 * - If already mid-round, re-sorts the remaining active queue while keeping locked cards & individual statuses intact.
 */
export function changeRoundSortOrder(
  round: RoundState,
  cards: readonly Flashcard[],
  masteredCardIds: readonly string[],
  newSortOrder: SortOrder,
  rng: () => number = Math.random,
): RoundState {
  const hasProgress =
    round.lockedIds.length > 0 ||
    round.activeQueue.some((item) => item.status !== 'unseen');

  if (!hasProgress) {
    return createRound(round.studySetId, cards, masteredCardIds, newSortOrder, rng);
  }

  if (newSortOrder === 'random') {
    return {
      ...round,
      sortOrder: newSortOrder,
      activeQueue: shuffleArray(round.activeQueue, rng),
    };
  }

  const cardOrderMap = new Map<string, { createdAt: number; index: number }>();
  cards.forEach((card, index) => {
    cardOrderMap.set(card.id, { createdAt: card.createdAt, index });
  });

  const sortedActive = [...round.activeQueue].sort((a, b) => {
    const metaA = cardOrderMap.get(a.cardId);
    const metaB = cardOrderMap.get(b.cardId);
    if (!metaA || !metaB) return 0;
    return metaA.createdAt - metaB.createdAt || metaA.index - metaB.index;
  });

  return {
    ...round,
    sortOrder: newSortOrder,
    activeQueue: sortedActive,
  };
}

/**
 * Keeps an active round safe if cards were deleted or made unplayable while editing.
 */
export function syncRoundWithCards(
  round: RoundState,
  cards: readonly Flashcard[],
): RoundState {
  const validIds = new Set(cards.filter(isCardPlayable).map((c) => c.id));
  return {
    ...round,
    lockedIds: round.lockedIds.filter((id) => validIds.has(id)),
    activeQueue: round.activeQueue.filter((item) => validIds.has(item.cardId)),
    roundCardIds: round.roundCardIds.filter((id) => validIds.has(id)),
  };
}

export interface RatingSubLabels {
  bad: string;
  ok: string;
  good: string;
}

export function getRatingSubLabels(round: RoundState): RatingSubLabels {
  const current = round.activeQueue[0];
  const restCount = Math.max(0, round.activeQueue.length - 1);

  let badLabel = 'next card';
  if (restCount >= 3) {
    badLabel = 'in 4 cards';
  } else if (restCount === 2) {
    badLabel = 'in 3 cards';
  } else if (restCount === 1) {
    badLabel = 'in 2 cards';
  }

  const okLabel = restCount === 0 ? 'next card' : 'at the end';

  let goodLabel: string;
  if (current?.status === 'good1') {
    goodLabel = 'lock card';
  } else {
    goodLabel = restCount === 0 ? 'next card' : 'at the end';
  }

  return {
    bad: badLabel,
    ok: okLabel,
    good: goodLabel,
  };
}
