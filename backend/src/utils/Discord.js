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
