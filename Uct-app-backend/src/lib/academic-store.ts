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
    async mallaPrerequisites() {
      const { data, count, error } = await client.from('prerrequisitos_malla')
        .select('asig_codigo,asig_codigo_prerrec,men_codigo', { count: 'exact' })
        .eq('carr_codigo', 154).eq('plan_codigo', 3).eq('prea_vigente', 'S');
      if (error || !data?.length || data.length !== count) throw new Error('Prerequisites unavailable');
      return data;
    },
    async accountByEmail(email: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_accounts').select(fields).eq('email', email).maybeSingle();
      if (error) throw new Error('Storage unavailable');
      return data as Account | null;
    },
    async save(subject: string, email: string, snapshot: AcademicSnapshot, existing: Account | null): Promise<Account> {
      const row = { email, snapshot, synced_at: new Date().toISOString() };
      if (existing) {
        const { error } = await client.from('portal_accounts').update(row).eq('id', existing.id).eq('portal_subject', subject);
        if (error) throw new Error('Storage unavailable');
      } else {
        // A racing first login must not replace an account UUID or complete snapshot.
        const { error } = await client.from('portal_accounts').upsert({ portal_subject: subject, ...row }, { onConflict: 'portal_subject', ignoreDuplicates: true });
        if (error) throw new Error('Storage unavailable');
      }
      const saved = await account(subject);
      if (!saved) throw new Error('Storage unavailable');
      return saved;
    },
    async session(hash: string): Promise<Account | null> {
      const { data, error } = await client.from('portal_sessions').select(`account:portal_accounts(${fields})`)
        .eq('token_hash', hash).gt('expires_at', new Date().toISOString()).maybeSingle();
      if (error) throw new Error('Storage unavailable');
      return (data?.account as unknown as Account | null) ?? null;
    },
    async createSession(accountId: string, hash: string, expires: string) {
      const { error } = await client.from('portal_sessions').insert({ account_id: accountId, token_hash: hash, expires_at: expires });
      if (error) throw new Error('Storage unavailable');
    },
    async revoke(hash: string) {
      const { error } = await client.from('portal_sessions').delete().eq('token_hash', hash);
      if (error) throw new Error('Storage unavailable');
    },
  };
}
