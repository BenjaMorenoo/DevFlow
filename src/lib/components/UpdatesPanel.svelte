<script>
  import { updates, addUpdate, addServerUpdate, removeUpdateById, setAllUpdates } from '../stores/updates';
  import pb from '../api/pb';
  import { Info, CheckCircle, AlertTriangle } from 'lucide-svelte';

  // Static notes (kept for release info)
  const notes = [
    { id: 1, title: 'Lanzamiento Beta', body: 'Primera versión pública de DevFlow. Reporta bugs en el canal #beta.', date: '2025-12-09' },
    { id: 2, title: 'Mejoras de UI', body: 'Sidebar responsive y animaciones añadidas.', date: '2025-12-09' },
    { id: 3, title: 'Proximamente', body: 'Invitaciones por email y permisos avanzados.', date: '2025-12-10' }
  ];

  let dynamic = [];
  const unsub = updates.subscribe(v => dynamic = v);

  // map type => { icon, classes }
  const TYPE_META = {
    info: { Icon: Info, classes: 'bg-indigo-50 text-indigo-700' },
    success: { Icon: CheckCircle, classes: 'bg-green-50 text-green-700' },
    warning: { Icon: AlertTriangle, classes: 'bg-yellow-50 text-yellow-700' }
  };

  // Try to load persisted updates from PocketBase and subscribe to realtime events
  async function loadServerUpdates() {
    try {
      const resp = await pb.collection('updates').getList(1, 200, { sort: '-created' });
      const items = resp.items || [];
      // Populate store with server items (if available)
      try {
        setAllUpdates(items);
      } catch (e) {
        // fallback: push each to store
        items.forEach(it => addUpdate({ title: it.title, body: it.body, type: it.type }));
      }
    } catch (e) {
      // collection may not exist or permissions blocked; ignore silently
      console.debug('No server updates available or permission blocked', e);
    }

    // subscribe to realtime events for updates collection
    try {
      pb.realtime.subscribe('collections:updates', (e) => {
        try {
          const rec = e.record || e.item || null;
          if (!rec) return;
          if (e.action === 'create') {
            try { addServerUpdate(rec); } catch(_) { addUpdate({ title: rec.title, body: rec.body, type: rec.type }); }
          } else if (e.action === 'delete') {
            try { removeUpdateById(rec.id); } catch(_) {}
          } else if (e.action === 'update') {
            try { addServerUpdate(rec); } catch(_) {}
          }
        } catch (inner) { console.warn('realtime update handling failed', inner); }
      });
    } catch (e) {
      console.debug('realtime subscribe for updates failed', e);
    }
  }

  loadServerUpdates();

  // Render simple markdown-like formatting: **bold**, __bold__, *italic* and newlines -> <br>
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderBody(text) {
    if (!text) return '';
    // escape first to avoid XSS
    let s = escapeHtml(text);
    // bold **text** or __text__
    s = s.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__(.*?)__/g, '<strong>$1</strong>');
    // italic *text* or _text_
    s = s.replace(/\*(.*?)\*/g, '<em>$1</em>');
    s = s.replace(/_(.*?)_/g, '<em>$1</em>');
    // convert newlines to <br>
    s = s.replace(/\r?\n/g, '<br/>');
    return s;
  }
</script>

<div class="space-y-4">
  <div class="p-4 bg-white rounded-lg shadow">
    <h3 class="text-lg font-semibold">Últimas novedades</h3>
    <p class="text-sm text-gray-500 mt-1">Mantente al día con las últimas actualizaciones del proyecto DevFlow.</p>
  </div>
  {#if dynamic && dynamic.length}
    {#each dynamic as u (u.id)}
      <article class="p-4 rounded-lg shadow-sm hover:shadow-md transition { (TYPE_META[u.type] || TYPE_META.info).classes }">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3">
            <svelte:component this={(TYPE_META[u.type] || TYPE_META.info).Icon} class="w-5 h-5 mt-1" />
            <div>
              <div class="flex items-baseline gap-2">
                <h4 class="font-medium">{u.title}</h4>
                {#if (u.author || (u.meta && u.meta.author))}
                  <div class="text-xs text-gray-600 ml-2">— {u.author || (u.meta && u.meta.author)}</div>
                {/if}
              </div>
              <p class="text-sm mt-1">{@html renderBody(u.body)}</p>
            </div>
          </div>
          <div class="text-xs text-gray-500">{new Date(u.date).toLocaleString()}</div>
        </div>
      </article>
    {/each}
  {/if}

  {#each notes as n (n.id)}
    <article class="p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition">
      <div class="flex items-center justify-between">
        <h4 class="font-medium">{n.title}</h4>
        <div class="text-xs text-gray-400">{n.date}</div>
      </div>
      <p class="text-sm text-gray-600 mt-2">{n.body}</p>
    </article>
  {/each}
</div>
