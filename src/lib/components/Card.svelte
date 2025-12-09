<script>
  import { onMount, createEventDispatcher } from 'svelte';
  import pb from '../api/pb';
  export let card;

  const dispatch = createEventDispatcher();
  let assignedUserName = null;
  let latestLoadReq = 0;

  async function loadAssignedUser() {
    assignedUserName = null;
    if (!card) return;
    const a = card.assignedTo;
    if (!a) return;
    // Normalize possible shapes:
    // - string: userId
    // - array: [userId] or [userObject]
    // - object: userObject
    let userId = null;
    // prefer expanded relation if PocketBase returned it under `expand`
    if (card?.expand && card.expand.assignedTo) {
      const ex = card.expand.assignedTo;
      const first = Array.isArray(ex) ? ex[0] : ex;
      assignedUserName = first?.name || first?.username || first?.email || first?.id || null;
      return;
    }

    if (typeof a === 'string') {
      userId = a;
    } else if (Array.isArray(a)) {
      const first = a[0];
      if (!first) return;
      if (typeof first === 'string') userId = first;
      else if (typeof first === 'object') {
        // already expanded relation object
        assignedUserName = first.name || first.username || first.email || first.id || null;
        return;
      }
    } else if (typeof a === 'object') {
      // single object
      assignedUserName = a.name || a.username || a.email || a.id || null;
      return;
    }

    if (!userId) return;

    const reqId = ++latestLoadReq;
    try {
      const u = await pb.collection('users').getOne(userId);
      // if a newer request started, ignore this result
      if (reqId !== latestLoadReq) return;
      assignedUserName = u.name || u.username || u.email || u.id || null;
    } catch (e) {
      const isCancel = e?.status === 0 || (e?.name === 'AbortError') || (typeof e?.message === 'string' && e.message.toLowerCase().includes('autocancel'));
      if (!isCancel) console.warn('Failed to fetch assigned user', e);
      assignedUserName = null;
    }
  }

  // Run when `card` changes. Avoid onMount duplicate call to prevent double requests.
  $: if (card) loadAssignedUser();

  function openEdit() {
    dispatch('edit', card);
  }
</script>

<button type="button" draggable="true" class="w-full p-3 bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition cursor-pointer text-left" on:click={openEdit}
  on:dragstart={(e) => {
    try {
      const fromColumn = Array.isArray(card.column) ? card.column[0] : card.column;
      e.dataTransfer.setData('text/plain', JSON.stringify({ cardId: card.id, fromColumn }));
      e.dataTransfer.effectAllowed = 'move';
    } catch (err) {
      console.warn('dragstart error', err);
    }
  }}
>
  <div class="font-medium text-gray-800 mb-1">{card.title}</div>
  {#if card.description}
    <div class="text-sm text-gray-600 mb-2">{card.description}</div>
  {/if}
  <div class="flex items-center justify-between text-xs text-gray-500">
    <div>{#if assignedUserName}Asignado: {assignedUserName}{:else}{#if card.assignedTo}Asignado: {card.assignedTo}{/if}{/if}</div>
    <div>{card.createdAt ? new Date(card.createdAt).toLocaleDateString() : ''}</div>
  </div>
  {#if card.tags}
    <div class="mt-2 flex gap-1">{#each card.tags as t}<span class="text-xs px-2 py-1 bg-indigo-50 text-indigo-700 rounded">{t}</span>{/each}</div>
  {/if}
</button>
