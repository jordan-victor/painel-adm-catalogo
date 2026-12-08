<script setup>
import { ref } from "vue";
import { db, ref as dbRef, push, set } from "@/firebase";
import { useToast } from "@/composables/useToast";
import EstabelecimentoForm from "@/components/estabelecimentos/EstabelecimentoForm.vue";
import EditEstabelecimento from "@/components/estabelecimentos/EditEstabelecimento.vue";

const toast = useToast();

const aba = ref("cadastrar");
const salvando = ref(false);
const formKey = ref(0);
const totalEstabelecimentos = ref(0);

async function criarEstabelecimento(dados) {
  salvando.value = true;

  try {
    const empresaRef = dbRef(db, "estabelecimentos");
    const novoEstabelecimento = push(empresaRef);

    await set(novoEstabelecimento, {
      ...dados,
      criadoEm: new Date().toISOString(),
    });

    toast.sucesso(`"${dados.nome_empresa}" cadastrado com sucesso!`);

    // Remonta o formulário para limpar todos os campos
    formKey.value += 1;
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error("Erro ao cadastrar estabelecimento:", error);
    toast.erro("Não foi possível cadastrar o estabelecimento.");
  } finally {
    salvando.value = false;
  }
}
</script>

<template>
  <div>
    <div class="page-head">
      <div class="page-head__icon">
        <i class="fa-solid fa-store"></i>
      </div>
      <div>
        <h2>Gestão de estabelecimentos</h2>
        <p>
          Cadastre novos estabelecimentos ou atualize e exclua os já existentes.
        </p>
      </div>
      <div class="page-head__actions">
        <RouterLink to="/listaprodutos" class="btn btn-soft">
          <i class="fa-solid fa-burger"></i>
          Ver produtos
        </RouterLink>
        <button
          type="button"
          class="btn btn-soft--brand"
          @click="aba = aba === 'cadastrar' ? 'gerenciar' : 'cadastrar'"
        >
          <i
            class="fa-solid"
            :class="aba === 'cadastrar' ? 'fa-list-check' : 'fa-circle-plus'"
          ></i>
          {{ aba === "cadastrar" ? "Gerenciar cadastrados" : "Novo cadastro" }}
        </button>
      </div>
    </div>

    <div class="tabs" role="tablist" aria-label="Modo de gerenciamento">
      <button
        type="button"
        class="tab"
        :class="{ active: aba === 'cadastrar' }"
        role="tab"
        :aria-selected="aba === 'cadastrar'"
        @click="aba = 'cadastrar'"
      >
        <i class="fa-solid fa-circle-plus"></i>
        Cadastrar
      </button>

      <button
        type="button"
        class="tab"
        :class="{ active: aba === 'gerenciar' }"
        role="tab"
        :aria-selected="aba === 'gerenciar'"
        @click="aba = 'gerenciar'"
      >
        <i class="fa-solid fa-list-check"></i>
        Gerenciar
        <span v-if="totalEstabelecimentos" class="tab__count">
          {{ totalEstabelecimentos }}
        </span>
      </button>
    </div>

    <EstabelecimentoForm
      v-if="aba === 'cadastrar'"
      :key="formKey"
      modo="criar"
      :salvando="salvando"
      @salvar="criarEstabelecimento"
    />

    <EditEstabelecimento v-else @total="totalEstabelecimentos = $event" />
  </div>
</template>
