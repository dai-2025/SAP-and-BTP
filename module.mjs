import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import service from "./service.mjs";

export default appRoot("sasa", ({ provision }) => {
  // The values the SAP keep-alive monitor needs to restart stopped apps and
  // to notify about restarts arrive as platform variables, set on the project.
  const email = provision(variable.secret({ name: "EMAIL" })); // SAP (Cloud Foundry) login email the monitor uses to restart stopped apps.
  const password = provision(variable.secret({ name: "PASSWORD" })); // SAP (Cloud Foundry) login password the monitor uses to restart stopped apps.
  const chatId = provision(variable.secret({ name: "CHAT_ID" })); // Telegram chat id for offline-restart notifications.
  const botToken = provision(variable.secret({ name: "BOT_TOKEN" })); // Telegram bot token for offline-restart notifications.

  provision(service, { input: { email, password, chatId, botToken } });
});
