import "server-only";

import { parseServerEnv } from "./schema";

/** Server-only environment. Importing this from a Client Component fails the build. */
export const serverEnv = parseServerEnv(process.env);
