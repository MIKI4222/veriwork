import { TransactionHashVariant } from "genlayer-js/types";
import { milestones, type Submission, type Verification } from "./genlayer";

export type ReviewAttempt = {
  submission: Submission;
  verification: Verification | null;
};

export async function readReview(id: bigint) {
  const finalized = TransactionHashVariant.LATEST_FINAL;
  const milestone = await milestones.get(id, finalized);
  const count = Number(milestone.submission_count);
  const attempts = await Promise.all(Array.from({length: count}, async (_, index): Promise<ReviewAttempt> => {
    const attempt = index + 1;
    for (let retry = 0; retry < 2; retry++) {
      const submission = await milestones.submission(id, attempt, finalized);
      const runs = Number(submission.evaluation_runs);
      const verification = runs ? await milestones.verification(id, attempt, finalized) : null;
      if (Number(submission.attempt) === attempt && (!verification ||
        (Number(verification.attempt) === attempt && Number(verification.run) === runs))) {
        return {submission, verification};
      }
    }
    throw new Error("A validator review changed while loading. Refresh the on-chain history and try again.");
  }));
  return {milestone, attempts, readAt: new Date().toISOString()};
}

export function resolveAttempt(value: string | undefined, count: number) {
  if (!value || !/^[1-9]\d*$/.test(value)) return undefined;
  const attempt = Number(value);
  return attempt <= count ? attempt : undefined;
}

export function compareCriteria(criteria: string[], current: ReviewAttempt, baseline?: ReviewAttempt) {
  return criteria.map(criterion => {
    const result = current.verification?.criteria_results.find(row => row.criterion === criterion);
    const previous = baseline?.verification?.criteria_results.find(row => row.criterion === criterion);
    return {criterion, result, previous, changed: Boolean(result && previous && result.status !== previous.status)};
  });
}

export function evidenceLink(raw: string) {
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}
