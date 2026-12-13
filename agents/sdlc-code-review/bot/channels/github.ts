import { defaultGitHubAuth, githubChannel } from "@grok/agent-sdk/channels/github";

/**
 * GitHub PR channel for SDLC code review.
 *
 * Run locally with Cursor events (no public webhook URL required):
 *   npx agent-sdk serve --dir agents/sdlc-code-review --cursor-events --repo owner/repo
 *
 * Permissions stay scoped to pr-write (comments only; never merges or pushes).
 */
export default githubChannel({
  botName: "sdlc-code-review",
  cursorAccount: true,
  onPullRequest: (ctx, pr) => {
    if (pr.action !== "opened" && pr.action !== "synchronize") {
      return null;
    }
    return { auth: defaultGitHubAuth(ctx) };
  },
});
