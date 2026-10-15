import { apiError, withApiErrors } from '@/lib/api-errors';

export const dynamic = 'force-dynamic';

export const GET = withApiErrors('/api/health', () =>
  Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } }),
);

export const HEAD = withApiErrors('/api/health', () =>
  new Response(null, { headers: { 'Cache-Control': 'no-store' } }),
);

const notAllowed = withApiErrors('/api/health', (request) =>
  apiError(405, request, '/api/health', 'GET, HEAD'),
);

export { notAllowed as POST, notAllowed as PUT, notAllowed as PATCH,
  notAllowed as DELETE, notAllowed as OPTIONS };
