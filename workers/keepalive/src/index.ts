export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

const REQUIRED_SETTINGS = ["SUPABASE_URL", "SUPABASE_ANON_KEY"] as const;

function findMissingSetting(env: Env): string | undefined {
  return REQUIRED_SETTINGS.find((key) => !env[key]);
}

function buildKeepAliveUrl(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/groups?select=id&limit=1`;
}

async function pingSupabase(env: Env): Promise<void> {
  const missing = findMissingSetting(env);
  if (missing) throw new Error(`Keep-alive misconfigured: ${missing} is not set`);

  const response = await fetch(buildKeepAliveUrl(env.SUPABASE_URL), {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
    },
  });
  if (response.status !== 200) {
    throw new Error(`Keep-alive ping returned HTTP ${response.status}, expected 200`);
  }
}

export default {
  async scheduled(_controller, env): Promise<void> {
    try {
      await pingSupabase(env);
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Keep-alive ping failed");
      throw error;
    }
  },
} satisfies ExportedHandler<Env>;
