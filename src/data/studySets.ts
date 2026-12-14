import type { StudySet } from '../types';

/**
 * Static Study Sets committed in the repository (e.g. extracted verbatim from PDFs).
 *
 * CRITICAL PDF EXTRACTION RULE:
 * - Every question and choice must be copied 100% verbatim from the source PDF
 *   (never paraphrase, rewrite, or alter wording or punctuation).
 * - Set `isCorrect: true` strictly on the choice highlighted in the source PDF.
 * - Never invent or guess answers.
 *
 * Example structure for adding a PDF-extracted Study Set:
 * {
 *   id: 'itsm-prelims',
 *   title: 'ITSM Prelims',
 *   createdAt: 1700000000000,
 *   isStatic: true,
 *   cards: [
 *     {
 *       id: 'itsm-q1',
 *       question: '1. It is a cloud-based ITSM software with change management tracking and self-generating knowledge base features.',
 *       createdAt: 1,
 *       choices: [
 *         { id: 'itsm-q1-a', text: 'Zabbix', isCorrect: false },
 *         { id: 'itsm-q1-b', text: 'Zendesk Suite', isCorrect: false },
 *         { id: 'itsm-q1-c', text: 'SolarWinds Service Desk', isCorrect: true },
 *         { id: 'itsm-q1-d', text: 'SolarWinds Web Help Desk', isCorrect: false },
 *       ],
 *     },
 *   ],
 * }
 */
export const STATIC_STUDY_SETS: StudySet[] = [];
