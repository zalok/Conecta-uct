import assert from 'node:assert/strict';
import { canonicalStatusToEstado } from '@/hooks/use-appointments';

assert.equal(canonicalStatusToEstado('pending'), 'Pendiente');
assert.equal(canonicalStatusToEstado('confirmed'), 'Confirmada');
assert.equal(canonicalStatusToEstado('expired'), 'Sin respuesta');
