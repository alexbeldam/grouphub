import { createEndpoint, readFunctionEnv } from "../_shared/endpoint.ts";
import { createServiceClient } from "../_shared/service-client.ts";
import { createGetInviteHandler } from "./handler.ts";
import { createInviteStore } from "./store.ts";

const readSecret = (name: string): string | undefined => Deno.env.get(name);

Deno.serve(
  createEndpoint({
    env: readFunctionEnv(readSecret),
    fetch,
    handle: createGetInviteHandler(createInviteStore(createServiceClient(readSecret))),
  }),
);
