import { Cuota } from '@/types/cuota';

const HIDDEN_TD_ATTR = 'display:none';

const stripTags = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

function decodeEntities(text: string) {
  return text
    .replace(/&aacute;/g, 'á')
    .replace(/&eacute;/g, 'é')
    .replace(/&iacute;/g, 'í')
    .replace(/&oacute;/g, 'ó')
    .replace(/&uacute;/g, 'ú')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&Aacute;/g, 'Á')
    .replace(/&Eacute;/g, 'É')
    .replace(/&Iacute;/g, 'Í')
    .replace(/&Oacute;/g, 'Ó')
    .replace(/&Uacute;/g, 'Ú')
    .replace(/&Ntilde;/g, 'Ñ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function parseCuotasHtml(oView: string): Cuota[] {
  const rowMatches = oView.match(/<tr[\s\S]*?<\/tr>/g) ?? [];
  const cuotas: Cuota[] = [];

  for (const row of rowMatches) {
    const tdMatches = row.match(/<td([^>]*)>([\s\S]*?)<\/td>/g) ?? [];

    let id = 0;
    const cells: string[] = [];

    tdMatches.forEach((td) => {
      const attr = td.match(/^<td([^>]*)>/)?.[1] ?? '';
      const inner = td.replace(/^<td[^>]*>/, '').replace(/<\/td>$/, '');

      if (attr.includes(HIDDEN_TD_ATTR)) {
        const idMatch = inner.trim();
        if (idMatch) id = Number(idMatch);
        return;
      }

      if (inner.includes('<input')) return;

      cells.push(decodeEntities(stripTags(inner)));
    });

    if (cells.length < 11) continue;

    cuotas.push({
      id,
      carrera: cells[0],
      fechaVencimiento: cells[1],
      anio: cells[2],
      cuota: cells[3],
      montoCuota: cells[4],
      montoCobrar: cells[5],
      interes: cells[6],
      multa: cells[7],
      gastos: cells[8],
      pagos: cells[9],
      saldo: cells[10],
    });
  }

  return cuotas;
}
