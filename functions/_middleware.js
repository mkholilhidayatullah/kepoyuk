/* Blokir berkas internal agar tidak ter-serve ke publik (ASM, 12 Des 2026).
 * supabase/ = SQL skema, *.md = catatan integrasi internal. */
export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  if (pathname.startsWith('/supabase/') || pathname.endsWith('.md')) {
    return new Response('Tidak ditemukan.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return context.next();
}
