import axios from "axios";

export async function sendDiscordMessage(message) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    throw new Error("DISCORD_WEBHOOK_URL is missing");
  }

  await axios.post(
    webhookUrl,
    { content: message },
    { timeout: 5000 },
  );
}

// Sends a message to an arbitrary webhook URL, e.g. one of the
// channel-specific DISCORD_*_WEBHOOK_URL env vars.
export async function sendDiscordMessageTo(webhookUrl, message) {
  if (!webhookUrl) {
    throw new Error("Discord webhook URL is missing");
  }

  await axios.post(
    webhookUrl,
    { content: message },
    { timeout: 5000 },
  );
}
