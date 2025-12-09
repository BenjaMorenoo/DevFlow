<script>
  import GroupCreate from './GroupCreate.svelte';
  import GroupsList from './GroupsList.svelte';
  import GroupView from './GroupView.svelte';
  import { fly, fade } from 'svelte/transition';

  let refreshKey = 0;
  let selectedGroupId = null;

  function refreshed(ev) {
    if (ev?.detail?.group) {
      // open newly created group
      selectedGroupId = ev.detail.group.id;
    }
    refreshKey += 1;
  }

  function onOpen(ev) {
    selectedGroupId = ev.detail.groupId;
  }

  function closeGroup() {
    selectedGroupId = null;
  }
</script>

<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {#if !selectedGroupId}
    <aside class="lg:col-span-1 bg-white p-4 rounded-lg shadow">
      <h3 class="font-medium mb-3">Crear grupo</h3>
      <GroupCreate on:created={refreshed} />
    </aside>

    <main class="lg:col-span-2">
      <div class="bg-white p-4 rounded-lg shadow">
        <h3 class="font-medium mb-3">Tus grupos</h3>
        <GroupsList {refreshKey} on:open={onOpen} />
      </div>
    </main>
  {:else}
    <section class="lg:col-span-3">
      <div class="bg-white p-4 rounded-lg shadow">
        <div class="flex items-center justify-between mb-4">
          <div class="font-medium">Detalle del grupo</div>
          <div><button class="text-sm text-gray-600" on:click={closeGroup}>Volver</button></div>
        </div>
        <div in:fly={{ x: 200, duration: 300 }} out:fade>
          <GroupView groupId={selectedGroupId} />
        </div>
      </div>
    </section>
  {/if}
</div>
