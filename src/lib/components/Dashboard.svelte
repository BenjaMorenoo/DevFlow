<script>
  import UpdatesPanel from './UpdatesPanel.svelte';
  import { logout } from '../stores/auth';
</script>

<div class="max-w-5xl mx-auto p-4">
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-xl font-semibold">Novedades</h2>
  </div>

  <div class="bg-transparent">
    <UpdatesPanel />
  </div>
</div>
