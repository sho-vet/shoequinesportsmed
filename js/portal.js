/* ==========================================================================
   Funciones compartidas del portal (portal.html y caballo.html)
   Requiere js/supabase.js cargado antes.
   ========================================================================== */

window.escapar = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

/* Exige sesión: si no hay, manda al login. Devuelve { session, perfil, esVet } */
window.requireSession = async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    window.location.href = 'acceso-propietarios.html';
    return null;
  }
  const { data: perfil } = await sb
    .from('profiles')
    .select('id, username, nombre_completo, telefono, email, role, pais, fecha_nacimiento, ocupacion, foto_path')
    .eq('id', session.user.id)
    .single();
  return { session, perfil: perfil || {}, esVet: !!perfil && perfil.role === 'veterinario' };
};

window.logout = async () => {
  await sb.auth.signOut();
  window.location.href = 'acceso-propietarios.html?salio=1';
};

/* ---------- Países ---------- */

const CODIGOS_PAISES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');

/* Países donde más trabaja el Dr. Santiago: salen primero en la lista */
const PAISES_FRECUENTES = ['CO', 'PE', 'EC', 'US', 'GT', 'PA', 'CR', 'SV', 'HN', 'NI', 'MX', 'AR', 'ES'];

const nombrePais = (() => {
  let dn = null;
  try { dn = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (e) { /* navegador viejo */ }
  return (codigo) => (dn ? dn.of(codigo) : codigo);
})();

window.PAISES = CODIGOS_PAISES
  .map((c) => ({ codigo: c, nombre: nombrePais(c) }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

/* <option>s para un <select> de país. Guarda el nombre en español. */
window.opcionesPaises = (seleccionado = '') => {
  const frecuentes = PAISES_FRECUENTES.map((c) => nombrePais(c));
  const opt = (n) => `<option value="${escapar(n)}"${n === seleccionado ? ' selected' : ''}>${escapar(n)}</option>`;
  // Si había un país escrito a mano que no está en la lista, se conserva
  const todos = PAISES.map((p) => p.nombre);
  const extra = seleccionado && !todos.includes(seleccionado) ? opt(seleccionado) : '';
  return `<option value="">Elige un país…</option>${extra}
    <optgroup label="Frecuentes">${frecuentes.map(opt).join('')}</optgroup>
    <optgroup label="Todos los países">${todos.map(opt).join('')}</optgroup>`;
};

/* Pone el valor en un <select> de país, agregándolo si no existía */
window.ponerPais = (select, valor) => {
  if (!select) return;
  select.innerHTML = opcionesPaises(valor || '');
  select.value = valor || '';
};

/* ---------- Formulario de caballo (agregar / editar) ---------- */

const DISCIPLINAS = ['Salto', 'Adiestramiento', 'Paso peruano', 'Endurance', 'Polo', 'Carreras', 'Recreación'];
const SEXOS = ['Macho entero', 'Castrado', 'Yegua'];

/* opciones: { conPropietario: bool, propietarios: [{id, nombre_completo, email}] } */
window.horseFormFields = (opciones = {}) => `
  ${opciones.conPropietario ? `
  <div class="field">
    <label for="h-owner">Propietario</label>
    <select id="h-owner" name="owner_id" required>
      <option value="">Elige un propietario…</option>
      ${(opciones.propietarios || []).map((p) =>
        `<option value="${escapar(p.id)}">${escapar(p.nombre_completo || p.email || 'Sin nombre')}${p.email ? ' · ' + escapar(p.email) : ''}</option>`
      ).join('')}
    </select>
  </div>` : ''}
  <div class="field">
    <label for="h-nombre">Nombre del caballo</label>
    <input id="h-nombre" name="nombre" type="text" required />
  </div>
  <div class="field-row">
    <div class="field">
      <label for="h-raza">Raza</label>
      <input id="h-raza" name="raza" type="text" required />
    </div>
    <div class="field">
      <label for="h-sexo">Sexo</label>
      <select id="h-sexo" name="sexo" required>
        <option value="">Elige…</option>
        ${SEXOS.map((s) => `<option>${s}</option>`).join('')}
      </select>
    </div>
  </div>
  <div class="field-row">
    <div class="field">
      <label for="h-nacimiento">Fecha de nacimiento</label>
      <input id="h-nacimiento" name="fecha_nacimiento" type="date" required />
    </div>
    <div class="field">
      <label for="h-peso">Peso en kg</label>
      <input id="h-peso" name="peso_kg" type="number" min="1" max="1500" step="0.1" required />
    </div>
  </div>
  <div class="field">
    <label for="h-disciplina">Disciplina</label>
    <input id="h-disciplina" name="disciplina" type="text" list="h-disciplinas" placeholder="Escribe o elige una" required />
    <datalist id="h-disciplinas">
      ${DISCIPLINAS.map((d) => `<option value="${d}"></option>`).join('')}
    </datalist>
  </div>
  <div class="field-row">
    <div class="field">
      <label for="h-pais">País donde está el caballo</label>
      <select id="h-pais" name="pais" required>${opcionesPaises()}</select>
    </div>
    <div class="field">
      <label for="h-ciudad">Ciudad donde está el caballo</label>
      <input id="h-ciudad" name="ciudad" type="text" required />
    </div>
  </div>
  <div class="field">
    <label for="h-club">Club, caballeriza o finca donde está</label>
    <input id="h-club" name="club" type="text" required />
  </div>
  <div class="field">
    <label for="h-prepagada">¿Tiene prepagada?</label>
    <select id="h-prepagada" name="prepagada">
      <option value="false">No</option>
      <option value="true">Sí</option>
    </select>
  </div>
  <div class="field">
    <label for="h-foto">Foto (opcional)</label>
    <input id="h-foto" name="foto" type="file" accept="image/jpeg,image/png,image/webp" />
    <p class="field-hint">JPG o PNG. Si ya tiene foto y eliges otra, se reemplaza.</p>
  </div>
  <div class="field">
    <label for="h-notas">Notas (opcional)</label>
    <textarea id="h-notas" name="notas" rows="3" placeholder="Antecedentes, lesiones previas, medicamentos actuales…"></textarea>
  </div>`;

const CAMPOS_CABALLO = ['nombre', 'raza', 'sexo', 'fecha_nacimiento', 'peso_kg', 'disciplina', 'club', 'ciudad', 'pais', 'prepagada', 'notas'];

window.readHorseForm = (form) => {
  const datos = {};
  CAMPOS_CABALLO.forEach((campo) => {
    const el = form.elements[campo];
    if (!el) return;
    const v = el.value.trim();
    if (campo === 'prepagada') datos[campo] = v === 'true';
    else if (campo === 'peso_kg') datos[campo] = v === '' ? null : parseFloat(v);
    else datos[campo] = v === '' ? null : v;
  });
  if (form.elements.owner_id) datos.owner_id = form.elements.owner_id.value;
  return datos;
};

window.fillHorseForm = (form, caballo) => {
  CAMPOS_CABALLO.forEach((campo) => {
    const el = form.elements[campo];
    if (!el) return;
    if (campo === 'prepagada') el.value = caballo.prepagada ? 'true' : 'false';
    else if (campo === 'pais') ponerPais(el, caballo.pais);
    else el.value = caballo[campo] ?? '';
  });
  if (form.elements.owner_id && caballo.owner_id) form.elements.owner_id.value = caballo.owner_id;
};

/* Direcciones legibles: caballo.html?c=relampago · perfil.html?u=val.hernandez */
window.enlaceCaballo = (c) =>
  c.slug ? 'caballo.html?c=' + encodeURIComponent(c.slug) : 'caballo.html?id=' + encodeURIComponent(c.id);
window.enlacePerfil = (p) =>
  p.username ? 'perfil.html?u=' + encodeURIComponent(p.username) : 'perfil.html?id=' + encodeURIComponent(p.id);

/* Tarjeta de caballo para las listas. fotos = { path: urlFirmada } */
window.horseCard = (c, dueño, fotos = {}) => {
  const edad = edadTexto(c);
  const foto = c.foto_url && fotos[c.foto_url];
  return `
  <a class="card horse-card" href="${enlaceCaballo(c)}">
    ${foto ? `<img class="horse-photo" src="${escapar(foto)}" alt="" loading="lazy" />` : ''}
    <div class="horse-title">
      <h3>${escapar(c.nombre)}</h3>
      ${c.prepagada ? '<span class="badge-pill">Prepagada</span>' : ''}
    </div>
    ${dueño ? `<p class="horse-owner">${escapar(dueño)}</p>` : ''}
    <dl>
      ${c.disciplina ? `<dt>Disciplina</dt><dd>${escapar(c.disciplina)}</dd>` : ''}
      ${c.raza ? `<dt>Raza</dt><dd>${escapar(c.raza)}</dd>` : ''}
      ${edad ? `<dt>Edad</dt><dd>${escapar(edad)}</dd>` : ''}
      ${c.club ? `<dt>Club</dt><dd>${escapar(c.club)}</dd>` : ''}
      ${(c.ciudad || c.pais) ? `<dt>Ubicación</dt><dd>${escapar([c.ciudad, c.pais].filter(Boolean).join(', '))}</dd>` : ''}
    </dl>
    <span class="horse-more">Ver ficha →</span>
  </a>`;
};

/* ---------- Fechas ---------- */

window.fechaBonita = (iso) => {
  if (!iso) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
};

/* "8 años" a partir de la fecha de nacimiento (o la edad vieja si no hay fecha) */
window.edadTexto = (c) => {
  if (c.fecha_nacimiento) {
    const [a, m, d] = c.fecha_nacimiento.split('-').map(Number);
    const hoy = new Date();
    let años = hoy.getFullYear() - a;
    if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) años--;
    if (años < 1) {
      const meses = (hoy.getFullYear() - a) * 12 + (hoy.getMonth() + 1 - m) - (hoy.getDate() < d ? 1 : 0);
      return Math.max(meses, 0) + (meses === 1 ? ' mes' : ' meses');
    }
    return años + (años === 1 ? ' año' : ' años');
  }
  return c.edad != null ? c.edad + ' años' : '';
};

/* ---------- Fotos (bucket privado "fotos") ---------- */

/* Achica la imagen a máx. 1200 px y la convierte a JPG antes de subirla */
window.prepararFoto = (file) => new Promise((resolve, reject) => {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const max = 1200;
    const escala = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('foto'))), 'image/jpeg', 0.85);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('foto')); };
  img.src = url;
});

/* Sube la foto y devuelve la ruta guardada */
window.subirFoto = async (file, ruta) => {
  const blob = await prepararFoto(file);
  const { error } = await sb.storage.from('fotos').upload(ruta, blob, {
    upsert: true,
    contentType: 'image/jpeg',
    cacheControl: '60'
  });
  if (error) throw error;
  return ruta;
};

/* Enlaces temporales (1 hora) para mostrar fotos privadas: { ruta: url } */
window.urlsFotos = async (rutas) => {
  const unicas = [...new Set(rutas.filter(Boolean))];
  if (!unicas.length) return {};
  const { data, error } = await sb.storage.from('fotos').createSignedUrls(unicas, 3600);
  if (error || !data) return {};
  const mapa = {};
  data.forEach((x) => { if (x.signedUrl) mapa[x.path] = x.signedUrl; });
  return mapa;
};

/* Errores de la base de datos en español */
window.dbErrorEs = (error) => {
  const m = (error && error.message || '').toLowerCase();
  if (m.includes('row-level security') || m.includes('permission')) return 'No tienes permiso para hacer este cambio.';
  if (m.includes('rol solo')) return 'El rol solo se puede cambiar desde Supabase.';
  if (m.includes('correo de acceso')) return 'El correo de acceso no se puede cambiar desde aquí.';
  if (m.includes('foto')) return 'No pudimos leer esa foto. Prueba con un JPG o PNG.';
  if (m.includes('payload too large') || m.includes('exceeded')) return 'La foto es muy pesada. Prueba con una más liviana.';
  if (m.includes('fetch') || m.includes('network')) return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  return 'No se pudo guardar. Intenta de nuevo.';
};
