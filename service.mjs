import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";
import { type } from "arktype";
import { secretString } from "@prisma/composer/arktype";

// The input schema mirrors the environment variables the Cloudflare Worker
// read: EMAIL and PASSWORD (required) and the optional Telegram pair.
const input = type({
  email: secretString(),
  password: secretString(),
  chatId: secretString().optional(),
  botToken: secretString().optional(),
});

export default compute({
  name: "keep",
  deps: {},
  // Deployed as its source: `server.js` is the entry the platform boots and
  // the packages it imports are traced and staged (`dependencies: 'external'`).
  build: node({
    module: import.meta.url,
    entry: "./server.js",
    dependencies: "external",
  }),
  input,
});
