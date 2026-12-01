import { proxyAppointmentRequest } from '@/lib/appointment-proxy';

export function GET(request: Request) {
  return proxyAppointmentRequest(request, '/api/atencion/google-slots');
}
