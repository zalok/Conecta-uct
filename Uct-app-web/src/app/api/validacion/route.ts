import { proxyAppointmentRequest } from '@/lib/appointment-proxy';

export async function GET(request: Request) {
  return proxyAppointmentRequest(request, '/api/validacion');
}

export async function POST(request: Request) {
  return proxyAppointmentRequest(request, '/api/validacion');
}
