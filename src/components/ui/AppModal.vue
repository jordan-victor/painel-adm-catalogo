<script setup>
import { onBeforeUnmount, watch } from "vue";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  titulo: { type: String, default: "" },
  subtitulo: { type: String, default: "" },
  size: { type: String, default: "md" },
  fecharAoClicarFundo: { type: Boolean, default: true },
});

const emit = defineEmits(["update:modelValue"]);

function fechar() {
  emit("update:modelValue", false);
}

function aoPressionarTecla(event) {
  if (event.key === "Escape" && props.modelValue) fechar();
}

watch(
  () => props.modelValue,
  (aberto) => {
    document.body.style.overflow = aberto ? "hidden" : "";

    if (aberto) {
      window.addEventListener("keydown", aoPressionarTecla);
    } else {
      window.removeEventListener("keydown", aoPressionarTecla);
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  document.body.style.overflow = "";
  window.removeEventListener("keydown", aoPressionarTecla);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="modelValue"
        class="app-modal-backdrop"
        @click.self="fecharAoClicarFundo && fechar()"
      >
        <div
          class="app-modal"
          :class="`app-modal--${size}`"
          role="dialog"
          aria-modal="true"
          :aria-label="titulo"
        >
          <header class="app-modal__head">
            <div>
              <h3>{{ titulo }}</h3>
              <p v-if="subtitulo">{{ subtitulo }}</p>
            </div>
            <button
              type="button"
              class="btn-icon"
              aria-label="Fechar"
              @click="fechar"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </header>

          <div class="app-modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="app-modal__foot">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
