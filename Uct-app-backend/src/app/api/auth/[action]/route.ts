import { handleAuth } from '@/lib/auth';
import { withBackendKey } from '@/lib/api-errors';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120;
const handle = withBackendKey('/api/auth/*', handleAuth);
export { handle as GET, handle as HEAD, handle as POST,
  handle as PUT, handle as PATCH, handle as DELETE, handle as OPTIONS };
