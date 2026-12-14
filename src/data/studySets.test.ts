import { describe, expect, it } from 'vitest';
import { isCardPlayable } from '../utils/roundEngine';
import { STATIC_STUDY_SETS } from './studySets';

describe('STATIC_STUDY_SETS — ITSM verbatim integrity', () => {
  it('contains the ITSM study set with all 107 cards in exact PDF order', () => {
    const itsm = STATIC_STUDY_SETS.find((s) => s.title === 'ITSM');
    expect(itsm).toBeDefined();
    expect(itsm?.cards).toHaveLength(107);

    const ids = new Set<string>();
    itsm?.cards.forEach((card, idx) => {
      expect(ids.has(card.id)).toBe(false);
      ids.add(card.id);
      expect(card.createdAt).toBe(idx + 1);
      expect(isCardPlayable(card)).toBe(true);
      expect(card.choices).toHaveLength(4);
      expect(card.choices.filter((c) => c.isCorrect)).toHaveLength(1);
    });

    // Section 1: ITSM_Reviewer (1–35)
    expect(itsm?.cards[0].question).toBe(
      '1. It is a cloud-based ITSM software with change management tracking and self-generating knowledge base features.',
    );
    expect(itsm?.cards[0].choices.find((c) => c.isCorrect)?.text).toBe(
      'SolarWinds Service Desk',
    );
    expect(itsm?.cards[34].question).toBe(
      '35. Which of the following statements is NOT a characteristic of a service desk?',
    );
    expect(itsm?.cards[34].choices.find((c) => c.isCorrect)?.text).toBe(
      'It is task-oriented.',
    );

    // Section 2: ITSM-Reviewer-Midterm (36–70)
    expect(itsm?.cards[35].question).toBe(
      '1. This ITSM security KPI charts the number of security measures that have been implemented.',
    );
    expect(itsm?.cards[35].choices.find((c) => c.isCorrect)?.text).toBe(
      'KPI 1',
    );
    expect(itsm?.cards[69].question).toBe(
      '35. Which of the following best strengthens the ITIL principle of focusing on value?',
    );
    expect(itsm?.cards[69].choices.find((c) => c.isCorrect)?.text).toBe(
      'Determining what the customers want precisely.',
    );

    // Section 3: ITSM-PREFINALS (71–107, including OLD 16 & 24)
    expect(itsm?.cards[70].question).toBe(
      '1. It is considered a product for external customers of an IT service.',
    );
    expect(itsm?.cards[70].choices.find((c) => c.isCorrect)?.text).toBe(
      'Customizable Webpage Design Palette',
    );
    expect(itsm?.cards[104].question).toBe(
      '35. Which of the following situations best exemplifies IT consulting and implementation?',
    );
    expect(itsm?.cards[104].choices.find((c) => c.isCorrect)?.text).toBe(
      "Accenture offering cloud strategy and design to maximize a company's cloud investment.",
    );
    expect(itsm?.cards[105].question).toBe(
      '16. Which of the following statements best describes service teams?',
    );
    expect(itsm?.cards[105].choices.find((c) => c.isCorrect)?.text).toBe(
      'They oversee advice and execution during a service change.',
    );
    expect(itsm?.cards[106].question).toBe(
      '24. Which of the following best shows the influence of service culture on how employees feel about their jobs?',
    );
    expect(itsm?.cards[106].choices.find((c) => c.isCorrect)?.text).toBe(
      'More than 90% of Lazada employees recommend the company as a fantastic workplace.',
    );
  });

  it('contains the INFOASSURANCE study set with all 70 cards in exact PDF order', () => {
    const infoSet = STATIC_STUDY_SETS.find((s) => s.title === 'INFOASSURANCE');
    expect(infoSet).toBeDefined();
    expect(infoSet?.cards).toHaveLength(70);

    const ids = new Set<string>();
    infoSet?.cards.forEach((card, idx) => {
      expect(ids.has(card.id)).toBe(false);
      ids.add(card.id);
      expect(card.createdAt).toBe(idx + 1);
      expect(isCardPlayable(card)).toBe(true);
      expect(card.choices).toHaveLength(4);
      expect(card.choices.filter((c) => c.isCorrect)).toHaveLength(1);
    });

    // Section 1: INFO-LAST SY (1–35)
    expect(infoSet?.cards[0].question).toBe(
      '1. It is a type of insider who is uneducated on the latest potential security threats or bypasses general security procedures to achieve workplace efficiency.',
    );
    expect(infoSet?.cards[0].choices.find((c) => c.isCorrect)?.text).toBe(
      'Negligent Insider',
    );
    expect(infoSet?.cards[34].question).toBe(
      '35. An intruder connects a laptop to an available switch port to gain network access. Which of the following is the first step in their sniffing approach?',
    );
    expect(infoSet?.cards[34].choices.find((c) => c.isCorrect)?.text).toBe(
      'Discover the appropriate switch to access the network and connect a system or laptop',
    );

    // Section 2: INFO SEC PREFINALS (36–70)
    expect(infoSet?.cards[35].question).toBe(
      '1. It is the NIST cloud actor that manages and integrates cloud services for consumers.',
    );
    expect(infoSet?.cards[35].choices.find((c) => c.isCorrect)?.text).toBe(
      'Cloud Broker',
    );
    expect(infoSet?.cards[69].question).toBe(
      '35. Security logs reveal unauthorized access to corporate cloud dashboards due to a cloud hopper attack. Which of the following is the MOST effective immediate measure to secure authentication?',
    );
    expect(infoSet?.cards[69].choices.find((c) => c.isCorrect)?.text).toBe(
      'Network perimeter security',
    );
  });
});
