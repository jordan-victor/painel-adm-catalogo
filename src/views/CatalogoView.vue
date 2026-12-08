<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  db,
  ref as dbRef,
  push,
  set,
  update,
  remove,
  onValue,
} from "@/firebase";
import { useToast } from "@/composables/useToast";
import ProdutoForm from "@/components/produtos/ProdutoForm.vue";
import AppModal from "@/components/ui/AppModal.vue";

const toast = useToast();

const estabelecimentos = ref([]);
const categorias = ref([]);
const produtos = ref([]);
const carregando = ref(true);

const novaCategoria = ref("");
const criandoCategoria = ref(false);

const categoriaEditando = ref(null);
const modalEditarCategoria = ref(false);
const nomeCategoriaEditada = ref("");
const salvandoCategoria = ref(false);

const categoriaExcluindo = ref(null);
const modalExcluirCategoria = ref(false);
const excluindoCategoria = ref(false);

const salvandoProduto = ref(false);
const produtoFormKey = ref(0);

const inscricoes = [];

onMounted(() => {
  const fontes = [
    ["estabelecimentos", estabelecimentos],
    ["categorias", categorias],
    ["produtos", produtos],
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

const produtosPorCategoria = computed(() => {
  const mapa = {};
  produtos.value.forEach((produto) => {
    if (!produto.categoria) return;
    mapa[produto.categoria] = (mapa[produto.categoria] || 0) + 1;
  });
  return mapa;
});

function totalCategoria(nome) {
  return produtosPorCategoria.value[nome] || 0;
}

async function criarCategoria() {
  const nome = novaCategoria.value.trim();

  if (!nome) {
    toast.aviso("Informe o nome da categoria.");
    return;
  }

  const duplicada = categorias.value.some(
    (categoria) =>
      String(categoria.categoria).toLowerCase() === nome.toLowerCase()
  );

  if (duplicada) {
    toast.aviso("Essa categoria já está cadastrada.");
    return;
  }

  criandoCategoria.value = true;

  try {
    const categoriaRef = dbRef(db, "categorias");
    const nova = push(categoriaRef);

    await set(nova, {
      categoria: nome,
      criadoEm: new Date().toISOString(),
    });

    toast.sucesso(`Categoria "${nome}" cadastrada!`);
    novaCategoria.value = "";
  } catch (error) {
    console.error("Erro ao cadastrar categoria:", error);
    toast.erro("Não foi possível cadastrar a categoria.");
  } finally {
    criandoCategoria.value = false;
  }
}

function abrirEdicaoCategoria(categoria) {
  categoriaEditando.value = categoria;
  nomeCategoriaEditada.value = categoria.categoria;
  modalEditarCategoria.value = true;
}

async function salvarCategoria() {
  if (!categoriaEditando.value) return;

  const nome = nomeCategoriaEditada.value.trim();

  if (!nome) {
    toast.aviso("Informe o nome da categoria.");
    return;
  }

  const duplicada = categorias.value.some(
    (categoria) =>
      categoria.id !== categoriaEditando.value.id &&
      String(categoria.categoria).toLowerCase() === nome.toLowerCase()
  );

  if (duplicada) {
    toast.aviso("Já existe outra categoria com esse nome.");
    return;
  }

  salvandoCategoria.value = true;

  try {
    const nomeAntigo = categoriaEditando.value.categoria;

    await update(dbRef(db, `categorias/${categoriaEditando.value.id}`), {
      categoria: nome,
      atualizadoEm: new Date().toISOString(),
    });

    // Mantém os produtos sincronizados com o novo nome da categoria
    if (nomeAntigo !== nome) {
      const vinculados = produtos.value.filter(
        (produto) => produto.categoria === nomeAntigo
      );

      await Promise.all(
        vinculados.map((produto) =>
          update(dbRef(db, `produtos/${produto.id}`), { categoria: nome })
        )
      );
    }

    toast.sucesso("Categoria atualizada com sucesso!");
    modalEditarCategoria.value = false;
  } catch (error) {
    console.error("Erro ao atualizar categoria:", error);
    toast.erro("Não foi possível atualizar a categoria.");
  } finally {
    salvandoCategoria.value = false;
  }
}

function abrirExclusaoCategoria(categoria) {
  categoriaExcluindo.value = categoria;
  modalExcluirCategoria.value = true;
}

async function confirmarExclusaoCategoria() {
  if (!categoriaExcluindo.value) return;

  excluindoCategoria.value = true;

  try {
    await remove(dbRef(db, `categorias/${categoriaExcluindo.value.id}`));

    const total = totalCategoria(categoriaExcluindo.value.categoria);

    toast.sucesso(
      total > 0
        ? `Categoria removida. ${total} produto(s) continuam cadastrados.`
        : "Categoria removida com sucesso!"
    );

    modalExcluirCategoria.value = false;
  } catch (error) {
    console.error("Erro ao excluir categoria:", error);
    toast.erro("Não foi possível excluir a categoria.");
  } finally {
    excluindoCategoria.value = false;
  }
}

async function criarProduto(dados) {
  salvandoProduto.value = true;

  try {
    const produtosRef = dbRef(db, "produtos");
    const novoProduto = push(produtosRef);

    await set(novoProduto, {
      ...dados,
      criadoEm: new Date().toISOString(),
    });

    toast.sucesso(`Produto "${dados.nome}" cadastrado com sucesso!`);
    produtoFormKey.value += 1;
  } catch (error) {
    console.error("Erro ao cadastrar produto:", error);
    toast.erro("Não foi possível cadastrar o produto.");
  } finally {
    salvandoProduto.value = false;
  }
}
</script>

<template>
  <div>
    <div class="page-head">
      <div class="page-head__icon">
        <i class="fa-solid fa-book-open"></i>
      </div>
      <div>
        <h2>Catálogo digital</h2>
        <p>Organize as categorias e cadastre os produtos do seu catálogo.</p>
      </div>
      <div class="page-head__actions">
        <RouterLink to="/listaprodutos" class="btn btn-soft">
          <i class="fa-solid fa-table-list"></i>
          Visualizar produtos
        </RouterLink>
      </div>
    </div>

    <div class="two-col">
      <!-- Categorias -->
      <section class="panel">
        <header class="panel__head">
          <div>
            <h3 class="panel__title">Categorias</h3>
            <p class="panel__sub">
              {{ categorias.length }} categoria(s) cadastrada(s)
            </p>
          </div>
        </header>

        <div class="panel__body">
          <form class="mb-3" @submit.prevent="criarCategoria">
            <label class="form-label" for="nova_categoria">
              Nova categoria <span class="req">*</span>
            </label>
            <div class="d-flex gap-2">
              <input
                id="nova_categoria"
                v-model="novaCategoria"
                type="text"
                class="form-control"
                placeholder="Ex.: Bebidas, Sobremesas..."
              />
              <button
                type="submit"
                class="btn btn-brand"
                :disabled="criandoCategoria"
              >
                <i
                  class="fa-solid"
                  :class="criandoCategoria ? 'fa-spinner spin' : 'fa-plus'"
                ></i>
                Adicionar
              </button>
            </div>
          </form>

          <div v-if="categorias.length" class="category-list">
            <div
              v-for="categoria in categorias"
              :key="categoria.id"
              class="category-item"
            >
              <div
                class="pay-chip__icon"
                style="width: 30px; height: 30px; flex: 0 0 auto"
              >
                <i class="fa-solid fa-tag"></i>
              </div>
              <span class="category-item__name">{{ categoria.categoria }}</span>
              <span class="category-item__count">
                {{ totalCategoria(categoria.categoria) }} produto(s)
              </span>
              <div class="category-item__actions">
                <button
                  type="button"
                  class="btn-icon"
                  style="width: 30px; height: 30px"
                  title="Renomear categoria"
                  @click="abrirEdicaoCategoria(categoria)"
                >
                  <i class="fa-solid fa-pen"></i>
                </button>
                <button
                  type="button"
                  class="btn-icon btn-icon--danger"
                  style="width: 30px; height: 30px"
                  title="Excluir categoria"
                  @click="abrirExclusaoCategoria(categoria)"
                >
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
          </div>

          <div v-else-if="!carregando" class="empty-state" style="padding: 30px 18px">
            <div class="empty-state__icon">
              <i class="fa-solid fa-tags"></i>
            </div>
            <h3>Nenhuma categoria</h3>
            <p>Crie a primeira categoria para organizar os produtos.</p>
          </div>
        </div>
      </section>

      <!-- Novo produto -->
      <section class="panel">
        <header class="panel__head">
          <div>
            <h3 class="panel__title">Novo produto</h3>
            <p class="panel__sub">Adicione um item ao catálogo</p>
          </div>
        </header>

        <div class="panel__body">
          <div v-if="estabelecimentos.length === 0" class="alert-soft alert-soft--info">
            <i class="fa-solid fa-circle-info"></i>
            <div>
              Cadastre um estabelecimento antes de criar produtos.
              <RouterLink to="/cadastro" class="fw-bold">Cadastrar agora</RouterLink>
            </div>
          </div>

          <div v-else-if="categorias.length === 0" class="alert-soft alert-soft--info">
            <i class="fa-solid fa-circle-info"></i>
            <div>
              Crie pelo menos uma categoria para cadastrar produtos.
            </div>
          </div>

          <ProdutoForm
            :key="produtoFormKey"
            modo="criar"
            :estabelecimentos="estabelecimentos"
            :categorias="categorias"
            :salvando="salvandoProduto"
            @salvar="criarProduto"
          />
        </div>
      </section>
    </div>

    <!-- Modal renomear categoria -->
    <AppModal
      v-model="modalEditarCategoria"
      titulo="Renomear categoria"
      subtitulo="Os produtos vinculados serão atualizados automaticamente"
      size="sm"
    >
      <label class="form-label" for="categoria_nome">Nome da categoria</label>
      <input
        id="categoria_nome"
        v-model="nomeCategoriaEditada"
        type="text"
        class="form-control"
        @keydown.enter.prevent="salvarCategoria"
      />

      <template #footer>
        <button
          type="button"
          class="btn btn-soft"
          :disabled="salvandoCategoria"
          @click="modalEditarCategoria = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-brand"
          :disabled="salvandoCategoria"
          @click="salvarCategoria"
        >
          <i
            class="fa-solid"
            :class="salvandoCategoria ? 'fa-spinner spin' : 'fa-floppy-disk'"
          ></i>
          {{ salvandoCategoria ? "Salvando..." : "Salvar" }}
        </button>
      </template>
    </AppModal>

    <!-- Modal excluir categoria -->
    <AppModal
      v-model="modalExcluirCategoria"
      titulo="Excluir categoria"
      subtitulo="Esta ação não pode ser desfeita"
      size="sm"
    >
      <div class="confirm-icon confirm-icon--danger">
        <i class="fa-solid fa-trash-can"></i>
      </div>

      <p class="confirm-text">
        Deseja realmente excluir a categoria
        <strong>{{ categoriaExcluindo?.categoria }}</strong>?
      </p>

      <p
        v-if="categoriaExcluindo && totalCategoria(categoriaExcluindo.categoria) > 0"
        class="confirm-hint"
      >
        <i class="fa-solid fa-triangle-exclamation me-1"></i>
        Existem
        {{ totalCategoria(categoriaExcluindo.categoria) }}
        produto(s) nesta categoria. Eles continuarão cadastrados, mas ficarão sem
        uma categoria válida.
      </p>

      <template #footer>
        <button
          type="button"
          class="btn btn-soft"
          :disabled="excluindoCategoria"
          @click="modalExcluirCategoria = false"
        >
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-danger"
          :disabled="excluindoCategoria"
          @click="confirmarExclusaoCategoria"
        >
          <i
            class="fa-solid"
            :class="excluindoCategoria ? 'fa-spinner spin' : 'fa-trash-can'"
          ></i>
          {{ excluindoCategoria ? "Excluindo..." : "Excluir" }}
        </button>
      </template>
    </AppModal>
  </div>
</template>
