/* Aviso diário (tarefa 263). O push chega sem conteúdo: o texto vem da sessão
   da própria pessoa. Sem sessão ou sem rede, aparece a frase geral. */
const GERAL = {
  titulo: 'Seu dia já está pronto',
  corpo: 'Abra a iLyra para ver a leitura de hoje.',
};
async function lerMensagem() {
  try {
    const r = await fetch('/api/aviso-diario/mensagem', {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return GERAL;
    const m = await r.json();
    return typeof m.titulo === 'string' && typeof m.corpo === 'string'
      ? m
      : GERAL;
  } catch {
    return GERAL;
  }
}
self.addEventListener('push', (event) => {
  event.waitUntil(
    lerMensagem().then((m) =>
      self.registration.showNotification(m.titulo, {
        body: m.corpo,
        icon: '/icones/lyra-192.png',
        lang: 'pt-BR',
        tag: 'aviso-diario',
      })
    )
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/'));
});
