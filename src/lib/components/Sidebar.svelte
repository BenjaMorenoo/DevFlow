<script>
  import { createEventDispatcher } from 'svelte';
  import { slide, fade } from 'svelte/transition';
  import { Home, Users, Mail, Settings, Menu, X, LogOut } from 'lucide-svelte';
  import { logout } from '../stores/auth';
  import { auth } from '../stores/auth';
  import { isAdminUser } from '../config';

  const dispatch = createEventDispatcher();
  export let route = 'dashboard';

  let openMobile = false;
  let user = null;
  const unsub = auth.subscribe(v => user = v);

  function navigate(route) {
    dispatch('navigate', { route });
    openMobile = false; // close drawer on mobile after navigation
  }
</script>

<!-- Desktop sidebar -->
<aside class="hidden md:flex md:flex-col w-64 bg-white/90 backdrop-blur border-r border-gray-100 p-6 gap-6 h-screen sticky top-0">
  <div class="flex items-center gap-3">
    <div class="w-10 h-10 bg-indigo-600 text-white rounded flex items-center justify-center font-bold">DF</div>
    <div>
      <div class="text-lg font-semibold">DevFlow</div>
      <div class="text-xs text-gray-500">Kanban & teams</div>
    </div>
  </div>

  <nav class="flex-1">
    <ul class="space-y-2 mt-4">
      <li>
        <button on:click={() => navigate('dashboard')}
          class="w-full text-left flex items-center gap-3 px-3 py-2 rounded transition transform hover:scale-101 hover:bg-indigo-50"
          aria-current={route === 'dashboard' ? 'page' : undefined}>
          <Home class="w-5 h-5 text-indigo-600" />
          <span class="font-medium">Dashboard</span>
          {#if route === 'dashboard'}
            <span class="ml-auto w-0.5 h-6 bg-indigo-600 rounded" aria-hidden="true"></span>
          {/if}
        </button>
      </li>
      <li>
        <button on:click={() => navigate('groups')}
          class="w-full text-left flex items-center gap-3 px-3 py-2 rounded transition transform hover:scale-101 hover:bg-green-50"
          aria-current={route === 'groups' ? 'page' : undefined}>
          <Users class="w-5 h-5 text-green-600" />
          <span class="font-medium">Groups</span>
          {#if route === 'groups'}
            <span class="ml-auto w-0.5 h-6 bg-green-600 rounded" aria-hidden="true"></span>
          {/if}
        </button>
      </li>
      <li>
        <button on:click={() => navigate('invitations')}
          class="w-full text-left flex items-center gap-3 px-3 py-2 rounded transition transform hover:scale-101 hover:bg-yellow-50"
          aria-current={route === 'invitations' ? 'page' : undefined}>
          <Mail class="w-5 h-5 text-yellow-600" />
          <span class="font-medium">Invitaciones</span>
          {#if route === 'invitations'}
            <span class="ml-auto w-0.5 h-6 bg-yellow-600 rounded" aria-hidden="true"></span>
          {/if}
        </button>
      </li>
      <li>
        <button on:click={() => navigate('settings')}
          class="w-full text-left flex items-center gap-3 px-3 py-2 rounded transition transform hover:scale-101 hover:bg-gray-100"
          aria-current={route === 'settings' ? 'page' : undefined}>
          <Settings class="w-5 h-5 text-gray-600" />
          <span class="font-medium">Ajustes</span>
          {#if route === 'settings'}
            <span class="ml-auto w-0.5 h-6 bg-gray-600 rounded" aria-hidden="true"></span>
          {/if}
        </button>
      </li>
      {#if isAdminUser(user)}
      <li>
        <button on:click={() => navigate('admin')}
          class="w-full text-left flex items-center gap-3 px-3 py-2 rounded transition transform hover:scale-101 hover:bg-indigo-50"
          aria-current={route === 'admin' ? 'page' : undefined}>
          <svg class="w-5 h-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18M3 12h18M3 17h18"/></svg>
          <span class="font-medium">Admin</span>
          {#if route === 'admin'}
            <span class="ml-auto w-0.5 h-6 bg-indigo-600 rounded" aria-hidden="true"></span>
          {/if}
        </button>
      </li>
      {/if}
    </ul>
  </nav>

  <div class="mt-4">
    <button class="w-full flex items-center gap-3 px-3 py-2 rounded hover:bg-red-50 text-red-600" on:click={logout}>
      <LogOut class="w-4 h-4" />
      <span class="text-sm">Cerrar sesión</span>
    </button>
  </div>

  <div class="text-xs text-gray-400">v0.1 • Beta</div>
</aside>

<!-- Mobile drawer + topbar -->
<div class="md:hidden">
  <div class="flex items-center justify-between bg-white/95 p-3 border-b">
    <div class="flex items-center gap-3">
      <div class="w-8 h-8 bg-indigo-600 text-white rounded flex items-center justify-center font-bold">DF</div>
      <div class="font-semibold">DevFlow</div>
    </div>
    <button aria-label="Abrir menú" on:click={() => (openMobile = true)} class="p-2 rounded hover:bg-gray-100 transition">
      <Menu class="w-6 h-6 text-gray-700" />
    </button>
  </div>

  {#if openMobile}
    <div class="fixed inset-0 z-50 flex">
      <div class="w-64 bg-white p-4 shadow-lg" transition:slide>
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-indigo-600 text-white rounded flex items-center justify-center font-bold">DF</div>
            <div class="font-semibold">DevFlow</div>
          </div>
          <button on:click={() => (openMobile = false)} class="p-2 rounded hover:bg-gray-100 transition"><X class="w-5 h-5" /></button>
        </div>

        <nav>
          <ul class="space-y-2">
            <li><button on:click={() => navigate('dashboard')} class="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-indigo-50 transition"><Home class="w-5 h-5 text-indigo-600"/> Dashboard</button></li>
            <li><button on:click={() => navigate('groups')} class="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-green-50 transition"><Users class="w-5 h-5 text-green-600"/> Groups</button></li>
            <li><button on:click={() => navigate('invitations')} class="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-yellow-50 transition"><Mail class="w-5 h-5 text-yellow-600"/> Invitaciones</button></li>
            <li><button on:click={() => navigate('settings')} class="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-gray-100 transition"><Settings class="w-5 h-5 text-gray-600"/> Ajustes</button></li>
            <li>
              <button class="w-full flex items-center gap-3 px-3 py-2 rounded hover:bg-red-50 text-red-600" on:click={logout}><LogOut class="w-4 h-4"/> Cerrar sesión</button>
            </li>
          </ul>
        </nav>
      </div>
      <button aria-label="Cerrar menú" class="flex-1 bg-black/30" on:click={() => (openMobile = false)} transition:fade></button>
    </div>
  {/if}
</div>
