import { expect, test } from 'bun:test';
import { attendanceTables, courseOptions, loginSubject, programDetails, registrations, studentDetails } from './portal';

const subject = '12345678';
const registration = '2099000001';
const fullName = 'Estudiante de Prueba';
const personalInfo = '<table><tr><td data-th="Rut">12345678-5</td></tr></table>';
const overview = `<table><tr><td data-th="Rut">12.345.678-5</td><td data-th="Nombre">${fullName}</td></tr></table><select id="carr"><option value="0">Elegir</option><option value="${registration}">Carrera de prueba</option></select>`;
const career = `<table><tr><td>100</td><td>Ingeniería de prueba</td><td>3</td><td>2099</td><td>${registration}</td><td>REGULAR</td></tr></table>`;
const success = `<title>Redireccionando</title><body>RUT: ${subject}</body>`;
const attendance = '<table id="asistencia"><thead><tr><th>Fecha</th><th>Asistencia</th></tr></thead><tbody><tr><td>01/04/2099</td><td>Presente</td></tr></tbody></table>';
function options(semester: number) {
  return `<select id="carr" data-registro="${registration}" data-semestre="${semester}"><option value="0">Elegir</option>${semester === 1 ? '<option value="INFO0001">INFO0001 : Curso de prueba</option>' : ''}</select>`;
}
test('parsers enforce portal identity, registration, semester and complete attendance tables', () => {
  expect(loginSubject(success)).toBe(subject);
  expect(() => loginSubject('<title>Login</title><body>RUT: 12345678</body>')).toThrow();
  expect(registrations(overview, subject)).toEqual([registration]);
  expect(registrations(overview.replace('id="carr"', 'id="otra_carrera"') + '<select><option value="2099">Año</option></select>', subject)).toEqual([registration]);
  expect(() => registrations(overview + `<select><option value="2099000002">Otra selección ambigua</option></select>`, subject)).toThrow();
  expect(() => registrations(overview, '87654321')).toThrow();
  expect(programDetails(career, registration).code).toBe('100');
  expect(() => programDetails(career, '2099000002')).toThrow();
  expect(courseOptions(options(1), registration, 1)).toEqual([{ code: 'INFO0001', name: 'Curso de prueba' }]);
  expect(courseOptions(options(2), registration, 2)).toEqual([]);
  expect(() => courseOptions('<html>Login</html>', registration, 1)).toThrow();
  expect(() => courseOptions(options(1), registration, 2)).toThrow();
  expect(attendanceTables(attendance)[0].rows).toEqual([['01/04/2099', 'Presente']]);
  expect(attendanceTables(attendance.replace(/<tr><td>.*?<\/tr>/, ''))[0].rows).toEqual([]);
  expect(() => attendanceTables('<html>Not authenticated</html>')).toThrow();
});

test('student names come from the identity-verified portal page and preserve normalized text', () => {
  expect(studentDetails(overview, subject, personalInfo)).toEqual({ rut: '12345678-5', fullName });
  expect(studentDetails(overview.replace(fullName, '  Estudiante\n de   Prueba  '), subject, personalInfo).fullName).toBe(fullName);
  expect(studentDetails(overview.replace('12.345.678-5', subject), subject, personalInfo).rut).toBe('12345678-5');
  expect(studentDetails(overview, subject, personalInfo.replace('12345678-5', '12.345.678-k')).rut).toBe('12345678-K');
  for (const info of [personalInfo.replace('12345678-5', subject), personalInfo.replace('12345678-5', '87654321-K'), '<html>Login</html>']) {
    expect(() => studentDetails(overview, subject, info)).toThrow();
  }
  for (const page of [overview.replace(fullName, ''), overview.replace('12.345.678-5', '87.654.321-K'), overview.replace('</tr>', '<td data-th="Nombre">Otro nombre</td></tr>'), overview.replace(fullName, 'x'.repeat(301))]) {
    expect(() => studentDetails(page, subject, personalInfo)).toThrow();
  }
});
