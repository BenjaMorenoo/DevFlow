<script>
  import { onMount, onDestroy } from 'svelte';
  import pb from '../api/pb';
  import Column from './Column.svelte';
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();
  export let boardId;

  let columns = [];
  let loading = true;
  let error = null;

  async function loadBoard() {
    loading = true;
    error = null;
    try {
      const colsResp = await pb.collection('columns').getList(1, 50, { filter: `board = \"${boardId}\"`, sort: 'position' });
      const cols = colsResp.items || [];
      // for each column, fetch its cards
      const enriched = [];
      for (const c of cols) {
          // request expand for assignedTo so cards include the user object when available
        const cardsResp = await pb.collection('cards').getList(1, 200, { filter: `column = \"${c.id}\"`, sort: 'position', expand: 'assignedTo' });
        // When expand is used PocketBase sets expanded relations under `expand` property on each record
          enriched.push({ ...c, cards: cardsResp.items || [] });
      }
      columns = enriched;
    } catch (e) {
      error = e;
    } finally {
      loading = false;
    }
  }

  let unsub = null;

  onMount(() => {
    loadBoard();
    // subscribe to realtime changes for cards and columns
    unsub = pb.realtime.subscribe('collections:cards', (e) => {
      // if the card belongs to a column of this board, refresh
      const rec = e.record || e.item || null;
      if (!rec) return;
      // check if card's column is in columns
      const colIds = new Set(columns.map((c) => c.id));
      if (colIds.has(rec.column)) {
        loadBoard();
      }
    });
    pb.realtime.subscribe('collections:columns', (e) => {
      const rec = e.record || e.item || null;
      if (!rec) return;
      if (rec.board === boardId) loadBoard();
    });
  });

  onDestroy(() => {
    if (unsub && typeof unsub.unsubscribe === 'function') unsub.unsubscribe();
    try { pb.realtime.unsubscribe(); } catch (e) {}
  });

  // handle drop events bubbled from Column components
  async function handleDrop(detail, toColumnId) {
    if (!detail || !detail.cardId) return;
    const { cardId, fromColumnId } = detail;
    if (fromColumnId === toColumnId) return; // no-op

    // find source and target columns
    const srcIdx = columns.findIndex(c => c.id === fromColumnId);
    const tgtIdx = columns.findIndex(c => c.id === toColumnId);
    if (srcIdx === -1 || tgtIdx === -1) return;

    // optimistically move card in UI
    const srcCol = columns[srcIdx];
    const tgtCol = columns[tgtIdx];
    const cardIdx = srcCol.cards.findIndex(cd => cd.id === cardId);
    if (cardIdx === -1) return;
    const [cardObj] = srcCol.cards.splice(cardIdx, 1);
    // append at end
    tgtCol.cards.push(cardObj);
    // update reactive columns to trigger UI update
    columns = [...columns];

    // compute new position (end)
    const newPos = (tgtCol.cards && tgtCol.cards.length) ? Math.max(...tgtCol.cards.map(c => c.position || 0)) + 1 : 0;

    try {
      await pb.collection('cards').update(cardId, { column: toColumnId, position: newPos });
    } catch (e) {
      console.error('Failed to move card on server, rolling back', e);
      // rollback optimistic move
      // remove from target
      const revertIdx = tgtCol.cards.findIndex(cd => cd.id === cardId);
      if (revertIdx !== -1) {
        const [revertCard] = tgtCol.cards.splice(revertIdx, 1);
        srcCol.cards.splice(cardIdx, 0, revertCard);
        columns = [...columns];
      }
      alert('No se pudo mover la tarjeta en el servidor. Revisa la consola.');
    }
  }
</script>

<style>
  /* ensure board fills and allows comfortable scrolling */
  .kanban-board { padding-bottom: 1rem; }
</style>

<div class="kanban-board flex gap-6 overflow-x-auto items-start pb-6">
  {#if loading}
    <div>Cargando tablero...</div>
  {:else if error}
    <div class="text-red-600">Error cargando tablero</div>
  {:else}
    {#each columns as col}
      <Column {col} on:edit={(e) => dispatch('edit', e.detail)} on:drop={(e) => handleDrop(e.detail, col.id)} />
    {/each}
  {/if}
</div>
 
