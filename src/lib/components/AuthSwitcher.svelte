<script>
  import { createEventDispatcher } from 'svelte';
  import { fly, fade } from 'svelte/transition';
  import LoginForm from './LoginForm.svelte';
  import RegisterForm from './RegisterForm.svelte';

  const dispatch = createEventDispatcher();
  let mode = 'login'; // or 'register'

  function switchTo(m) {
    mode = m;
    dispatch('modechange', { mode });
  }
</script>

<div class="max-w-md mx-auto">
  <div class="bg-white rounded-lg shadow-md p-1 flex items-center gap-1 mb-6">
    <button on:click={() => switchTo('login')}
      class="flex-1 py-2 rounded-md text-sm font-medium transition"
      class:opacity-90={mode === 'login'}
      class:bg-indigo-50={mode === 'login'}>
      Iniciar sesión
    </button>
    <button on:click={() => switchTo('register')}
      class="flex-1 py-2 rounded-md text-sm font-medium transition"
      class:opacity-90={mode === 'register'}
      class:bg-green-50={mode === 'register'}>
      Registrarse
    </button>
  </div>

  <div class="bg-white rounded-lg shadow-md p-6">
    {#if mode === 'login'}
      <div in:fly={{ x: -100, duration: 250 }} out:fade>
        <LoginForm />
      </div>
    {:else}
      <div in:fly={{ x: 100, duration: 250 }} out:fade>
        <RegisterForm />
      </div>
    {/if}
  </div>
</div>
