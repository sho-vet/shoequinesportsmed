/* ==========================================================================
   Conexión con Supabase (compartida por todas las páginas del portal)
   La "publishable key" está hecha para ir en el navegador: lo que protege los
   datos son las reglas RLS del schema.sql. NUNCA pongas aquí la secret /
   service_role key.
   ========================================================================== */
const SUPABASE_URL = 'https://eqjucarqjjhwxikrkllq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_H-6qRLBCf_OdLhuXqpcYtA_7AgUFTxm';

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* URL absoluta de otra página del sitio (sirve igual en GitHub Pages y en local) */
window.pageUrl = (file) => new URL(file, window.location.href).href;

/* Muestra un mensaje debajo de un formulario */
window.showStatus = (el, text, type) => {
  el.className = 'form-status' + (type ? ' ' + type : '');
  el.textContent = text;
};

/* Traduce los errores más comunes de Supabase */
window.authErrorEs = (error) => {
  const m = (error && error.message || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada (y la carpeta de spam).';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ya existe una cuenta con ese correo. Intenta iniciar sesión.';
  if (m.includes('password should be') || m.includes('weak')) return 'La contraseña es muy débil. Usa al menos 8 caracteres.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return 'El correo no es válido.';
  return 'Algo salió mal. Intenta de nuevo en unos minutos.';
};
