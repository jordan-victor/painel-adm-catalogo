<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { db, ref as dbRef, onValue, update, remove, get } from "@/firebase";
import {
  ABREVIACOES_DIAS,
  DIAS_EXIBICAO,
  estaAbertoAgora,
  horariosDoDia,
  resumoHorariosHoje,
} from "@/utils/horarios";
import { useToast } from "@/composables/useToast";
import EstabelecimentoForm from "./EstabelecimentoForm.vue";
import AppModal from "@/components/ui/AppModal.vue";

const emit = defineEmits(["total"]);
const toast = useToast();

const estabelecimentos = ref([]);
const carregando = ref(true);
const busca = ref("");
const agora = ref(new Date());

const modalEditar = ref(false);
const editando = ref(null);
const salvando = ref(false);

const modalExcluir = ref(false);
const excluindo = ref(null);
const processandoExclusao = ref(false);

let desinscrever = null;
let intervalo = null;

onMounted(() => {
  const estabelecimentosRef = dbRef(db, "estabelecimentos");

  desinscrever = onValue(estabelecimentosRef, (snapshot) => {
    const dados = snapshot.val();

    estabelecimentos.value = dados
      ? Object.entries(dados).map(([id, info]) => ({ id, ...info }))
      : [];

    carregando.value = false;
    emit("total", estabelecimentos.value.length);
  });

  intervalo = setInterval(() => {
    agora.value = new Date();
  }, 30000);
});

onBeforeUnmount(() => {
  if (desinscrever) desinscrever();
  if (intervalo) clearInterval(intervalo);
});

const diaHoje = computed(() => {
  const dias = [
    "domingo",
    "segunda-feira",
    "terça-feira",
    "quarta-feira",
    "quinta-feira",
    "sexta-feira",
    "sábado",
  ];
  return dias[agora.value.getDay()];
});

const filtrados = computed(() => {
  const termo = busca.value.trim().toLowerCase();
  if (!termo) return estabelecimentos.value;

  return estabelecimentos.value.filter((estabelecimento) =>
    [
      estabelecimento.nome_empresa,
      estabelecimento.endereco,
      estabelecimento.admin,
      estabelecimento.descricao,
    ]
      .filter(Boolean)
      .some((valor) => String(valor).toLowerCase().includes(termo))
  );
});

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

function pagamentos(estabelecimento) {
  const valor = estabelecimento.tp_pag;
  if (Array.isArray(valor)) return valor.filter(Boolean);
  if (typeof valor === "string" && valor.trim()) return [valor.trim()];
  return [];
}

function horariosDia(estabelecimento, dia) {
  return horariosDoDia(estabelecimento.dias_func, dia);
}

function resumoHoje(estabelecimento) {
  return resumoHorariosHoje(estabelecimento.dias_func, agora.value);
}

function abrirEdicao(estabelecimento) {
  editando.value = estabelecimento;
  modalEditar.value = true;
}

async function salvarEdicao(dados) {
  if (!editando.value) return;

  salvando.value = true;

  try {
    await update(dbRef(db, `estabelecimentos/${editando.value.id}`), {
      ...dados,
      atualizadoEm: new Date().toISOString(),
    });

    toast.sucesso("Estabelecimento atualizado com sucesso!");
    modalEditar.value = false;
  } catch (error) {
    console.error("Erro ao atualizar estabelecimento:", error);
    toast.erro("Não foi possível atualizar o estabelecimento.");
  } finally {
    salvando.value = false;
  }
}

function abrirExclusao(estabelecimento) {
  excluindo.value = estabelecimento;
  modalExcluir.value = true;
}

async function confirmarExclusao() {
  if (!excluindo.value) return;

  processandoExclusao.value = true;

  try {
    const produtosSnapshot = await get(dbRef(db, "produtos"));
    const produtos = produtosSnapshot.val() || {};
    const chave = `${excluindo.value.nome_empresa}-${excluindo.value.endereco}`;

    const produtosVinculados = Object.entries(produtos).filter(
      ([, produto]) => produto?.estabelecimento === chave
    );

    if (produtosVinculados.length > 0) {
      await Promise.all(
        produtosVinculados.map(([id]) => remove(dbRef(db, `produtos/${id}`)))
      );
    }

    await remove(dbRef(db, `estabelecimentos/${excluindo.value.id}`));

    const complemento =
      produtosVinculados.length > 0
        ? ` e ${produtosVinculados.length} produto(s) vinculado(s)`
        : "";

    toast.sucesso(
      `"${excluindo.value.nome_empresa}" foi excluído${complemento}.`
    );
    modalExcluir.value = false;
  } catch (error) {
    console.error("Erro ao excluir estabelecimento:", error);
    toast.erro("Não foi possível excluir o estabelecimento.");
  } finally {
    processandoExclusao.value = false;
  }
}
</script>

<template>
  <div>
    <div class="list-toolbar">
      <div class="search-box">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input
          v-model="busca"
          type="search"
          placeholder="Buscar por nome, endereço ou administrador..."
          aria-label="Buscar estabelecimentos"
        />
      </div>

      <span class="muted">
        {{ filtrados.length }} de {{ estabelecimentos.length }} estabelecimento(s)
      </span>
    </div>

    <div v-if="carregando" class="empty-state">
      <div class="empty-state__icon">
        <i class="fa-solid fa-spinner spin"></i>
      </div>
      <h3>Carregando estabelecimentos</h3>
      <p>Sincronizando os dados com o Firebase...</p>
    </div>

    <div v-else-if="estabelecimentos.length === 0" class="empty-state">
      <div class="empty-state__icon">
        <i class="fa-solid fa-store-slash"></i>
      </div>
      <h3>Nenhum estabelecimento cadastrado</h3>
      <p>
        Cadastre o primeiro estabelecimento para começar a montar o catálogo
        digital.
      </p>
    </div>

    <div v-else-if="filtrados.length === 0" class="empty-state">
      <div class="empty-state__icon">
        <i class="fa-solid fa-magnifying-glass"></i>
      </div>
      <h3>Nenhum resultado encontrado</h3>
      <p>Tente buscar por outro nome, endereço ou administrador.</p>
    </div>

    <div v-else class="estab-grid">
      <article
        v-for="estabelecimento in filtrados"
        :key="estabelecimento.id"
        class="estab-card"
      >
        <div class="estab-card__head">
          <div class="estab-card__logo">
            <img
              v-if="estabelecimento.logo"
              :src="estabelecimento.logo"
              :alt="`Logo de ${estabelecimento.nome_empresa}`"
            />
            <span v-else>{{ iniciais(estabelecimento.nome_empresa) }}</span>
          </div>

          <div class="flex-grow-1 min-w-0">
            <h3 class="estab-card__title">
              {{ estabelecimento.nome_empresa }}
            </h3>
            <div class="estab-card__meta">
              <span>
                <i class="fa-solid fa-user-shield me-1"></i>
                {{ estabelecimento.admin || "Sem administrador" }}
              </span>
            </div>
          </div>

          <span
            class="badge-soft"
            :class="estaAberto(estabelecimento) ? 'badge-soft--success' : 'badge-soft--danger'"
          >
            <span
              class="dot"
              :class="{ 'dot--pulse': estaAberto(estabelecimento) }"
            ></span>
            {{ estaAberto(estabelecimento) ? "Aberto" : "Fechado" }}
          </span>
        </div>

        <div class="estab-card__body">
          <p class="estab-card__desc">
            {{ estabelecimento.descricao || "Sem descrição cadastrada." }}
          </p>

          <div class="estab-card__row">
            <i class="fa-solid fa-location-dot"></i>
            <span>{{ estabelecimento.endereco || "Endereço não informado" }}</span>
          </div>

          <div class="estab-card__row">
            <i class="fa-regular fa-clock"></i>
            <span>{{ resumoHoje(estabelecimento) }}</span>
          </div>

          <div v-if="estabelecimento.telefone" class="estab-card__row">
            <i class="fa-solid fa-phone"></i>
            <span>{{ estabelecimento.telefone }}</span>
          </div>

          <div class="estab-card__row">
            <i class="fa-solid fa-bag-shopping"></i>
            <span>
              {{
                estabelecimento.op_retirada === "sim"
                  ? "Aceita retirada no local"
                  : "Não aceita retirada"
              }}
            </span>
          </div>

          <div class="estab-card__pay">
            <span
              v-for="tipo in pagamentos(estabelecimento).slice(0, 3)"
              :key="tipo"
              class="badge-soft badge-soft--brand"
            >
              {{ tipo }}
            </span>
            <span
              v-if="pagamentos(estabelecimento).length > 3"
              class="badge-soft badge-soft--muted"
            >
              +{{ pagamentos(estabelecimento).length - 3 }}
            </span>
            <span
              v-if="pagamentos(estabelecimento).length === 0"
              class="badge-soft badge-soft--muted"
            >
              Sem formas de pagamento
            </span>
          </div>

          <details class="week">
            <summary>
              <i class="fa-solid fa-chevron-right"></i>
              Horários da semana
            </summary>

            <div class="week-grid">
              <div
                v-for="dia in DIAS_EXIBICAO"
                :key="dia"
                class="week-day"
                :class="{ 'week-day--today': dia === diaHoje }"
              >
                <strong>{{ ABREVIACOES_DIAS[dia] }}</strong>
                <span v-if="horariosDia(estabelecimento, dia).length">
                  <span
                    v-for="(horario, indice) in horariosDia(estabelecimento, dia)"
                    :key="indice"
                  >
                    {{ horario.horaIni }}–{{ horario.horaFim }}
                  </span>
                </span>
                <span v-else>—</span>
              </div>
            </div>
          </details>
        </div>

        <div class="estab-card__foot">
          <button
            type="button"
            class="btn btn-sm btn-soft--brand"
            @click="abrirEdicao(estabelecimento)"
          >
            <i class="fa-solid fa-pen-to-square"></i>
            Editar
          </button>
          <button
            type="button"
            class="btn btn-sm btn-soft--danger"
            @click="abrirExclusao(estabelecimento)"
          >
            <i class="fa-solid fa-trash-can"></i>
            Excluir
          </button>
        </div>
      </article>
    </div>

    <!-- Modal de edição -->
    <AppModal
      v-model="modalEditar"
      titulo="Editar estabelecimento"
      :subtitulo="editando?.nome_empresa"
      size="lg"
    >
      <EstabelecimentoForm
        :key="editando?.id"
        :estabelecimento="editando"
        modo="editar"
        :salvando="salvando"
        @salvar="salvarEdicao"
        @cancelar="modalEditar = false"
      />
    </AppModal>

    <!-- Modal de exclusão -->
    <AppModal
      v-model="modalExcluir"
      titulo="Excluir estabelecimento"
      subtitulo="Esta ação não pode ser desfeita"
      size="sm"
    >
      <div class="confirm-icon confirm-icon--danger">
        <i class="fa-solid fa-trash-can"></i>
      </div>

      <p class="confirm-text">
        Deseja realmente excluir
        <strong>{{ excluindo?.nome_empresa }}</strong>?
      </p>

      <p class="confirm-hint">
        <i class="fa-solid fa-triangle-exclamation me-1"></i>
        Os produtos vinculados a este estabelecimento também serão removidos do
        catálogo.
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
