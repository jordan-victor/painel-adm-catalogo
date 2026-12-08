<script setup>
import { toasts, useToast } from "@/composables/useToast";

const { remover } = useToast();

const icones = {
  success: "fa-circle-check",
  error: "fa-circle-exclamation",
  warning: "fa-triangle-exclamation",
  info: "fa-circle-info",
};
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="app-toast"
          :class="`app-toast--${toast.tipo}`"
          role="status"
        >
          <i class="fa-solid" :class="icones[toast.tipo] || icones.info"></i>
          <span>{{ toast.mensagem }}</span>
          <button
            type="button"
            class="app-toast__close"
            aria-label="Fechar notificação"
            @click="remover(toast.id)"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
