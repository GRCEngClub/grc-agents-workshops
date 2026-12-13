import { slackChannel } from "@grok/agent-sdk/channels/slack";

/**
 * Optional Slack surface. Mint the app with
 * `agent-sdk slack create --dir agents/questionnaire --name "Questionnaire Agent"`
 * and the channel reads QUESTIONNAIRE_SLACK_BOT_TOKEN / QUESTIONNAIRE_SLACK_APP_TOKEN.
 * Without tokens the channel idles and the playground still works.
 *
 * `toolApprovals: true` renders Approve / Deny cards in the thread when
 * `record_blessed_answer` parks on `needsApproval`.
 */
export default slackChannel({
  envPrefix: "QUESTIONNAIRE",
  toolApprovals: true,
  suggestedPromptsTitle: "Ask the questionnaire agent",
  suggestedPrompts: [
    {
      title: "Answer a row",
      message: "Questionnaire row: Is customer data encrypted at rest?",
    },
    {
      title: "A no answer",
      message: "Questionnaire row: Are you FedRAMP authorized?",
    },
    {
      title: "Batch",
      message:
        "Answer these rows:\n1. Do you support SSO?\n2. What is your breach notification timeline?\n3. Do you offer customer-managed encryption keys?\n4. Do you run a bug bounty?",
    },
  ],
});
