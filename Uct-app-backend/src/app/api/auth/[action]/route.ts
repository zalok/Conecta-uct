import { handleAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120;
export { handleAuth as GET, handleAuth as HEAD, handleAuth as POST,
  handleAuth as PUT, handleAuth as PATCH, handleAuth as DELETE, handleAuth as OPTIONS };
