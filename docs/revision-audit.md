# Revision audit milestone

Accepted project revision: [VeriWork, revision 1](https://portal.genlayer.foundation/builders/explorer/veriwork).
Source baseline: [`4a9e651`](https://github.com/MIKI4222/veriwork/commit/4a9e6516ae69d5cf76684a704d9c2717632d8961).

| Before | This milestone |
| --- | --- |
| The detail page displayed only the newest evidence and its report. | The audit retrieves every submission with the original evidence URLs, reviewer, timestamp, and latest verdict for the attempt. |
| Reviewers had to compare reports manually. | The comparison aligns findings by acceptance criterion and highlights changed statuses side by side. |
| Reviewers had to share a milestone and reconstruct the selection. | A direct URL holds both attempt numbers. The JSON export records the exact results shown, the chain ID, contract address, and read timestamp. |

## Reviewer checklist

1. Open the [live comparison for milestone #1](https://veriwork-two.vercel.app/milestone/1/review?attempt=2&compare=1). You can also reach it from the [workspace](https://veriwork-two.vercel.app/workspace) using **Revision audit** on the example-domain documentation review.
2. Confirm that attempt 1 is **REVISION_REQUIRED** and attempt 2 is **APPROVED**. The RFC citations criterion changed from FAIL to PASS, while the documentation usage criterion stayed PASS. The underlying Studio Dev transactions are [the original evaluation](https://explorer-studio-next.genlayer.com/tx/0x1ffa397a206fc58d2c5e644736a8aee53813812060754cc00edb3d2875ca5520) and [the revised evaluation](https://explorer-studio-next.genlayer.com/tx/0xe1ec12f6156139b1fcd5de6229c9f704e17bd0d271dbc79ba8b4534792f74b04).
3. Reload the comparison URL and verify that it restores the same selection. Download the JSON audit and check `source`, `attempt`, `comparison`, and `criteria`.
4. Open a milestone without a validator report to see how the audit distinguishes a pending report from a criterion marked UNCLEAR.

The audit uses the existing `get_milestone`, `get_submission`, and `get_verification` views of Milestone Judge with the SDK's `latest-final` state selector. The contract returns the latest finalized validator run for each attempt. Links continue to resolve to current finalized chain data. The downloaded JSON is a point-in-time copy of the records read by the browser.

Run `npm run lint` and `npm run build` locally. Compare the baseline and the new revision with `git diff 4a9e651 -- contracts src/lib/config.ts` to verify the deployed contract sources and address configuration.
