<script>
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import pb from '../api/pb';
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  export let refreshKey = 0;
    export let user = null;

  let groups = [];
  let loading = false;
  let error = null;

  async function load() {
      const currentUser = user || (pb.authStore && pb.authStore.model ? pb.authStore.model : null);
      if (!currentUser) return (loading = false);
    loading = true;
    error = null;
    try {
        const resp = await pb.collection('memberships').getList(1, 100, { filter: `user = "${currentUser.id}"` });
      const items = resp.items || [];
      const fetched = [];
      for (const m of items) {
        try {
            // m.group may be a single id or an array depending on relation config
            const groupId = Array.isArray(m.group) ? m.group[0] : m.group;
            if (!groupId) continue;
            const g = await pb.collection('groups').getOne(groupId);
          fetched.push({ group: g, role: m.role });
        } catch (e) {
          console.warn('Failed group fetch', e);
        }
      }
      groups = fetched;
    } catch (e) {
      error = e;
    } finally {
      loading = false;
    }
  }

  $: if (refreshKey) load();

  onMount(load);

  function dispatchOpen(groupId) {
    dispatch('open', { groupId });
  }
</script>

{#if loading}
  <div class="py-6">Cargando grupos...</div>
{:else if error}
  <div class="text-red-600 py-6">Error cargando grupos</div>
{:else}
  {#if groups.length === 0}
    <div class="text-gray-500 py-6">Aún no perteneces a ningún grupo.</div>
  {:else}
    <ul class="space-y-3">
      {#each groups as item}
        <li class="p-4 bg-white rounded-lg shadow-sm flex items-center justify-between hover:shadow-md transition" in:fade={{ duration: 200 }}>
          <div>
            <div class="font-medium text-gray-800">{item.group.name}</div>
            <div class="text-sm text-gray-500">Rol: {item.role}</div>
          </div>
          <div class="flex items-center gap-2">
            <button class="text-sm text-indigo-600 px-3 py-1 rounded hover:bg-indigo-50 transition transform hover:scale-105 active:scale-95" on:click={() => dispatchOpen(item.group.id)}>Abrir</button>
            <button class="text-sm text-gray-500 px-2 py-1 rounded hover:bg-gray-100 transition">Miembros</button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
{/if}
