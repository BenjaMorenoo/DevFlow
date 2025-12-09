<script>
  import { createEventDispatcher } from 'svelte';
  import { auth } from '../stores/auth';
  import { createGroup } from '../api/groupService';

  let name = '';
  let description = '';
  let loading = false;
  let error = null;
  const dispatch = createEventDispatcher();

  let user = null;
  const unsub = auth.subscribe((v) => (user = v));

  async function onCreate(e) {
    e.preventDefault();
    error = null;
    if (!user) return (error = 'Debes iniciar sesión');
    loading = true;
    try {
      const res = await createGroup({ name, description }, user.id);
      dispatch('created', res);
      name = '';
      description = '';
    } catch (e) {
      error = e.message || String(e);
    } finally {
      loading = false;
    }
  }

  $: if (!user) unsub();
</script>

<form on:submit|preventDefault={onCreate} class="space-y-4">
  {#if error}
    <div class="text-red-600 text-sm">{error}</div>
  {/if}
  <div>
    <label for="group-name" class="block text-sm text-gray-700">Nombre del grupo</label>
    <input id="group-name" class="w-full mt-2 p-3 border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" bind:value={name} placeholder="Ej: Equipo Mobile" required />
  </div>
  <div>
    <label for="group-desc" class="block text-sm text-gray-700">Descripción (opcional)</label>
    <textarea id="group-desc" class="w-full mt-2 p-3 border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" rows="3" bind:value={description} placeholder="Breve descripción del propósito del grupo"></textarea>
  </div>
  <div class="flex items-center gap-3">
    <button class="bg-indigo-600 text-white px-4 py-2 rounded-md shadow" disabled={loading}>{loading ? 'Creando...' : 'Crear grupo'}</button>
    <button type="button" class="text-sm text-gray-500" on:click={() => { name=''; description=''; }}>Limpiar</button>
  </div>
</form>
