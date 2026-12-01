<script setup lang="ts">
/**
 * Collapsible "Filter" panel, styled like the consultancy admin. Put the filter fields in the default slot,
 * and the search and reset buttons after them. Open it with the title.
 */
const open = ref<number | undefined>(undefined)
</script>

<template>
  <VExpansionPanels v-model="open" variant="accordion" class="search-filter-panel">
    <VExpansionPanel :value="0">
      <VExpansionPanelTitle>
        <div class="d-flex align-center ga-2">
          <VIcon icon="ri-equalizer-line" size="20" />
          <span class="font-weight-medium">Filter</span>
        </div>
      </VExpansionPanelTitle>
      <VExpansionPanelText>
        <slot />
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>

<style scoped>
.search-filter-panel {
  margin-bottom: 8px;
  box-shadow: none !important;
}
</style>
