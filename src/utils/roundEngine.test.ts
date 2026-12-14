import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../types';
import {
  applyRating,
  changeRoundSortOrder,
  createRound,
  getRatingSubLabels,
  isCardPlayable,
  ROUND_SIZE,
  shuffleChoicesForTurn,
  syncRoundWithCards,
} from './roundEngine';

function makeCards(count: number): Flashcard[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `c${i + 1}`,
    question: `Question ${i + 1}`,
    createdAt: i + 1,
    choices: [{ id: `c${i + 1}-a`, text: `Answer ${i + 1}`, isCorrect: true }],
  }));
}

describe('roundEngine — Vaia 20-card round mechanics', () => {
  it('pulls at most 20 unmastered cards in oldest-first order', () => {
    const cards = makeCards(35);
    const round = createRound('set1', cards, [], 'oldest');

    expect(round.activeQueue).toHaveLength(ROUND_SIZE);
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue[0]).toEqual({ cardId: 'c1', status: 'unseen' });
    expect(round.activeQueue[19]).toEqual({ cardId: 'c20', status: 'unseen' });
  });

  it('pulls the next batch of unmastered cards for round 2', () => {
    const cards = makeCards(35);
    const mastered = cards.slice(0, 20).map((c) => c.id);
    const round2 = createRound('set1', cards, mastered, 'oldest');

    expect(round2.activeQueue).toHaveLength(15);
    expect(round2.activeQueue[0].cardId).toBe('c21');
    expect(round2.activeQueue[14].cardId).toBe('c35');
  });

  it('Bad marks card red and re-inserts 4 cards ahead (index 3 in remaining queue)', () => {
    const cards = makeCards(10);
    let round = createRound('set1', cards, [], 'oldest');

    // Rate c1 as Bad -> should appear at position 4 (index 3): [c2, c3, c4, c1(bad), c5...]
    round = applyRating(round, 'bad');
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue.slice(0, 5)).toEqual([
      { cardId: 'c2', status: 'unseen' },
      { cardId: 'c3', status: 'unseen' },
      { cardId: 'c4', status: 'unseen' },
      { cardId: 'c1', status: 'bad' },
      { cardId: 'c5', status: 'unseen' },
    ]);
  });

  it('Bad clamps to end when fewer than 4 cards remain', () => {
    const cards = makeCards(2);
    let round = createRound('set1', cards, [], 'oldest');

    round = applyRating(round, 'bad');
    expect(round.activeQueue).toEqual([
      { cardId: 'c2', status: 'unseen' },
      { cardId: 'c1', status: 'bad' },
    ]);
  });

  it('OK marks card orange and moves it to the end of activeQueue', () => {
    const cards = makeCards(5);
    let round = createRound('set1', cards, [], 'oldest');

    round = applyRating(round, 'ok');
    expect(round.activeQueue.map((i) => `${i.cardId}:${i.status}`)).toEqual([
      'c2:unseen',
      'c3:unseen',
      'c4:unseen',
      'c5:unseen',
      'c1:ok',
    ]);
  });

  it('Good requires 2 Good ratings to lock into bright-green lockedIds', () => {
    const cards = makeCards(3);
    let round = createRound('set1', cards, [], 'oldest');

    // 1st Good on c1 -> dark green ('good1') at end, NOT locked yet
    round = applyRating(round, 'good');
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue.map((i) => `${i.cardId}:${i.status}`)).toEqual([
      'c2:unseen',
      'c3:unseen',
      'c1:good1',
    ]);

    // 1st Good on c2 and c3
    round = applyRating(round, 'good');
    round = applyRating(round, 'good');
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue[0]).toEqual({ cardId: 'c1', status: 'good1' });

    // Sub-label should show lock card on 2nd Good
    expect(getRatingSubLabels(round).good).toBe('lock card');

    // 2nd Good on c1 -> LOCKED!
    round = applyRating(round, 'good');
    expect(round.lockedIds).toEqual(['c1']);
    expect(round.activeQueue.map((i) => `${i.cardId}:${i.status}`)).toEqual([
      'c2:good1',
      'c3:good1',
    ]);
  });

  it('completes a full 20-card round once every card receives 2 Good ratings', () => {
    const cards = makeCards(20);
    let round = createRound('set1', cards, [], 'oldest');

    // Pass 1: all 20 become good1 (dark green), 0 locked
    for (let i = 0; i < 20; i++) {
      round = applyRating(round, 'good');
    }
    expect(round.lockedIds).toHaveLength(0);
    expect(round.activeQueue).toHaveLength(20);
    expect(round.activeQueue.every((item) => item.status === 'good1')).toBe(
      true,
    );

    // Pass 2: all 20 lock into bright green
    for (let i = 0; i < 20; i++) {
      round = applyRating(round, 'good');
    }
    expect(round.lockedIds).toHaveLength(20);
    expect(round.activeQueue).toHaveLength(0);
  });

  it('overrides good1 back to ok or bad if user clicks ok or bad on second appearance', () => {
    const cards = makeCards(5);
    let round = createRound('set1', cards, [], 'oldest');

    // Rate all 5 cards good1 so c1 returns to the front as good1
    for (let i = 0; i < 5; i++) {
      round = applyRating(round, 'good');
    }
    expect(round.activeQueue[0]).toEqual({ cardId: 'c1', status: 'good1' });

    // Click OK on c1 -> must overwrite good1 to ok and move to end
    round = applyRating(round, 'ok');
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue[round.activeQueue.length - 1]).toEqual({
      cardId: 'c1',
      status: 'ok',
    });

    // Click Bad on c2 (currently good1) -> must overwrite good1 to bad and insert 4 cards ahead
    expect(round.activeQueue[0]).toEqual({ cardId: 'c2', status: 'good1' });
    round = applyRating(round, 'bad');
    expect(round.lockedIds).toEqual([]);
    expect(round.activeQueue[3]).toEqual({ cardId: 'c2', status: 'bad' });
  });

  it('handles single-card round gracefully for Bad, OK, 1st Good, and 2nd Good', () => {
    const cards = makeCards(1);
    let round = createRound('set1', cards, [], 'oldest');

    expect(getRatingSubLabels(round)).toEqual({
      bad: 'next card',
      ok: 'next card',
      good: 'next card',
    });

    round = applyRating(round, 'bad');
    expect(round.activeQueue).toEqual([{ cardId: 'c1', status: 'bad' }]);

    round = applyRating(round, 'ok');
    expect(round.activeQueue).toEqual([{ cardId: 'c1', status: 'ok' }]);

    round = applyRating(round, 'good');
    expect(round.activeQueue).toEqual([{ cardId: 'c1', status: 'good1' }]);
    expect(getRatingSubLabels(round).good).toBe('lock card');

    round = applyRating(round, 'good');
    expect(round.activeQueue).toEqual([]);
    expect(round.lockedIds).toEqual(['c1']);
  });

  it('supports switching sort order before and during a round', () => {
    const cards = makeCards(25);
    const round = createRound('set1', cards, [], 'oldest');
    const randomRound = changeRoundSortOrder(
      round,
      cards,
      [],
      'random',
      () => 0.42,
    );
    expect(randomRound.sortOrder).toBe('random');
    expect(randomRound.activeQueue).toHaveLength(20);
    expect(randomRound.activeQueue.map((i) => i.cardId)).not.toEqual(
      round.activeQueue.map((i) => i.cardId),
    );

    // Mid-round sort back to oldest preserves locked cards and statuses
    let progressed = applyRating(randomRound, 'bad');
    const restoredOldest = changeRoundSortOrder(
      progressed,
      cards,
      [],
      'oldest',
    );
    expect(restoredOldest.sortOrder).toBe('oldest');
    expect(
      restoredOldest.activeQueue.some((item) => item.status === 'bad'),
    ).toBe(true);
  });

  it('syncRoundWithCards safely removes deleted cards while preserving active progress', () => {
    const cards = makeCards(4);
    let round = createRound('set1', cards, [], 'oldest');
    round = applyRating(round, 'good'); // c1 -> good1

    const remainingCards = cards.filter((c) => c.id !== 'c2');
    const synced = syncRoundWithCards(round, remainingCards);
    expect(synced.activeQueue.map((i) => i.cardId)).toEqual(['c3', 'c4', 'c1']);
    expect(synced.activeQueue[2].status).toBe('good1');
  });

  it('validates playable cards for both Q&A and Multiple Choice', () => {
    expect(
      isCardPlayable({
        id: '1',
        question: 'Q?',
        createdAt: 1,
        choices: [{ id: 'a', text: 'A', isCorrect: true }],
      }),
    ).toBe(true);

    // MCQ with no correct answer selected is not playable
    expect(
      isCardPlayable({
        id: '2',
        question: 'Q?',
        createdAt: 2,
        choices: [
          { id: 'a', text: 'A', isCorrect: false },
          { id: 'b', text: 'B', isCorrect: false },
        ],
      }),
    ).toBe(false);

    // MCQ with at least 1 correct choice and non-empty texts is playable
    expect(
      isCardPlayable({
        id: '3',
        question: 'Q?',
        createdAt: 3,
        choices: [
          { id: 'a', text: 'A', isCorrect: true },
          { id: 'b', text: 'B', isCorrect: false },
        ],
      }),
    ).toBe(true);
  });

  it('randomizes MCQ choices across turns while preserving all options and correctness', () => {
    const original = [
      { id: 'a', text: 'Choice 1', isCorrect: false },
      { id: 'b', text: 'Choice 2', isCorrect: false },
      { id: 'c', text: 'Choice 3', isCorrect: true },
      { id: 'd', text: 'Choice 4', isCorrect: false },
    ];

    const seenOrders = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const shuffled = shuffleChoicesForTurn(original, seed * 104729);
      expect(shuffled).toHaveLength(4);
      expect(shuffled.find((c) => c.id === 'c')?.isCorrect).toBe(true);
      expect(shuffled.filter((c) => c.isCorrect)).toHaveLength(1);
      seenOrders.add(shuffled.map((c) => c.id).join(','));
    }

    // Across 25 different turn seeds, multiple distinct arrangements must appear
    expect(seenOrders.size).toBeGreaterThan(5);
    // Original array must not be mutated
    expect(original.map((c) => c.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});
