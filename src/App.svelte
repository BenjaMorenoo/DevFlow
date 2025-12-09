<script>
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import AuthSwitcher from './lib/components/AuthSwitcher.svelte';
  import Dashboard from './lib/components/Dashboard.svelte';
  import GroupsPage from './lib/components/GroupsPage.svelte';
  import Invitations from './lib/components/Invitations.svelte';
  import AdminPanel from './lib/components/AdminPanel.svelte';
  import { auth } from './lib/stores/auth';
  import Sidebar from './lib/components/Sidebar.svelte';
  let user = null;

  const unsubscribe = auth.subscribe((v) => (user = v));

  onMount(() => {
    return () => unsubscribe();
  });

  // Simple in-memory route: 'dashboard' | 'groups' | 'invitations' | 'settings'
  let route = 'dashboard';

  function handleNavigate(ev) {
    route = ev.detail.route || 'dashboard';
  }
</script>

<div class="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 text-gray-800">
  <div class="flex">
    {#if user}
      <Sidebar on:navigate={handleNavigate} {route} />
    {/if}
    <main class="flex-1 p-6">
      <div class="max-w-6xl mx-auto">
            <header class="flex items-center justify-between mb-6">
              <div class="flex items-center gap-3">
                <button class="md:hidden p-2 rounded hover:bg-gray-100" on:click={() => { /* mobile menu handled inside Sidebar */ }} aria-hidden="true">
                  <!-- empty: menu handled by Sidebar mobile button -->
                </button>
                <h1 class="text-2xl font-semibold">DevFlow</h1>
              </div>
              {#if user}
                <div class="flex items-center gap-3">
                  <div class="text-sm text-gray-600">Bienvenido, {user?.name || user?.email}</div>
                </div>
              {/if}
            </header>

        {#if !user}
          <div class="py-12">
            <AuthSwitcher />
          </div>
        {:else}
          <div class="bg-transparent" transition:fade>
            {#if route === 'dashboard'}
              <Dashboard />
            {:else if route === 'groups'}
              <GroupsPage />
            {:else if route === 'invitations'}
              <Invitations />
            {:else if route === 'admin'}
              <AdminPanel />
            {:else if route === 'settings'}
              <div class="p-6 bg-white rounded-lg shadow">Ajustes (próximamente)</div>
            {/if}
          </div>
        {/if}
      </div>
    </main>
  </div>
</div>


