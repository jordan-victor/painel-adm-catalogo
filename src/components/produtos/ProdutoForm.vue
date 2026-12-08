<script setup>
import { computed, reactive, ref, watch } from "vue";
import { formatarMoeda } from "@/utils/horarios";

const props = defineProps({
  produto: { type: Object, default: null },
  estabelecimentos: { type: Array, default: () => [] },
  categorias: { type: Array, default: () => [] },
  modo: { type: String, default: "criar" },
  salvando: { type: Boolean, default: false },
});

const emit = defineEmits(["salvar", "cancelar"]);

const form = reactive({
  nome: "",
  categoria: "",
  estabelecimento: "",
  imagem: "",
  disponivel: "on",
  descricao: "",
  preco: "",
  proporcao: "",
});

const erros = ref([]);
const formRef = ref(null);

const opcoesEstabelecimento = computed(() => {
  const opcoes = props.estabelecimentos
    .filter((estabelecimento) => estabelecimento.nome_empresa)
    .map((estabelecimento) => ({
      valor: `${estabelecimento.nome_empresa}-${estabelecimento.endereco || ""}`,
      label: `${estabelecimento.nome_empresa}${
        estabelecimento.endereco ? ` — ${estabelecimento.endereco}` : ""
      }`,
    }));

  // Mantém o valor atual do produto mesmo que o estabelecimento tenha mudado
  if (
    form.estabelecimento &&
    !opcoes.some((opcao) => opcao.valor === form.estabelecimento)
  ) {
    opcoes.unshift({
      valor: form.estabelecimento,
      label: form.estabelecimento,
    });
  }

  return opcoes;
});

const precoFormatado = computed(() => formatarMoeda(form.preco));

function preencher() {
  const produto = props.produto;

  form.nome = produto?.nome || "";
  form.categoria = produto?.categoria || "";
  form.estabelecimento = produto?.estabelecimento || "";
  form.imagem = produto?.imagem || "";
  form.disponivel = produto?.disponivel === "off" ? "off" : "on";
  form.descricao = produto?.descricao || "";
  form.preco =
    produto?.preco !== undefined && produto?.preco !== null
      ? String(produto.preco)
      : "";
  form.proporcao = produto?.proporcao || "";
  erros.value = [];
}

watch(() => props.produto, preencher, { immediate: true });

function validar() {
  const lista = [];

  if (!form.nome.trim()) lista.push("Informe o nome do produto.");
  if (!form.estabelecimento) lista.push("Selecione o estabelecimento.");
  if (!form.categoria) lista.push("Selecione a categoria.");
  if (!form.descricao.trim()) lista.push("Informe uma descrição.");
  if (!form.proporcao.trim()) lista.push("Informe o tamanho ou a porção.");

  if (form.preco === "" || form.preco === null) {
    lista.push("Informe o preço.");
  } else if (Number(form.preco) < 0 || Number.isNaN(Number(form.preco))) {
    lista.push("Informe um preço válido.");
  }

  erros.value = lista;

  if (erros.value.length > 0) {
    setTimeout(() => {
      formRef.value
        ?.querySelector(".alert-soft")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  return erros.value.length === 0;
}

function submeter() {
  if (props.salvando || !validar()) return;

  emit("salvar", {
    nome: form.nome.trim(),
    categoria: form.categoria,
    estabelecimento: form.estabelecimento,
    imagem: form.imagem.trim(),
    disponivel: form.disponivel,
    descricao: form.descricao.trim(),
    preco: Number(form.preco),
    proporcao: form.proporcao.trim(),
  });
}
</script>

<template>
  <form ref="formRef" novalidate @submit.prevent="submeter">
    <div v-if="erros.length" class="alert-soft alert-soft--danger">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <div>
        <strong>Corrija os itens abaixo:</strong>
        <ul>
          <li v-for="erro in erros" :key="erro">{{ erro }}</li>
        </ul>
      </div>
    </div>

    <div class="form-grid">
      <div class="span-12">
        <label class="form-label" for="produto_estabelecimento">
          Estabelecimento <span class="req">*</span>
        </label>
        <select
          id="produto_estabelecimento"
          v-model="form.estabelecimento"
          class="form-select"
          required
        >
          <option value="" disabled>Selecione o estabelecimento</option>
          <option
            v-for="opcao in opcoesEstabelecimento"
            :key="opcao.valor"
            :value="opcao.valor"
          >
            {{ opcao.label }}
          </option>
        </select>
        <div v-if="estabelecimentos.length === 0" class="form-hint">
          Nenhum estabelecimento cadastrado. Cadastre um antes de criar produtos.
        </div>
      </div>

      <div class="span-8">
        <label class="form-label" for="produto_nome">
          Nome do produto <span class="req">*</span>
        </label>
        <input
          id="produto_nome"
          v-model="form.nome"
          type="text"
          class="form-control"
          placeholder="Ex.: Pizza de cupuaçu"
          required
        />
      </div>

      <div class="span-4">
        <label class="form-label" for="produto_categoria">
          Categoria <span class="req">*</span>
        </label>
        <select
          id="produto_categoria"
          v-model="form.categoria"
          class="form-select"
          required
        >
          <option value="" disabled>Selecionar</option>
          <option
            v-for="categoria in categorias"
            :key="categoria.id || categoria.categoria"
            :value="categoria.categoria"
          >
            {{ categoria.categoria }}
          </option>
        </select>
        <div v-if="categorias.length === 0" class="form-hint">
          Cadastre uma categoria primeiro.
        </div>
      </div>

      <div class="span-12">
        <label class="form-label" for="produto_descricao">
          Descrição <span class="req">*</span>
        </label>
        <textarea
          id="produto_descricao"
          v-model="form.descricao"
          class="form-control"
          placeholder="Descreva os ingredientes ou detalhes do produto"
          required
        ></textarea>
      </div>

      <div class="span-4">
        <label class="form-label" for="produto_preco">
          Preço (R$) <span class="req">*</span>
        </label>
        <input
          id="produto_preco"
          v-model="form.preco"
          type="number"
          min="0"
          step="0.01"
          class="form-control"
          placeholder="0,00"
          required
        />
        <div class="form-hint">Prévia: {{ precoFormatado }}</div>
      </div>

      <div class="span-4">
        <label class="form-label" for="produto_proporcao">
          Tamanho / porção <span class="req">*</span>
        </label>
        <input
          id="produto_proporcao"
          v-model="form.proporcao"
          type="text"
          class="form-control"
          placeholder="Ex.: 500g, 1L, Grande"
          required
        />
      </div>

      <div class="span-4">
        <label class="form-label" for="produto_imagem">Imagem (URL)</label>
        <input
          id="produto_imagem"
          v-model="form.imagem"
          type="url"
          class="form-control"
          placeholder="https://exemplo.com/foto.jpg"
        />
      </div>

      <div class="span-12">
        <label class="form-label d-block">Disponibilidade</label>
        <div class="d-flex gap-2 flex-wrap">
          <button
            type="button"
            class="pay-chip"
            :class="{ active: form.disponivel === 'on' }"
            @click="form.disponivel = 'on'"
          >
            <span class="pay-chip__icon">
              <i class="fa-solid fa-circle-check"></i>
            </span>
            <span>Disponível</span>
            <i class="fa-solid fa-check pay-chip__check"></i>
          </button>

          <button
            type="button"
            class="pay-chip"
            :class="{ active: form.disponivel === 'off' }"
            @click="form.disponivel = 'off'"
          >
            <span class="pay-chip__icon">
              <i class="fa-solid fa-circle-xmark"></i>
            </span>
            <span>Indisponível</span>
            <i class="fa-solid fa-check pay-chip__check"></i>
          </button>
        </div>
      </div>

      <div v-if="form.imagem" class="span-12">
        <div class="d-flex align-items-center gap-3 p-2 border rounded">
          <img
            :src="form.imagem"
            alt="Prévia da imagem do produto"
            style="width: 56px; height: 56px; object-fit: cover; border-radius: 10px"
          />
          <span class="muted">Prévia da imagem</span>
        </div>
      </div>
    </div>

    <div class="form-actions mt-3">
      <button
        v-if="modo === 'editar'"
        type="button"
        class="btn btn-soft"
        :disabled="salvando"
        @click="emit('cancelar')"
      >
        Cancelar
      </button>
      <button type="submit" class="btn btn-brand" :disabled="salvando">
        <i v-if="salvando" class="fa-solid fa-spinner spin"></i>
        <i v-else class="fa-solid" :class="modo === 'editar' ? 'fa-floppy-disk' : 'fa-circle-plus'"></i>
        {{
          salvando
            ? "Salvando..."
            : modo === "editar"
            ? "Salvar alterações"
            : "Adicionar produto"
        }}
      </button>
    </div>
  </form>
</template>
