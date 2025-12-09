<script>
  import { createEventDispatcher } from 'svelte';
  import { register } from '../stores/auth';
  let name = '';
  let email = '';
  let password = '';
  let passwordConfirm = '';
  let error = null;
  let success = null;
  const dispatch = createEventDispatcher();

  function validate() {
    if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    if (password !== passwordConfirm) return 'Las contraseñas no coinciden.';
    return null;
  }

  async function onSubmit(e) {
    e.preventDefault();
    error = null;
    success = null;
    const v = validate();
    if (v) {
      error = v;
      return;
    }
    const res = await register({ email, password, passwordConfirm, name });
    if (!res.ok) {
      error = res.error?.message || String(res.error);
    } else {
      success = 'Cuenta creada. Por favor inicia sesión.';
      dispatch('registered');
    }
  }
</script>

<form on:submit|preventDefault={onSubmit} class="space-y-4">
  {#if error}
    <div class="text-red-600 text-sm">{error}</div>
  {/if}
  {#if success}
    <div class="text-green-600 text-sm">{success}</div>
  {/if}

  <div>
    <label for="reg-name" class="block text-sm text-gray-700">Nombre</label>
    <input id="reg-name" class="w-full mt-1 p-2 border rounded" type="text" bind:value={name} required />
  </div>

  <div>
    <label for="reg-email" class="block text-sm text-gray-700">Email</label>
    <input id="reg-email" class="w-full mt-1 p-2 border rounded" type="email" bind:value={email} required />
  </div>

  <div>
    <label for="reg-password" class="block text-sm text-gray-700">Contraseña</label>
    <input id="reg-password" class="w-full mt-1 p-2 border rounded" type="password" bind:value={password} required />
  </div>

  <div>
    <label for="reg-password-confirm" class="block text-sm text-gray-700">Confirmar contraseña</label>
    <input id="reg-password-confirm" class="w-full mt-1 p-2 border rounded" type="password" bind:value={passwordConfirm} required />
  </div>

  <div>
    <button class="bg-green-600 text-white px-4 py-2 rounded">Crear cuenta</button>
  </div>
</form>
