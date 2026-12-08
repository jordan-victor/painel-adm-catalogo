<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { db, ref as dbRef, onValue } from "@/firebase";
import { useToast } from "@/composables/useToast";
import { estaAbertoAgora, formatarData } from "@/utils/horarios";

const router = useRouter();
const toast = useToast();

const estabelecimentos = ref([]);
const produtos = ref([]);
const categorias = ref([]);
const agora = ref(new Date());

const inscricoes = [];
let intervalo = null;

onMounted(() => {
  const fontes = [
    ["estabelecimentos", estabelecimentos],
    ["produtos", produtos],
    ["categorias", categorias],
  ];

  fontes.forEach(([caminho, alvo]) => {
    const fonteRef = dbRef(db, caminho);

    inscricoes.push(
      onValue(fonteRef, (snapshot) => {
        const dados = snapshot.val();
        alvo.value = dados
          ? Object.entries(dados).map(([id, info]) => ({ id, ...info }))
          : [];
      })
    );
  });

  intervalo = setInterval(() => {
    agora.value = new Date();
  }, 30000);
});

onBeforeUnmount(() => {
  inscricoes.forEach((desinscrever) => desinscrever());
  if (intervalo) clearInterval(intervalo);
});

const saudacao = computed(() => {
  const hora = agora.value.getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
});

const abertosAgora = computed(
  () =>
    estabelecimentos.value.filter((estabelecimento) =>
      estaAbertoAgora(estabelecimento.dias_func, agora.value)
    ).length
);

const recentes = computed(() =>
  [...estabelecimentos.value]
    .sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")))
    .slice(0, 5)
);

const categoriasResumo = computed(() =>
  categorias.value
    .map((categoria) => ({
      nome: categoria.categoria,
      total: produtos.value.filter(
        (produto) => produto.categoria === categoria.categoria
      ).length,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6)
);

const maiorCategoria = computed(() =>
  Math.max(1, ...categoriasResumo.value.map((categoria) => categoria.total))
);

const dataAtual = computed(() => formatarData(agora.value));

function iniciais(nome) {
  if (!nome) return "?";
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("")
    .toUpperCase();
}

function estaAberto(estabelecimento) {
  return estaAbertoAgora(estabelecimento.dias_func, agora.value);
}

function abrirCatalogo() {
  if (estabelecimentos.value.length === 0) {
    toast.aviso("Cadastre um estabelecimento para desbloquear o catálogo.");
    return;
  }
  router.push({ name: "catalogo" });
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero">
      <div class="hero__content">
        <div class="hero__eyebrow">
          <i class="fa-regular fa-calendar"></i>
          {{ dataAtual }}
        </div>
        <h2>{{ saudacao }}! 👋</h2>
        <p>
          Acompanhe o desempenho do seu catálogo, gerencie estabelecimentos,
          organize categorias e mantenha os produtos sempre atualizados.
        </p>
        <div class="hero__actions">
          <RouterLink to="/cadastro" class="btn btn-brand">
            <i class="fa-solid fa-circle-plus"></i>
            Cadastrar estabelecimento
          </RouterLink>
          <RouterLink to="/listaprodutos" class="btn btn-soft">
            <i class="fa-solid fa-burger"></i>
            Ver produtos
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Estatísticas -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-card__icon stat-card__icon--brand">
          <i class="fa-solid fa-store"></i>
        </div>
        <div>
          <div class="stat-card__value">{{ estabelecimentos.length }}</div>
          <div class="stat-card__label">Estabelecimentos</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card__icon stat-card__icon--success">
          <i class="fa-solid fa-door-open"></i>
        </div>
        <div>
          <div class="stat-card__value">{{ abertosAgora }}</div>
          <div class="stat-card__label">Abertos agora</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card__icon stat-card__icon--warning">
          <i class="fa-solid fa-burger"></i>
        </div>
        <div>
          <div class="stat-card__value">{{ produtos.length }}</div>
          <div class="stat-card__label">Produtos cadastrados</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-card__icon stat-card__icon--info">
          <i class="fa-solid fa-layer-group"></i>
        </div>
        <div>
          <div class="stat-card__value">{{ categorias.length }}</div>
          <div class="stat-card__label">Categorias</div>
        </div>
      </div>
    </div>

    <!-- Módulos -->
    <h3 class="section-title">
      Acesso rápido
      <span>Atalhos para as principais áreas</span>
    </h3>

    <div class="module-grid">
      <RouterLink to="/cadastro" class="module-card">
        <div class="module-card__icon icon-bg--brand">
          <i class="fa-solid fa-store"></i>
        </div>
        <h3>Estabelecimentos</h3>
        <p>Cadastre, edite e exclua os estabelecimentos do catálogo.</p>
        <i class="fa-solid fa-arrow-up-right-from-square module-card__arrow"></i>
      </RouterLink>

      <RouterLink to="/catalogo" class="module-card">
        <div class="module-card__icon icon-bg--success">
          <i class="fa-solid fa-book-open"></i>
        </div>
        <h3>Catálogo</h3>
        <p>Organize categorias e cadastre novos produtos.</p>
        <i class="fa-solid fa-arrow-up-right-from-square module-card__arrow"></i>
      </RouterLink>

      <RouterLink to="/listaprodutos" class="module-card">
        <div class="module-card__icon icon-bg--warning">
          <i class="fa-solid fa-burger"></i>
        </div>
        <h3>Produtos</h3>
        <p>Consulte, filtre, edite e remova os produtos cadastrados.</p>
        <i class="fa-solid fa-arrow-up-right-from-square module-card__arrow"></i>
      </RouterLink>

      <div class="module-card module-card--disabled" title="Em breve">
        <div class="module-card__icon icon-bg--info">
          <i class="fa-solid fa-chart-line"></i>
        </div>
        <h3>Relatórios</h3>
        <p>Em breve: indicadores de vendas e desempenho do catálogo.</p>
        <i class="fa-solid fa-lock module-card__arrow"></i>
      </div>
    </div>

    <!-- Conteúdo inferior -->
    <div class="dashboard-grid">
      <section class="panel">
        <header class="panel__head">
          <div>
            <h3 class="panel__title">Estabelecimentos recentes</h3>
            <p class="panel__sub">Últimos cadastros sincronizados</p>
          </div>
          <RouterLink to="/cadastro" class="btn btn-sm btn-soft ms-auto">
            Ver todos
          </RouterLink>
        </header>

        <div v-if="recentes.length" class="recent-list">
          <div
            v-for="estabelecimento in recentes"
            :key="estabelecimento.id"
            class="recent-item"
          >
            <div class="recent-item__avatar">
              <img
                v-if="estabelecimento.logo"
                :src="estabelecimento.logo"
                :alt="`Logo de ${estabelecimento.nome_empresa}`"
              />
              <span v-else>{{ iniciais(estabelecimento.nome_empresa) }}</span>
            </div>

            <div class="min-w-0">
              <div class="recent-item__name">
                {{ estabelecimento.nome_empresa }}
              </div>
              <div class="recent-item__meta">
                {{ estabelecimento.endereco || "Endereço não informado" }}
              </div>
            </div>

            <span
              class="badge-soft recent-item__status"
              :class="estaAberto(estabelecimento) ? 'badge-soft--success' : 'badge-soft--muted'"
            >
              <span class="dot"></span>
              {{ estaAberto(estabelecimento) ? "Aberto" : "Fechado" }}
            </span>
          </div>
        </div>

        <div v-else class="panel__body">
          <div class="empty-state" style="padding: 32px 18px; border: none">
            <div class="empty-state__icon">
              <i class="fa-solid fa-store"></i>
            </div>
            <h3>Nenhum estabelecimento ainda</h3>
            <p>Cadastre o primeiro estabelecimento para começar.</p>
            <RouterLink to="/cadastro" class="btn btn-brand btn-sm">
              <i class="fa-solid fa-circle-plus"></i>
              Cadastrar agora
            </RouterLink>
          </div>
        </div>
      </section>

      <section class="panel">
        <header class="panel__head">
          <div>
            <h3 class="panel__title">Produtos por categoria</h3>
            <p class="panel__sub">Distribuição do catálogo</p>
          </div>
        </header>

        <div v-if="categoriasResumo.length" class="category-bars">
          <div v-for="categoria in categoriasResumo" :key="categoria.nome">
            <div class="category-bar__top">
              <span>{{ categoria.nome }}</span>
              <span>{{ categoria.total }}</span>
            </div>
            <div class="category-bar__track">
              <div
                class="category-bar__fill"
                :style="{ width: `${(categoria.total / maiorCategoria) * 100}%` }"
              ></div>
            </div>
          </div>
        </div>

        <div v-else class="panel__body">
          <div class="empty-state" style="padding: 32px 18px; border: none">
            <div class="empty-state__icon">
              <i class="fa-solid fa-layer-group"></i>
            </div>
            <h3>Sem categorias</h3>
            <p>Crie categorias para visualizar a distribuição dos produtos.</p>
            <button type="button" class="btn btn-brand btn-sm" @click="abrirCatalogo">
              <i class="fa-solid fa-circle-plus"></i>
              Ir para o catálogo
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
