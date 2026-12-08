<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  db,
  ref as dbRef,
  onValue,
  update,
  remove,
} from "@/firebase";
import { useToast } from "@/composables/useToast";
import ProdutoForm from "@/components/produtos/ProdutoForm.vue";
import AppModal from "@/components/ui/AppModal.vue";
import { formatarMoeda } from "@/utils/horarios";

const toast = useToast();

const produtos = ref([]);
const categorias = ref([]);
const estabelecimentos = ref([]);
const carregando = ref(true);

const busca = ref("");
const filtroCategoria = ref("");
const filtroDisponivel = ref("");
const filtroEstabelecimento = ref("");

const pagina = ref(1);
const porPagina = 6;

const modalEditar = ref(false);
const editando = ref(null);
const salvando = ref(false);

const modalExcluir = ref(false);
const excluindo = ref(null);
const processandoExclusao = ref(false);

const inscricoes = [];

onMounted(() => {
  const fontes = [
    ["produtos", produtos],
    ["categorias", categorias],
    ["estabelecimentos", estabelecimentos],
  ];

  fontes.forEach(([caminho, alvo]) => {
    const fonteRef = dbRef(db, caminho);

    inscricoes.push(
      onValue(fonteRef, (snapshot) => {
        const dados = snapshot.val();
        alvo.value = dados
          ? Object.entries(dados).map(([id, info]) => ({ id, ...info }))
          : [];
        carregando.value = false;
      })
    );
  });
});

onBeforeUnmount(() => {
  inscricoes.forEach((desinscrever) => desinscrever());
});

const estabelecimentosDisponiveis = computed(() =>
  [...new Set(produtos.value.map((produto) => produto.estabelecimento).filter(Boolean))].sort()
);

const filtrados = computed(() => {
  const termo = busca.value.trim().toLowerCase();

  return produtos.value.filter((produto) => {
    if (
      termo &&
      !`${produto.nome || ""} ${produto.descricao || ""}`
        .toLowerCase()
        .includes(termo)
    ) {
      return false;
    }

    if (filtroCategoria.value && produto.categoria !== filtroCategoria.value) {
      return false;
    }

    if (filtroDisponivel.value && produto.disponivel !== filtroDisponivel.value) {
      return false;
    }

    if (
      filtroEstabelecimento.value &&
      produto.estabelecimento !== filtroEstabelecimento.value
    ) {
      return false;
    }

    return true;
  });
});

const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(filtrados.value.length / porPagina))
);

const paginados = computed(() => {
  const inicio = (pagina.value - 1) * porPagina;
  return filtrados.value.slice(inicio, inicio + porPagina);
});

const inicioExibicao = computed(() =>
  filtrados.value.length === 0 ? 0 : (pagina.value - 1) * porPagina + 1
);

const fimExibicao = computed(() =>
  Math.min(pagina.value * porPagina, filtrados.value.length)
);

const filtrosAtivos = computed(
  () =>
    Boolean(busca.value.trim()) ||
    Boolean(filtroCategoria.value) ||
    Boolean(filtroDisponivel.value) ||
    Boolean(filtroEstabelecimento.value)
);

watch(
  [busca, filtroCategoria, filtroDisponivel, filtroEstabelecimento],
  () => {
    pagina.value = 1;
  }
);

watch(totalPaginas, (total) => {
  if (pagina.value > total) pagina.value = total;
});

function limparFiltros() {
  busca.value = "";
  filtroCategoria.value = "";
  filtroDisponivel.value = "";
  filtroEstabelecimento.value = "";
}

function abrirEdicao(produto) {
  editando.value = produto;
  modalEditar.value = true;
}

async function salvarEdicao(dados) {
  if (!editando.value) return;

  salvando.value = true;

  try {
    await update(dbRef(db, `produtos/${editando.value.id}`), {
      ...dados,
      atualizadoEm: new Date().toISOString(),
    });

    toast.sucesso(`Produto "${dados.nome}" atualizado com sucesso!`);
    modalEditar.value = false;
  } catch (error) {
    console.error("Erro ao atualizar produto:", error);
    toast.erro("Não foi possível atualizar o produto.");
  } finally {
    salvando.value = false;
  }
}

function abrirExclusao(produto) {
  excluindo.value = produto;
  modalExcluir.value = true;
}

async function confirmarExclusao() {
  if (!excluindo.value) return;

  processandoExclusao.value = true;

  try {
    await remove(dbRef(db, `produtos/${excluindo.value.id}`));
    toast.sucesso(`Produto "${excluindo.value.nome}" excluído com sucesso!`);
    modalExcluir.value = false;
  } catch (error) {
    console.error("Erro ao excluir produto:", error);
    toast.erro("Não foi possível excluir o produto.");
  } finally {
    processandoExclusao.value = false;
  }
}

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
</script>

<template>
  <div>
    <div class="page-head">
      <div class="page-head__icon">
        <i class="fa-solid fa-burger"></i>
      </div>
      <div>
        <h2>Produtos</h2>
        <p>Consulte, filtre, edite e remova os produtos do catálogo.</p>
      </div>
      <div class="page-head__actions">
        <RouterLink to="/catalogo" class="btn btn-brand">
          <i class="fa-solid fa-circle-plus"></i>
          Novo produto
        </RouterLink>
      </div>
    </div>

    <section class="panel">
      <header class="panel__head">
        <div>
          <h3 class="panel__title">Lista de produtos</h3>
          <p class="panel__sub">
            {{ filtrados.length }} de {{ produtos.length }} produto(s)
          </p>
        </div>

        <button
          v-if="filtrosAtivos"
          type="button"
          class="btn btn-sm btn-soft ms-auto"
          @click="limparFiltros"
        >
          <i class="fa-solid fa-filter-circle-xmark"></i>
          Limpar filtros
        </button>
      </header>

      <div class="panel__body">
        <div class="filters-row mb-3">
          <div class="search-box flex-grow-1">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input
              v-model="busca"
              type="search"
              placeholder="Buscar por nome ou descrição..."
              aria-label="Buscar produtos"
            />
          </div>

          <div class="filter-field">
            <label class="form-label" for="filtro_categoria">Categoria</label>
            <select
              id="filtro_categoria"
              v-model="filtroCategoria"
              class="form-select"
            >
              <option value="">Todas</option>
              <option
                v-for="categoria in categorias"
                :key="categoria.id"
                :value="categoria.categoria"
              >
                {{ categoria.categoria }}
              </option>
            </select>
          </div>

          <div class="filter-field">
            <label class="form-label" for="filtro_disponivel">Disponível</label>
            <select
              id="filtro_disponivel"
              v-model="filtroDisponivel"
              class="form-select"
            >
              <option value="">Todos</option>
              <option value="on">Sim</option>
              <option value="off">Não</option>
            </select>
          </div>

          <div class="filter-field">
            <label class="form-label" for="filtro_estabelecimento">
              Local de venda
            </label>
            <select
              id="filtro_estabelecimento"
              v-model="filtroEstabelecimento"
              class="form-select"
            >
              <option value="">Todos</option>
              <option
                v-for="local in estabelecimentosDisponiveis"
                :key="local"
                :value="local"
              >
                {{ local }}
              </option>
            </select>
          </div>
        </div>

        <div v-if="carregando" class="empty-state">
          <div class="empty-state__icon">
            <i class="fa-solid fa-spinner spin"></i>
          </div>
          <h3>Carregando produtos</h3>
          <p>Sincronizando os dados com o Firebase...</p>
        </div>

        <div v-else-if="produtos.length === 0" class="empty-state">
          <div class="empty-state__icon">
            <i class="fa-solid fa-burger"></i>
          </div>
          <h3>Nenhum produto cadastrado</h3>
          <p>Cadastre o primeiro produto para começar a montar o cardápio.</p>
          <RouterLink to="/catalogo" class="btn btn-brand btn-sm">
            <i class="fa-solid fa-circle-plus"></i>
            Cadastrar produto
          </RouterLink>
        </div>

        <div v-else-if="filtrados.length === 0" class="empty-state">
          <div class="empty-state__icon">
            <i class="fa-solid fa-magnifying-glass"></i>
          </div>
          <h3>Nenhum produto encontrado</h3>
          <p>Ajuste os filtros ou limpe a busca para ver todos os produtos.</p>
          <button type="button" class="btn btn-soft btn-sm" @click="limparFiltros">
            Limpar filtros
          </button>
        </div>

        <template v-else>
          <div class="table-wrap">
            <table class="table-modern">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Preço</th>
                  <th>Porção</th>
                  <th>Local de venda</th>
                  <th>Status</th>
                  <th class="text-right">Ações</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="produto in paginados" :key="produto.id">
                  <td>
                    <div class="cell-product">
                      <div class="cell-thumb">
                        <img
                          v-if="produto.imagem"
                          :src="produto.imagem"
                          :alt="`Imagem de ${produto.nome}`"
                        />
                        <span v-else>{{ iniciais(produto.nome) }}</span>
                      </div>
                      <div class="min-w-0">
                        <div class="cell-title">{{ produto.nome }}</div>
                        <div class="cell-sub">
                          {{ produto.descricao || "Sem descrição" }}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span class="badge-soft badge-soft--brand">
                      {{ produto.categoria || "Sem categoria" }}
                    </span>
                  </td>

                  <td>
                    <span class="price">{{ formatarMoeda(produto.preco) }}</span>
                  </td>

                  <td>{{ produto.proporcao || "—" }}</td>

                  <td>{{ produto.estabelecimento || "—" }}</td>

                  <td>
                    <span
                      class="badge-soft"
                      :class="produto.disponivel === 'on' ? 'badge-soft--success' : 'badge-soft--danger'"
                    >
                      <span class="dot"></span>
                      {{ produto.disponivel === "on" ? "Disponível" : "Indisponível" }}
                    </span>
                  </td>

                  <td>
                    <div class="actions">
                      <button
                        type="button"
                        class="btn-icon"
                        title="Editar produto"
                        @click="abrirEdicao(produto)"
                      >
                        <i class="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        type="button"
                        class="btn-icon btn-icon--danger"
                        title="Excluir produto"
                        @click="abrirExclusao(produto)"
                      >
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pagination">
            <span class="muted me-auto">
              Exibindo {{ inicioExibicao }}–{{ fimExibicao }} de
              {{ filtrados.length }}
            </span>

            <button
              type="button"
              class="page-btn"
              :disabled="pagina === 1"
              aria-label="Página anterior"
              @click="pagina -= 1"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>

            <button
              v-for="numero in totalPaginas"
              :key="numero"
              type="button"
              class="page-btn"
              :class="{ active: numero === pagina }"
              @click="pagina = numero"
            >
              {{ numero }}
            </button>

            <button
              type="button"
              class="page-btn"
              :disabled="pagina === totalPaginas"
              aria-label="Próxima página"
              @click="pagina += 1"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </template>
      </div>
    </section>

    <!-- Modal de edição -->
    <AppModal
      v-model="modalEditar"
      titulo="Editar produto"
      :subtitulo="editando?.nome"
      size="lg"
    >
      <ProdutoForm
        :key="editando?.id"
        :produto="editando"
        :estabelecimentos="estabelecimentos"
        :categorias="categorias"
        modo="editar"
        :salvando="salvando"
        @salvar="salvarEdicao"
        @cancelar="modalEditar = false"
      />
    </AppModal>

    <!-- Modal de exclusão -->
    <AppModal
      v-model="modalExcluir"
      titulo="Excluir produto"
      subtitulo="Esta ação não pode ser desfeita"
      size="sm"
    >
      <div class="confirm-icon confirm-icon--danger">
        <i class="fa-solid fa-trash-can"></i>
      </div>

      <p class="confirm-text">
        Deseja realmente excluir o produto
        <strong>{{ excluindo?.nome }}</strong>?
      </p>

      <p class="confirm-hint">
        <i class="fa-solid fa-triangle-exclamation me-1"></i>
        O produto será removido permanentemente do catálogo.
      </p>

      <template #footer>
        <button
          type="button"
          class="btn btn-soft"
          :disabled="processandoExclusao"
          @click="modalExcluir = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-danger"
          :disabled="processandoExclusao"
          @click="confirmarExclusao"
        >
          <i
            class="fa-solid"
            :class="processandoExclusao ? 'fa-spinner spin' : 'fa-trash-can'"
          ></i>
          {{ processandoExclusao ? "Excluindo..." : "Excluir" }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
