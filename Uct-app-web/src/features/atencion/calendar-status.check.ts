import { strict as assert } from 'node:assert';
import { canonicalStatusToEstado } from '@/hooks/use-appointments';

assert.equal(canonicalStatusToEstado('pending', 'gcal-api-1880478000'), 'Envío pendiente');
assert.equal(canonicalStatusToEstado('pending', 'gcal-api-1880478000', 'uctevent'), 'Pendiente en Google');
assert.equal(canonicalStatusToEstado('pending', 'gcal-previous', 'gcal-evt-previous'), 'Registrada localmente');
assert.equal(canonicalStatusToEstado('pending', 'blk-demo'), 'Registrada localmente');
assert.equal(canonicalStatusToEstado('confirmed', 'gcal-api-1880478000', 'uctevent'), 'Confirmada');
console.log('OK: estados de Atención docente');
