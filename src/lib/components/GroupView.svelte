<script>
  import { onMount } from 'svelte';
  import { fly, scale, fade } from 'svelte/transition';
  import pb from '../api/pb';
  import KanbanBoard from './KanbanBoard.svelte';
  import { addUpdate } from '../stores/updates';
  export let groupId;

  let group = null;
  let board = null;
  let columns = [];
  let loading = true;
  let error = null;

  let showCreateCard = false;
  let showPermissions = false;
  let showInvites = false;
  let copied = false;

  let newCard = { title: '', description: '', assignedTo: '', tags: '' };
  let members = [];
  let memberships = [];
  let currentUserRole = null;
  let invites = [];
  let inviteEmail = '';
  let editingCard = null;

  async function load() {
    loading = true;
    error = null;
    try {
      group = await pb.collection('groups').getOne(groupId);
      const b = await pb.collection('boards').getList(1, 1, { filter: `group = \"${groupId}\"`, sort: 'created' });
      board = b.items && b.items[0] ? b.items[0] : null;
      if (board) {
        const colsResp = await pb.collection('columns').getList(1, 50, { filter: `board = \"${board.id}\"`, sort: 'position' });
        columns = colsResp.items || [];
        // Load group memberships and related users
          try {
          // Request memberships with the user relation expanded when possible to avoid extra requests
          const memResp = await pb.collection('memberships').getList(1, 200, { filter: `group = \"${groupId}\"`, expand: 'user' });
          const mems = memResp.items || [];
          console.debug('memberships response', memResp);
          const fetchedMembers = [];
          for (const m of mems) {
            // Memberships may include the user relation in different shapes depending on how the request
            // was made (expanded relation, embedded object, single id string, or array with id).
            // Handle all cases robustly to avoid false "usuario eliminado" when the user exists.
            let userObj = null;
            // 1) If PocketBase returned an expanded relation
            if (m.expand && m.expand.user) {
              userObj = m.expand.user;
            }
            // 2) If the membership stores the user as an object already
            else if (m.user && typeof m.user === 'object' && m.user.id) {
              userObj = m.user;
            }
            // 3) If the membership stores the user as an array of ids (relation-multi)
            else if (Array.isArray(m.user) && m.user.length) {
              const uid = m.user[0];
              try {
                userObj = await pb.collection('users').getOne(uid);
              } catch (e) {
                const status = e?.data?.status || e?.response?.status || e?.status || null;
                if (status === 404) {
                  userObj = { id: uid, name: '(usuario eliminado)' };
                } else {
                  console.warn('Failed to fetch member user', e);
                }
              }
            }
            // 4) If the membership stores the user as a single id string
            else if (m.user && typeof m.user === 'string') {
              try {
                userObj = await pb.collection('users').getOne(m.user);
              } catch (e) {
                const status = e?.data?.status || e?.response?.status || e?.status || null;
                if (status === 404) {
                  userObj = { id: m.user, name: '(usuario eliminado)' };
                } else {
                  console.warn('Failed to fetch member user', e);
                }
              }
            }

            // Normalize and always push a membership entry. If we couldn't resolve the user,
            // include a placeholder object but keep the original user id for debugging.
            let userId = null;
            if (Array.isArray(m.user) && m.user.length) userId = m.user[0];
            else if (typeof m.user === 'string') userId = m.user;
            else if (m.expand && m.expand.user && (m.expand.user.id || m.expand.user._id)) userId = m.expand.user.id || m.expand.user._id;
            // Build a fallback user object when missing
            const fallbackUser = userObj ? userObj : (userId ? { id: userId, name: '(usuario eliminado)' } : { id: null, name: '(usuario desconocido)' });
            fetchedMembers.push({ membershipId: m.id, user: fallbackUser, role: m.role, userId });
            // Debug info per membership
            console.debug('membership', { id: m.id, rawUser: m.user, expanded: m.expand?.user, resolved: fallbackUser });
          }
          members = fetchedMembers;
          memberships = mems;
          // load invitations for this group
          try {
            const invResp = await pb.collection('invitations').getList(1, 200, { filter: `group = \"${groupId}\"`, sort: '-created' });
            invites = invResp.items || [];
          } catch (ie) {
            console.warn('Failed to load invitations', ie);
            invites = [];
          }
          // set current user's role in this group
          const meId = pb.authStore.model?.id;
          const me = members.find((x) => x.user?.id === meId);
          currentUserRole = me ? me.role : null;
        } catch (e) {
          console.warn('Failed to load memberships', e);
        }
      }
    } catch (e) {
      error = e;
    } finally {
      loading = false;
    }
  }

  async function updateMemberRole(membershipId, newRole) {
    try {
      await pb.collection('memberships').update(membershipId, { role: newRole });
      // update local copy
      members = members.map((m) => m.membershipId === membershipId ? { ...m, role: newRole } : m);
      // refresh currentUserRole if needed
      const meId = pb.authStore.model?.id;
      const me = members.find((x) => x.user?.id === meId);
      currentUserRole = me ? me.role : currentUserRole;
      // dashboard update
      try { addUpdate({ title: 'Rol actualizado', body: `Miembro ${membershipId} ahora tiene rol ${newRole} en ${group?.name || ''}` }); } catch(e){}
    } catch (e) {
      console.error('Failed to update membership role', e);
      alert('No se pudo actualizar el rol. Revisa la consola.');
    }
  }

  async function removeMember(membershipId) {
    try {
      await pb.collection('memberships').delete(membershipId);
      members = members.filter((m) => m.membershipId !== membershipId);
      try { addUpdate({ title: 'Miembro eliminado', body: `Se eliminó el miembro ${membershipId} de ${group?.name || ''}` }); } catch(e){}
    } catch (e) {
      console.error('Failed to remove membership', e);
      alert('No se pudo quitar el miembro. Revisa la consola.');
    }
  }

  // Invitations
  function makeCode(len = 8) {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  async function createInvite() {
    // only owner/admin can create invites
    if (!['owner','admin'].includes(currentUserRole)) return alert('No tienes permisos para crear invitaciones');
    // NOTE: don't attempt admin-only collection schema fetch here — it requires admin privileges
    try {
      const currentUser = pb.authStore.model;
      // Prefer using the group's auto-generated inviteCode if available
      const code = group?.inviteCode || makeCode(10);

      // If the email corresponds to an existing user, link targetUser
      let targetUserId = null;
      if (inviteEmail && inviteEmail.trim()) {
        try {
          const uresp = await pb.collection('users').getList(1, 1, { filter: `email = \"${inviteEmail}\"` });
          if (uresp.items && uresp.items.length) targetUserId = uresp.items[0].id;
        } catch (ue) {
          console.warn('Failed to lookup user by email for invite', ue);
        }
      }

      const payload = {
        group: groupId,
        inviteCode: code,
        email: inviteEmail || '',
        used: false,
        status: 'pending'
      };
      if (currentUser && currentUser.id) payload.invitedBy = currentUser.id;
      if (targetUserId) payload.targetUser = targetUserId;

      const created = await pb.collection('invitations').create(payload);
      invites = [created, ...invites];
      inviteEmail = '';
      // push update for dashboard
      try { addUpdate({ title: 'Invitación creada', body: `Invitación para ${created.email || created.inviteCode} en ${group.name}` }); } catch(e){}
    } catch (e) {
      console.error('Failed to create invite', e);
      try {
        console.error('invite error.data:', e.data || e.response || null);
        const serverMsg = e.data?.message || e.response?.message || null;
        const validation = e.data?.data || e.response?.data || null;
        if (serverMsg) alert(`Error: ${serverMsg}`);
        else if (validation) alert(`Error de validación: ${JSON.stringify(validation)}`);
        else alert('No se pudo crear la invitación. Revisa la consola.');
      } catch (inner) {
        alert('No se pudo crear la invitación. Revisa la consola.');
      }
    }
  }

  async function revokeInvite(invId) {
    if (!['owner','admin'].includes(currentUserRole)) return alert('No tienes permisos para revocar invitaciones');
    try {
      await pb.collection('invitations').delete(invId);
      invites = invites.filter((i) => i.id !== invId);
      try { addUpdate({ title: 'Invitación revocada', body: `Se revocó una invitación en ${group?.name || ''}` }); } catch(e){}
    } catch (e) {
      console.error('Failed to revoke invite', e);
      alert('No se pudo revocar la invitación. Revisa la consola.');
    }
  }

  onMount(load);

  async function createCard() {
    try {
      if (!newCard.title) return alert('El título es obligatorio');
      // Require tags because the server validation marks tags as required
      if (!newCard.tags || !newCard.tags.toString().trim()) return alert('Las etiquetas son obligatorias');
      // choose first column if available
      // When editing, prefer the card's current column; otherwise use first column
      const targetColumn = editingCard ? (Array.isArray(editingCard.column) ? editingCard.column[0] : editingCard.column) : (columns && columns.length ? columns[0].id : null);
      if (!targetColumn) return alert('No hay columnas disponibles para crear la tarjeta');

      // Permission check: only owner/admin/editor can create or edit
      const allowedRoles = new Set(['owner', 'admin', 'editor']);
      if (!allowedRoles.has(currentUserRole)) return alert('No tienes permisos para crear o editar tarjetas en este grupo');

      // Build payload — omit fields that PocketBase may set server-side (like createdBy)
      const payload = {
        column: targetColumn,
        title: newCard.title,
        description: newCard.description || '',
        position: 0,
        // send tags as an array (e.g. ['todo']) — PocketBase collection expects tags non-empty
        tags: newCard.tags.toString().split(',').map(t => t.trim()).filter(Boolean)
      };

      // If an assignee was chosen, include it (PocketBase relation to users)
      if (newCard.assignedTo) {
        payload.assignedTo = newCard.assignedTo;
      }

      // If creating (not editing), attach createdBy and call create
      if (!editingCard) {
        const currentUser = pb.authStore.model;
        if (currentUser && currentUser.id) {
          payload.createdBy = currentUser.id;
        }
        const createdCard = await pb.collection('cards').create(payload);
        try { addUpdate({ title: 'Tarjeta creada', body: `"${createdCard.title}" en ${group?.name || ''}` }); } catch(e){}
      } else {
        // When updating, don't overwrite createdBy; update mutable fields
        const updatedCard = await pb.collection('cards').update(editingCard.id, payload);
        try { addUpdate({ title: 'Tarjeta editada', body: `"${updatedCard.title}" en ${group?.name || ''}` }); } catch(e){}
      }

      showCreateCard = false;
      editingCard = null;
      newCard = { title: '', description: '', assignedTo: '', tags: '' };
      // KanbanBoard realtime will refresh automatically; if not, force reload by calling load()
      load();
    } catch (e) {
      // Log full error for debugging and show server validation messages when available
      console.error('createCard error', e);
      try {
        // PocketBase errors often include `data` with details
        console.error('error.data:', e.data || e.response || null);
        const serverMsg = e.data?.message || e.response?.message || null;
        const validation = e.data?.data || e.response?.data || null;
        if (serverMsg) alert(`Error: ${serverMsg}`);
        else if (validation) alert(`Error de validación: ${JSON.stringify(validation)}`);
        else alert('Error creando la tarjeta. Revisa la consola para más detalles.');
      } catch (inner) {
        alert('Error creando la tarjeta (no se pudo obtener detalle). Revisa la consola.');
      }
    }
  }

  function openEditCard(card) {
    // only allow editing if role permits
    const allowedRoles = new Set(['owner', 'admin', 'editor']);
    const meRole = currentUserRole;
    if (!allowedRoles.has(meRole)) {
      return alert('No tienes permisos para editar esta tarjeta');
    }
    editingCard = card;
    // populate form
    newCard.title = card.title || '';
    newCard.description = card.description || '';
    // assignedTo may be id or array
    newCard.assignedTo = Array.isArray(card.assignedTo) ? (card.assignedTo[0] || '') : (card.assignedTo || '');
    newCard.tags = card.tags ? (Array.isArray(card.tags) ? card.tags.join(', ') : card.tags) : '';
    showCreateCard = true;
  }
</script>

<div>
  {#if loading}
    <div>Cargando grupo...</div>
  {:else if error}
    <div class="text-red-600">Error cargando grupo</div>
  {:else}
    <div class="mb-4 flex items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-semibold">{group.name}</h2>
        <div class="text-sm text-gray-500">{group.description}</div>
      </div>
      <div class="flex items-center gap-3">
        <div class="text-xs text-gray-500">Código de invitación</div>
        <div class="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-md font-mono">{group.inviteCode}</div>
        <button class="text-sm text-gray-500 hover:text-gray-700" on:click={async () => { try { await navigator.clipboard.writeText(group.inviteCode); copied = true; setTimeout(()=>copied=false,1000);}catch(e){}}}>
          {#if copied}Copiado{/if}
          {#if !copied}Copiar{/if}
        </button>
        {#if ['owner','admin'].includes(currentUserRole)}
          <button class="text-sm text-indigo-600 hover:underline" on:click={() => showInvites = true}>Invitar</button>
        {/if}
      </div>
    </div>

    {#if board}
      <div class="relative">
        <KanbanBoard boardId={board.id} on:edit={(e) => openEditCard(e.detail)} />

        <!-- Floating actions -->
        <div class="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
          {#if ['owner','admin','editor'].includes(currentUserRole)}
            <button class="bg-indigo-600 text-white px-4 py-2 rounded-full shadow-lg hover:scale-105 transform transition" on:click={() => { editingCard = null; showCreateCard = true; }} aria-label="Crear tarjeta">Nueva tarjeta</button>
          {/if}
          {#if ['owner','admin'].includes(currentUserRole)}
            <button class="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-full shadow hover:scale-105 transform transition" on:click={() => showPermissions = true} aria-label="Permisos">Permisos</button>
          {/if}
        </div>

        {#if showCreateCard}
          <div class="fixed inset-0 z-60 flex items-center justify-center">
            <button type="button" aria-label="Cerrar" class="absolute inset-0 bg-black/40" on:click={() => showCreateCard = false}></button>
            <div class="bg-white rounded-lg p-6 z-10 w-full max-w-lg" in:fly={{ y: 20 }} out:scale={{ duration: 150 }}>
              <h3 class="text-lg font-semibold mb-2">{editingCard ? 'Editar tarjeta' : 'Crear tarjeta'}</h3>
              <div class="space-y-3">
                <input class="w-full p-2 border rounded" placeholder="Título" bind:value={newCard.title} />
                <textarea class="w-full p-2 border rounded" rows="4" placeholder="Descripción" bind:value={newCard.description}></textarea>
                <input class="w-full p-2 border rounded" placeholder="Etiquetas (coma separadas)" bind:value={newCard.tags} />
                <select class="w-full p-2 border rounded" bind:value={newCard.assignedTo}>
                  <option value="">Sin asignar</option>
                  {#each members as m}
                    <option value={m.user.id}>{m.user.name || m.user.username || m.user.email}</option>
                  {/each}
                </select>
                <div class="flex justify-end gap-2">
                  <button class="px-4 py-2 rounded" on:click={() => showCreateCard = false}>Cancelar</button>
                  <button class="px-4 py-2 bg-indigo-600 text-white rounded" on:click={createCard}>{editingCard ? 'Guardar' : 'Crear'}</button>
                </div>
              </div>
            </div>
          </div>
        {/if}

        {#if showPermissions}
          <div class="fixed inset-0 z-50 flex items-center justify-center">
            <button type="button" aria-label="Cerrar" class="absolute inset-0 bg-black/40" on:click={() => showPermissions = false}></button>
            <div class="bg-white rounded-lg p-6 z-10 w-full max-w-lg" in:scale={{ duration: 180 }} out:fade>
              <h3 class="text-lg font-semibold mb-2">Permisos</h3>
              <p class="text-sm text-gray-600 mb-4">Gestiona roles de los miembros del grupo.</p>
              <div class="space-y-3 max-h-96 overflow-auto">
                {#each members as m}
                  <div class="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div>
                      <div class="font-medium">{m.user.name || m.user.username || m.user.email}</div>
                      <div class="text-xs text-gray-500">{m.user.email}</div>
                    </div>
                    <div class="flex items-center gap-2">
                      <select class="p-1 border rounded" bind:value={m.role} on:change={async (e) => await updateMemberRole(m.membershipId, e.currentTarget.value)}>
                        <option value="owner">Owner</option>
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                        <option value="viewer">Viewer</option>
                      </select>
                      <button class="text-sm text-red-600 px-2 py-1" on:click={async () => { if (confirm('¿Quitar miembro?')) await removeMember(m.membershipId); }}>Quitar</button>
                    </div>
                  </div>
                {/each}
              </div>
              <div class="mt-4 text-right"><button class="px-4 py-2 rounded bg-gray-100" on:click={() => showPermissions = false}>Cerrar</button></div>
            </div>
          </div>
        {/if}
        {#if showInvites}
          <div class="fixed inset-0 z-50 flex items-center justify-center">
            <button type="button" aria-label="Cerrar" class="absolute inset-0 bg-black/40" on:click={() => showInvites = false}></button>
            <div class="bg-white rounded-lg p-6 z-10 w-full max-w-md" in:scale={{ duration: 180 }} out:fade>
              <h3 class="text-lg font-semibold mb-2">Invitaciones</h3>
              <p class="text-sm text-gray-600 mb-4">Crea invitaciones para este grupo. Comparte el código con quien quieras invitar.</p>
              <div class="space-y-3">
                <input class="w-full p-2 border rounded" placeholder="Email (opcional)" bind:value={inviteEmail} />
                <div class="flex gap-2 justify-end">
                  <button class="px-3 py-2 rounded" on:click={() => showInvites = false}>Cerrar</button>
                  <button class="px-3 py-2 bg-indigo-600 text-white rounded" on:click={createInvite}>Crear invitación</button>
                </div>
                <div class="mt-4">
                  <h4 class="font-medium mb-2">Invitaciones existentes</h4>
                  {#if invites.length === 0}
                    <div class="text-sm text-gray-500">No hay invitaciones activas.</div>
                  {:else}
                    <ul class="space-y-2 max-h-48 overflow-auto">
                      {#each invites as inv}
                        <li class="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div class="text-sm font-mono">{inv.inviteCode || inv.code}</div>
                          <div class="flex items-center gap-2">
                            <div class="text-xs text-gray-500">{inv.email || '—'}</div>
                            <button class="text-sm text-indigo-600" on:click={async () => { try { await navigator.clipboard.writeText(inv.inviteCode || inv.code); alert('Código copiado'); } catch(e){}}}>Copiar</button>
                            <button class="text-sm text-red-600" on:click={() => revokeInvite(inv.id)}>Revocar</button>
                          </div>
                        </li>
                      {/each}
                    </ul>
                  {/if}
                </div>
              </div>
            </div>
          </div>
        {/if}
      </div>
    {:else}
      <div class="text-gray-500">No hay tableros en este grupo.</div>
    {/if}
  {/if}
</div>
