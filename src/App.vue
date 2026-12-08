<script setup>
import { computed, onBeforeUnmount, ref } from "vue";
import { useRoute } from "vue-router";
import ToastContainer from "@/components/ui/ToastContainer.vue";
import logo from "@/assets/logo.png";
import { formatarData, formatarHora } from "@/utils/horarios";

const route = useRoute();

const menuAberto = ref(false);
const agora = ref(new Date());

const relogio = setInterval(() => {
  agora.value = new Date();
}, 30000);

onBeforeUnmount(() => clearInterval(relogio));

const titulo = computed(() => route.meta?.titulo || "Painel administrativo");
const subtitulo = computed(() => route.meta?.subtitulo || "");
const dataAtual = computed(() => formatarData(agora.value));
const horaAtual = computed(() => formatarHora(agora.value));

const links = [
  { to: "/", nome: "Dashboard", icone: "fa-chart-pie" },
  { to: "/cadastro", nome: "Estabelecimentos", icone: "fa-store" },
  { to: "/catalogo", nome: "Catálogo", icone: "fa-book-open" },
  { to: "/listaprodutos", nome: "Produtos", icone: "fa-burger" },
];

function fecharMenu() {
  menuAberto.value = false;
}
</script>

<template>
  <div class="app-shell">
    <!-- Sidebar -->
    <aside class="sidebar" :class="{ open: menuAberto }">
      <RouterLink to="/" class="sidebar__brand" @click="fecharMenu">
        <div class="sidebar__logo">
          <img :src="logo" alt="Logo do Catálogo Digital" />
        </div>
        <div>
          <div class="sidebar__tag">Painel adm</div>
          <div class="sidebar__name">Catálogo Digital</div>
        </div>
      </RouterLink>

      <nav>
        <div class="sidebar__section">Menu principal</div>
        <div class="sidebar__nav">
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="sidebar__link"
            @click="fecharMenu"
          >
            <i class="fa-solid" :class="link.icone"></i>
            <span>{{ link.nome }}</span>
          </RouterLink>
        </div>
      </nav>

      <div class="sidebar__footer">
        <div class="sidebar__status">
          <span class="dot dot--pulse"></span>
          Sistema online
        </div>
        <p>Seus dados são sincronizados em tempo real com o Firebase.</p>
      </div>
    </aside>

    <div v-if="menuAberto" class="sidebar-backdrop" @click="fecharMenu"></div>

    <!-- Conteúdo -->
    <div class="app-main">
      <header class="topbar">
        <button
          type="button"
          class="menu-toggle"
          aria-label="Abrir menu"
          @click="menuAberto = true"
        >
          <i class="fa-solid fa-bars"></i>
        </button>

        <div class="topbar__titles">
          <h1>{{ titulo }}</h1>
          <p>{{ subtitulo }}</p>
        </div>

        <div class="topbar__right">
          <span class="chip-date">
            <i class="fa-regular fa-calendar"></i>
            {{ dataAtual }} · {{ horaAtual }}
          </span>
          <div class="avatar" title="Administrador">AD</div>
        </div>
      </header>

      <main class="content">
        <RouterView />
      </main>

      <footer class="app-footer">
        © {{ new Date().getFullYear() }} Catálogo Digital · Painel administrativo
      </footer>
    </div>

    <ToastContainer />
  </div>
</template>
