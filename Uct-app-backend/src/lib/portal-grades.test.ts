import { expect, test } from 'bun:test';
import { gradeSections } from './portal-grades';

function section(number: number, grade = '-', empty = false) {
  return `<section><h2>Notas <span>Sección ${number}</span></h2>
    <table id="notas_parciales"><thead><tr><th>Descripcion</th><th>Fecha</th><th>Porcentaje</th><th>Nota</th><th>Tipo Evaluacion</th></tr></thead>
    <tbody>${empty ? '' : `<tr><td><center>Evaluación ficticia</center></td><td>21-08-2099</td><td>35,5%</td><td>${grade}</td><td>PRUEBA</td></tr>`}</tbody>
    <tfoot><tr><th>Descripcion</th><th>Fecha</th><th>Porcentaje</th><th>Nota</th><th>Tipo Evaluacion</th></tr></tfoot></table>
    <div class="accordion2"><div class="item2"><div class="heading2">Ver Docentes Sección ${number}</div><div class="contents2">
    <table><thead><tr><th>Nombre</th><th>Participación</th></tr></thead><tbody>${empty ? '' : '<tr><td>Docente de prueba</td><td>TITULAR</td></tr><tr><td>Otro docente ficticio</td><td>COLABORADOR</td></tr>'}</tbody></table>
    </div></div></div></section>`;
}

test('extracts partial grades and teachers for each section without confusing footers or scripts', () => {
  const result = gradeSections('<script>throw new Error("must never execute")</script>' + section(1) + section(2, '6,4 (*)'));
  expect(result).toHaveLength(2);
  expect(result[0]).toMatchObject({ section: '1', evaluations: [{ description: 'Evaluación ficticia', date: '21-08-2099', percentage: 35.5, grade: null, gradeText: '-', flagged: false, type: 'PRUEBA' }], teachers: [{ name: 'Docente de prueba', participation: 'TITULAR' }, { name: 'Otro docente ficticio', participation: 'COLABORADOR' }] });
  expect(result[1].evaluations).toHaveLength(1);
  expect(result[1].evaluations[0]).toMatchObject({ grade: 6.4, gradeText: '6,4 (*)', flagged: true });
  expect(gradeSections(section(1, '0'))[0].evaluations[0].grade).toBe(0);
});

test('accepts complete empty tables and preserves nonnumeric grade markers', () => {
  expect(gradeSections(section(1, '-', true))).toEqual([{ section: '1', evaluations: [], teachers: [] }]);
  expect(gradeSections(section(1, 'Pendiente'))[0].evaluations[0]).toMatchObject({ grade: null, gradeText: 'Pendiente' });
});

test('rejects login pages, truncated content, ambiguous sections and malformed rows', () => {
  for (const html of [
    '<form action="validareApiLdap.php"></form>',
    section(1).split('<div class="accordion2">')[0],
    section(1) + section(1),
    section(1).replace('Ver Docentes Sección 1', 'Ver Docentes Sección 2'),
    section(1).replace('<td>35,5%</td>', '<td>101</td>'),
    section(1).replace('<td>PRUEBA</td>', ''),
    section(1).replace('<th>Nota</th>', '<th>Otra columna</th>'),
  ]) expect(() => gradeSections(html)).toThrow('Invalid portal grades');
});
