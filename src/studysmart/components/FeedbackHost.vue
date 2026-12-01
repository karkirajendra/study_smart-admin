<script setup lang="ts">
import { useFeedback } from '../composables/useFeedback'

const { state, answer } = useFeedback()
</script>

<template>
  <v-snackbar v-model="state.snack.show" :color="state.snack.color" timeout="4000" location="bottom right" role="status">
    {{ state.snack.text }}
    <template #actions>
      <v-btn variant="text" icon="ri-close-line" aria-label="Dismiss" @click="state.snack.show = false" />
    </template>
  </v-snackbar>

  <v-dialog :model-value="state.confirm.show" max-width="440" persistent @update:model-value="(v: boolean) => !v && answer(false)">
    <v-card rounded="lg">
      <v-card-title class="pa-4 pb-2">{{ state.confirm.title }}</v-card-title>
      <v-card-text v-if="state.confirm.text" class="text-body-2">{{ state.confirm.text }}</v-card-text>
      <v-card-actions class="pa-4 pt-2">
        <v-spacer />
        <v-btn variant="text" @click="answer(false)">Cancel</v-btn>
        <v-btn :color="state.confirm.color" variant="flat" @click="answer(true)">{{ state.confirm.confirmText }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
