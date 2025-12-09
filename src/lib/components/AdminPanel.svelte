<script>
  import { onMount } from 'svelte';
  import pb from '../api/pb';
  import { updates, addUpdate } from '../stores/updates';
  import { auth } from '../stores/auth';

  let user = null;
  const unsub = auth.subscribe(v => user = v);

  let title = '';
  let body = '';
  let type = 'info';
  let loading = false;
  let serverUpdates = [];
  let error = null;

  async function loadServerUpdates() {
    loading = true; error = null;
    try {
      const resp = await pb.collection('updates').getList(1, 50, { sort: '-created' });
      serverUpdates = resp.items || [];
    } catch (e) {
      // collection might not exist or permissions blocked — show empty
      serverUpdates = [];
      console.warn('Failed to load updates from PocketBase', e);
    } finally { loading = false; }
  }

  async function createUpdate() {
    if (!title) return alert('Título obligatorio');
    // First try to persist to PocketBase collection `updates` if available
    try {
      const payload = { title, body, type };
      // mark author as Equipo DevFlow for published server updates
      payload.author = 'Equipo DevFlow';
      const created = await pb.collection('updates').create(payload);
      // push into local store and server list
      addUpdate({ title: created.title, body: created.body, type: created.type, meta: { author: created.author || 'Equipo DevFlow' } });
      serverUpdates = [created, ...serverUpdates];
      title = ''; body = '';
      alert('Novedad publicada');
    } catch (e) {
      console.warn('Could not persist update to server, adding locally', e);
      // fallback: add locally to store so users see it immediately
      addUpdate({ title, body, type, meta: { author: 'Equipo DevFlow' } });
      title = ''; body = '';
      alert('Novedad añadida localmente (no persistida en servidor)');
    }
  }

  async function deleteServerUpdate(id) {
    try {
      await pb.collection('updates').delete(id);
      serverUpdates = serverUpdates.filter(u => u.id !== id);
      addUpdate({ title: 'Novedad eliminada', body: `Se eliminó la novedad ${id}` });
    } catch (e) {
      console.error('Failed to delete update', e);
      alert('No se pudo eliminar la novedad. Revisa la consola.');
    }
  }

  onMount(() => {
    loadServerUpdates();
    return () => unsub();
  });
</script>

<div class="p-6 bg-white rounded-lg shadow">
  <h2 class="text-lg font-semibold mb-3">Panel Admin — Novedades</h2>
  {#if !user}
    <div class="text-gray-600">Inicia sesión para gestionar novedades.</div>
  {:else}
    <div class="space-y-4">
      <div class="p-4 border rounded">
        <label class="block text-sm font-medium">Título</label>
        <input class="mt-1 p-2 border rounded w-full" bind:value={title} />
        <label class="block text-sm font-medium mt-2">Mensaje</label>
        <textarea class="mt-1 p-2 border rounded w-full" rows="4" bind:value={body}></textarea>
        <div class="flex items-center gap-3 mt-2">
          <select bind:value={type} class="p-2 border rounded">
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
          </select>
          <button class="px-3 py-2 bg-indigo-600 text-white rounded" on:click={createUpdate}>Publicar</button>
        </div>
      </div>

      <div>
        <h3 class="font-medium mb-2">Novedades en servidor</h3>
        {#if loading}
          <div>Cargando...</div>
        {:else if serverUpdates.length === 0}
          <div class="text-sm text-gray-500">No hay novedades en el servidor o no tienes permisos para verlas.</div>
        {:else}
          <ul class="space-y-2">
            {#each serverUpdates as s}
              <li class="p-2 border rounded flex items-start justify-between">
                <div>
                  <div class="font-medium">{s.title}</div>
                  <div class="text-sm text-gray-600">{s.body}</div>
                  <div class="text-xs text-gray-400">{s.created}</div>
                </div>
                <div class="flex flex-col gap-2">
                  <button class="px-2 py-1 text-sm bg-red-50 text-red-600 rounded" on:click={() => deleteServerUpdate(s.id)}>Eliminar</button>
                </div>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  {/if}
</div>
