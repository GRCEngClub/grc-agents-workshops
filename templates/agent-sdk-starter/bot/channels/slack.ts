import { slackChannel } from "@grok/agent-sdk/channels/slack";

/**
 * Optional Slack channel. Mint with:
 * `npx agent-sdk slack create --dir templates/agent-sdk-starter --name "GRC Starter Agent"`
 */
export default slackChannel({
  envPrefix: "GRC_STARTER",
  toolApprovals: true,
  suggestedPromptsTitle: "GRC Starter",
  suggestedPrompts: [
    {
      title: "Confidential review request",
      message:
        "Requester: platform@example.com\nData Sensitivity: Confidential\nSummary: New SaaS tool exporting customer invoice PDFs over an API.",
    },
    {
      title: "Public fast-track request",
      message:
        "Requester: marketing@example.com\nData Sensitivity: Public\nSummary: RSS feed widget for our public engineering blog.",
    },
  ],
});
