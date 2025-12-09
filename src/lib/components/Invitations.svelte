<script>
  import { onMount } from 'svelte';
  import pb from '../api/pb';
  import { auth } from '../stores/auth';
  import { addUpdate } from '../stores/updates';

  let user = null;
  const unsub = auth.subscribe(v => user = v);

  let invites = [];
  let loading = false;
  let error = null;

  async function loadInvites() {
    loading = true;
    error = null;
    invites = [];
    try {
      if (!user || !user.email) return;
      // fetch invitations targeted to this user's email and not used
      let resp;
      try {
        resp = await pb.collection('invitations').getList(1, 200, { filter: `email = "${user.email}" && used = false`, sort: '-created' });
      } catch (e) {
        // if the filtered request fails (validation/permission), try a plain list and filter client-side
        console.warn('Filtered invitations fetch failed, trying unfiltered fetch', e);
        resp = await pb.collection('invitations').getList(1, 200, { sort: '-created' });
      }
      const items = resp.items || [];
      const out = [];
      // helper to check if an invite belongs to this user (handles several shapes)
      function matchesInvite(inv) {
        try {
          if (!inv) return false;
          if (inv.email && user.email && inv.email.toLowerCase() === user.email.toLowerCase()) return true;
          // targetUser may be id string, array, or expanded object(s)
          const t = inv.targetUser || inv.expand?.targetUser;
          if (!t) return false;
          if (typeof t === 'string') return t === user.id;
          if (Array.isArray(t)) {
            // array of ids or objects
            if (t.includes(user.id)) return true;
            if (t[0] && typeof t[0] === 'object' && (t[0].id === user.id)) return true;
            return false;
          }
          if (typeof t === 'object') return (t.id === user.id) || (t[0] && t[0].id === user.id);
          return false;
        } catch (e) {
          return false;
        }
      }

      for (const inv of items) {
        // if the server returned an already filtered list, keep it; otherwise filter client-side
        if (!(inv.email || inv.targetUser || inv.expand?.targetUser)) {
          // no identifying fields — skip
          continue;
        }
        if (inv.email && user.email && inv.email.toLowerCase() === user.email.toLowerCase()) {
          // matched by email
        } else if (!matchesInvite(inv)) {
          // if this invite does not belong to the current user, skip it
          continue;
        }
        let groupName = '(grupo eliminado)';
        try { const g = await pb.collection('groups').getOne(inv.group); groupName = g.name; } catch(e){}
        out.push({ ...inv, groupName });
      }
      invites = out;
    } catch (e) {
      console.error('Failed load invites', e);
      try {
        console.error('invites error.data:', e.data || e.response || null);
        const serverMsg = e.data?.message || e.response?.message || null;
        const validation = e.data?.data || e.response?.data || null;
        if (serverMsg) alert(`Error: ${serverMsg}`);
        else if (validation) alert(`Error de validación: ${JSON.stringify(validation)}`);
        else alert('No se pudieron cargar invitaciones. Es probable que la colección `invitations` tenga reglas que impiden listar/consultar desde el usuario actual. Revisa permisos en PocketBase (Collection rules).');
      } catch (inner) {
        alert('No se pudieron cargar invitaciones. Revisa la consola.');
      }
      error = e;
    } finally {
      loading = false;
    }
  }

  // use reactive call when user is set; avoid double-calling onMount + reactive
  $: if (user) loadInvites();

  async function acceptInvite(inv) {
    try {
      // check if already member
      const existing = await pb.collection('memberships').getList(1, 50, { filter: `group = \"${inv.group}\" && user = \"${user.id}\"` });
      if ((existing.items || []).length > 0) return alert('Ya eres miembro de este grupo');
      // create membership with default role 'viewer'
      await pb.collection('memberships').create({ group: inv.group, user: user.id, role: 'viewer' });
      // Remove the invite from the local list immediately so it doesn't bother the user.
      invites = (invites || []).filter(i => i.id !== inv.id);

      // push update to dashboard
      try { addUpdate({ title: 'Invitación aceptada', body: `Usuario ${user.email || user.id} se unió a ${inv.groupName || inv.group}` }); } catch(e) {}

      // Try to mark invite used and set status to accepted on the server. If this fails due
      // to collection rules, we still remove the invite locally (user is member) but log a warning.
      try {
        const updated = await pb.collection('invitations').update(inv.id, { used: true, status: 'accepted' });
        // If update returned an object, ensure local list reflects server state (defensive)
        invites = (invites || []).filter(i => i.id !== inv.id);
      } catch (ue) {
        console.warn('Failed to mark invite used/accepted (may be permission rule)', ue);
        alert('Invitación aceptada, pero no se pudo actualizar el estado de la invitación en el servidor.');
      }

      alert('Has aceptado la invitación y ahora perteneces al grupo');
      // reload to sync with server (best effort)
      try { loadInvites(); } catch(e) {}
    } catch (e) {
      console.error('Failed to accept invite', e);
      alert('No se pudo aceptar la invitación. Revisa la consola.');
    }
  }

  // cleanup
  $: if (!user) {
    invites = [];
  }
</script>

<div class="p-6 bg-white rounded-lg shadow">
  <h2 class="text-lg font-semibold mb-3">Invitaciones</h2>
  {#if !user}
    <div class="text-gray-600">Inicia sesión para ver tus invitaciones.</div>
  {:else if loading}
    <div class="text-gray-600">Cargando invitaciones...</div>
  {:else if error}
    <div class="text-red-600">Error cargando invitaciones</div>
  {:else}
    {#if invites.length === 0}
      <div class="text-gray-500">No tienes invitaciones dirigidas a tu email.</div>
    {:else}
      <ul class="space-y-3">
        {#each invites as inv}
          <li class="p-3 bg-gray-50 rounded flex items-center justify-between">
            <div>
              <div class="font-medium">{inv.groupName}</div>
              <div class="text-sm text-gray-500">Código: <span class="font-mono">{inv.inviteCode || inv.code}</span></div>
              <div class="text-xs text-gray-400">{inv.email}</div>
            </div>
            <div class="flex items-center gap-2">
              <button class="px-3 py-1 bg-indigo-600 text-white rounded" on:click={() => acceptInvite(inv)}>Aceptar</button>
              <button class="px-3 py-1 border rounded" on:click={async () => { try { await navigator.clipboard.writeText(inv.inviteCode || inv.code); alert('Código copiado'); } catch(e){ console.error('clipboard error', e) } }}>Copiar</button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
