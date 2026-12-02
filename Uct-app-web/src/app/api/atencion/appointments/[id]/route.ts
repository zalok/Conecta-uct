import { NextResponse } from 'next/server';
import {
  isValidAppointmentUuid,
  proxyAppointmentRequest,
} from '@/lib/appointment-proxy';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidAppointmentUuid(id)) {
    return NextResponse.json(
      {
        error: {
          code: 'REQUEST_FAILED',
          message: 'No se pudo completar la solicitud.',
        },
      },
      { status: 400 }
    );
  }
  return proxyAppointmentRequest(
    request,
    `/api/atencion/appointments/${encodeURIComponent(id)}`
  );
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidAppointmentUuid(id)) {
    return NextResponse.json(
      {
        error: {
          code: 'REQUEST_FAILED',
          message: 'No se pudo completar la solicitud.',
        },
      },
      { status: 400 }
    );
  }
  return proxyAppointmentRequest(
    request,
    `/api/atencion/appointments/${encodeURIComponent(id)}`
  );
}
