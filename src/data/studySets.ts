import type { StudySet } from '../types';
import { INFO_ASSURANCE_STUDY_SET } from './infoAssuranceSet';
import { ITSM_STUDY_SET } from './itsmSet';

/**
 * Static Study Sets committed in the repository (extracted verbatim from PDFs).
 *
 * CRITICAL PDF EXTRACTION RULE:
 * - Every question and choice must be copied 100% verbatim from the source PDF
 *   (never paraphrase, rewrite, or alter wording or punctuation).
 * - Set `isCorrect: true` strictly on the choice highlighted in the source PDF.
 * - Never invent or guess answers.
 */
export const STATIC_STUDY_SETS: StudySet[] = [
  ITSM_STUDY_SET,
  INFO_ASSURANCE_STUDY_SET,
];
