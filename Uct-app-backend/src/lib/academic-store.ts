import { createClient } from '@supabase/supabase-js';
import type { AcademicSnapshot } from './portal';
export type Account = { id: string; portal_subject: string; email: string; snapshot: AcademicSnapshot; synced_at: string };
export type BackendConfig = { origin: string; supabaseUrl: string; secret: string };
export function backendConfig(env: Record<string, string | undefined> = process.env): BackendConfig | null {
  try {
    const origin = new URL(env.AUTH_ORIGIN ?? '');
    const supabase = new URL(env.SUPABASE_URL ?? '');
    const secret = env.SUPABASE_SECRET_KEY?.trim();
    for (const url of [origin, supabase]) {
      if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    }
    return secret ? { origin: origin.origin, supabaseUrl: supabase.origin, secret } : null;
  } catch { return null; }
}
// Server-only client: these tables grant no direct anon/authenticated access.
export function academicStore(config: BackendConfig) {
  const client = createClient(config.supabaseUrl, config.secret, {
    db: { schema: 'synthetic' },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) })) as typeof fetch },
  });
  const fields = 'id,portal_subject,email,snapshot,synced_at';
  async function account(subject: string): Promise<Account | null> {
    const { data, error } = await client.from('portal_accounts').select(fields).eq('portal_subject', subject).maybeSingle();
    if (error) throw new Error('Storage unavailable');
    return data as Account | null;
  }
  return {
    account,
    async accountByEmail(email: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_accounts').select(fields).eq('email', email).maybeSingle();
      if (error) throw new Error('Storage unavailable');
      return data as Account | null;
    },
    async save(subject: string, email: string, snapshot: AcademicSnapshot, existing: Account | null): Promise<Account> {
      const saved = await account(subject);
      if (!saved) throw new Error('Storage unavailable');
      return saved;
    },
    async session(hash: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_sessions').select(`account_id, account:portal_accounts(${fields})`)
        .eq('token_hash', hash).gt('expires_at', new Date().toISOString()).maybeSingle();
      if (!error && data?.account) return data.account as unknown as Account;
      if (error && error.code === 'PGRST201') {
        const { data: direct, error: directError } = await client.from('portal_sessions').select('account_id')
          .eq('token_hash', hash).gt('expires_at', new Date().toISOString()).maybeSingle();
        if (directError) throw new Error('Storage unavailable');
        return direct?.account_id ? account(direct.account_id) : null;
      }
      if (error) throw new Error('Storage unavailable');
      return (data?.account as unknown as Account | null) ?? (data?.account_id ? await account(data.account_id) : null);
    },
    async createSession(accountId: string, hash: string, expires: string) {
      const { error } = await client.from('portal_sessions').insert({ account_id: accountId, token_hash: hash, expires_at: expires });
      if (error) throw new Error('Storage unavailable');
    },
    async revoke(hash: string) {
      const { error } = await client.from('portal_sessions').delete().eq('token_hash', hash);
      if (error) throw new Error('Storage unavailable');
    },
    async campusBuildings() {
      const { data, error } = await client
        .from('campus_buildings')
        .select('building_id,campus_name,name,short_code,latitude,longitude,description,sector')
        .order('building_id', { ascending: true });
      if (error) throw new Error('Storage unavailable');
      return data ?? [];
    },
    async campusRooms() {
      const { data, error } = await client
        .from('campus_rooms')
        .select('room_code,building_id,floor,name,room_type,capacity,has_map')
        .order('room_code', { ascending: true });
      if (error) throw new Error('Storage unavailable');
      return data ?? [];
    },
  };
}
