// De dónde salen los datos: de los mismos archivos que la actualización automática ya publica.
// Aquí no se guarda ninguna cifra: se leen la portada y cada tablero tal como están en el repositorio.
export const texto = async ruta => {
  const r = await fetch(ruta, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.text();
};
const limpio = s => String(s || '').replace(/\s+/g, ' ').trim();
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// «25‑dic» o «25‑dic‑2026» → 2026-12-25. Sin año, es el de la publicación, o el anterior si el mes aún no ha llegado.
function fecha(s, ref) {
  const m = String(s || '').match(/(\d{1,2})[\u2011\-\s]([a-z]{3})(?:[\u2011\-\s](\d{4}))?/i);
  if (!m) return '';
  const mes = MESES.indexOf(m[2].toLowerCase());
  if (mes < 0) return '';
  let anio = m[3] ? +m[3] : ref ? +ref.slice(0, 4) : new Date().getFullYear();
  if (!m[3] && ref && mes + 1 > +ref.slice(5, 7)) anio--;
  return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
}

// La portada publicada (index.html): fecha de publicación, cifras, tableros con su fase, corte e indicadores, y las preguntas de ejemplo.
export async function portada() {
  const doc = new DOMParser().parseFromString(await texto('index.html'), 'text/html');
  const chip = [...doc.querySelectorAll('.hdr .chip')].map(c => limpio(c.textContent)).find(t => /publicado/i.test(t)) || '';
  const publicado = fecha(chip), pubTexto = chip.replace(/publicado\s*/i, '');
  const tableros = [...doc.querySelectorAll('a.card[href]')].map((a, i) => {
    const ttl = a.querySelector('.ttl'), small = ttl ? ttl.querySelector('small') : null;
    const partes = limpio(small ? small.textContent : '').split(' · ');
    const corte = partes.find(p => /^corte\b/i.test(p)), act = partes.find(p => /^act\./i.test(p));
    const etapa = a.closest('.stage'), cab = etapa ? etapa.querySelector('.sh b') : null;
    const fase = cab ? limpio(cab.textContent).replace(/^\d+\s*·\s*/, '') : 'Integrado', orden = cab ? parseInt(cab.textContent, 10) || 0 : 0;
    return {
      id: 't' + i, href: a.getAttribute('href'), nombre: limpio(ttl ? ttl.childNodes[0].textContent : a.textContent), fase, orden,
      ambito: partes.filter(p => p !== corte && p !== act).join(' · '),
      corte: fecha(corte, publicado), actualizado: fecha(act, publicado),
      descripcion: limpio(a.querySelector('.desc') ? a.querySelector('.desc').textContent : ''),
      indicadores: [...a.querySelectorAll('.tag')].map(t => limpio(t.textContent)).filter(t => !/^corte\b/i.test(t)),
    };
  });
  const cifras = [...doc.querySelectorAll('.stat')].map(s => ({ valor: limpio(s.querySelector('.v').textContent), nombre: limpio(s.querySelector('.l').textContent), nota: limpio(s.querySelector('.s').textContent) })).filter(c => c.valor);
  const ejemplos = [...doc.querySelectorAll('.ask-ex')].map(b => limpio(b.textContent));
  return { publicado, pubTexto, tableros, cifras, ejemplos };
}

// Los datos de un tablero están en una línea de su página: `const NOMBRE = {...};`
export const constante = (html, nombre) => {
  const m = html.match(new RegExp('^\\s*(?:const|var|let) ' + nombre + ' = (.*?);?\\s*$', 'm'));
  if (!m) throw new Error(`No se encontró ${nombre}`);
  return JSON.parse(m[1]);
};
export const json = async ruta => JSON.parse(await texto(ruta));

export const fechaCorta = iso => iso ? `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}` : '—';
export const mesCorto = ym => `${MESES[+ym.slice(5, 7) - 1]} ${ym.slice(2, 4)}`;
