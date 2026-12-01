<script setup lang="ts">
// StudySmart admin shell. Pages are provided by the router (src/plugins/2.router).
</script>

<template>
  <RouterView />
  <!-- Global toast and confirm dialog, as in the consultancy admin -->
  <Vue3ConfirmDialogBox />
  <Vue3Notify />
</template>
