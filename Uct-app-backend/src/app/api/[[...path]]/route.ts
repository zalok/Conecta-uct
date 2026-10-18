import { apiError, withApiErrors } from '@/lib/api-errors';

export const dynamic = 'force-dynamic';

const notFound = withApiErrors('/api/*', (request) =>
  apiError(404, request, '/api/*'),
);

export { notFound as GET, notFound as HEAD, notFound as POST,
  notFound as PUT, notFound as PATCH, notFound as DELETE, notFound as OPTIONS };
