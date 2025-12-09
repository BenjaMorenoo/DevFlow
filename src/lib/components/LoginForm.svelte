<script>
  import { createEventDispatcher } from 'svelte';
  import { login } from '../stores/auth';
  let email = '';
  let password = '';
  let error = null;
  const dispatch = createEventDispatcher();

  async function onSubmit(e) {
    e.preventDefault();
    error = null;
    const res = await login(email, password);
    if (!res.ok) {
      error = res.error?.message || String(res.error);
    } else {
      dispatch('login');
    }
  }
</script>

<form on:submit|preventDefault={onSubmit} class="space-y-4">
  {#if error}
    <div class="text-red-600 text-sm">{error}</div>
  {/if}
  <div>
    <label for="login-email" class="block text-sm text-gray-700">Email</label>
    <input id="login-email" class="w-full mt-1 p-2 border rounded" type="email" bind:value={email} required />
  </div>
  <div>
    <label for="login-password" class="block text-sm text-gray-700">Contraseña</label>
    <input id="login-password" class="w-full mt-1 p-2 border rounded" type="password" bind:value={password} required />
  </div>
  <div>
    <button class="bg-blue-600 text-white px-4 py-2 rounded">Iniciar sesión</button>
  </div>
</form>
