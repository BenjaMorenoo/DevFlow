<script>
  import Card from './Card.svelte';
  import { createEventDispatcher } from 'svelte';
  export let col;
  const dispatch = createEventDispatcher();
</script>

<div class="min-w-[300px] flex-none bg-gray-50 p-4 rounded-lg shadow-sm"
  role="list"
  aria-label={"Columna " + (col.title || col.id)}
  on:dragover|preventDefault={() => { /* enable drop */ }}
  on:drop={(e) => {
    try {
      const raw = e.dataTransfer.getData('text/plain');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const detail = { cardId: parsed.cardId, fromColumnId: parsed.fromColumn };
      dispatch('drop', detail);
    } catch (err) { console.warn('drop parse error', err); }
  }}
>
  <div class="flex items-center justify-between mb-3">
    <div class="font-semibold text-gray-700">{col.title}</div>
    <div class="text-xs text-gray-400">{col.cards?.length || 0}</div>
  </div>
  <div class="space-y-3 flex flex-col">
    {#each col.cards as card}
      <Card {card} on:edit={(e) => dispatch('edit', e.detail)} />
    {/each}
  </div>
</div>
