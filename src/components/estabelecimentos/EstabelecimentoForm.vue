<script setup>
import { reactive, ref, watch } from "vue";
import { DIAS_EXIBICAO, horariosUnicos } from "@/utils/horarios";
import { useToast } from "@/composables/useToast";

const props = defineProps({
  estabelecimento: { type: Object, default: null },
  modo: { type: String, default: "criar" },
  salvando: { type: Boolean, default: false },
});

const emit = defineEmits(["salvar", "cancelar"]);
const toast = useToast();

const PAGAMENTOS_PADRAO = [
  { valor: "Dinheiro", icone: "fa-money-bill-wave" },
  { valor: "Pix", icone: "fa-pix" },
  { valor: "Cartão de Débito", icone: "fa-credit-card" },
  { valor: "Cartão de Crédito", icone: "fa-credit-card" },
  { valor: "Boleto", icone: "fa-barcode" },
  { valor: "Cartão-benefício", icone: "fa-id-card" },
  { valor: "Carteiras digitais", icone: "fa-wallet" },
  { valor: "WhatsApp Pay", icone: "fa-whatsapp" },
  { valor: "Transferência bancária", icone: "fa-building-columns" },
  { valor: "Link de pagamento", icone: "fa-link" },
  { valor: "Crediário", icone: "fa-file-invoice-dollar" },
  { valor: "Vale-presente", icone: "fa-gift" },
];

const form = reactive({
  nome_empresa: "",
  descricao: "",
  cnpj_cpf: "",
  admin: "",
  op_retirada: "sim",
  logo: "",
  endereco: "",
  email: "",
  telefone: "",
  rede_social: "",
  tp_pag: [],
});

const dias = ref(montarDias(null));
const opcoesPagamento = ref([...PAGAMENTOS_PADRAO]);
const novoPagamento = ref("");
const erros = ref([]);
const horaTodosIni = ref("08:00");
const horaTodosFim = ref("18:00");
const formRef = ref(null);

function montarDias(estabelecimento) {
  return DIAS_EXIBICAO.map((nomeDia) => {
    const existente = (estabelecimento?.dias_func || []).find(
      (dia) => dia.dia === nomeDia
    );
    const horarios = (existente?.horarios || [])
      .filter((horario) => horario && horario.horaIni && horario.horaFim)
      .map((horario) => ({
        horaIni: horario.horaIni,
        horaFim: horario.horaFim,
      }));

    return {
      dia: nomeDia,
      aberto: horarios.length > 0,
      horarios:
        horarios.length > 0
          ? horarios
          : [{ horaIni: "08:00", horaFim: "18:00" }],
    };
  });
}

function normalizarPagamentos(valor) {
  if (Array.isArray(valor)) {
    return valor.filter((item) => typeof item === "string" && item.trim());
  }
  if (typeof valor === "string" && valor.trim()) return [valor.trim()];
  return [];
}

function preencher() {
  const estabelecimento = props.estabelecimento;

  form.nome_empresa = estabelecimento?.nome_empresa || "";
  form.descricao = estabelecimento?.descricao || "";
  form.cnpj_cpf = estabelecimento?.cnpj_cpf ? String(estabelecimento.cnpj_cpf) : "";
  form.admin = estabelecimento?.admin || "";
  form.op_retirada = estabelecimento?.op_retirada === "nao" ? "nao" : "sim";
  form.logo = estabelecimento?.logo || "";
  form.endereco = estabelecimento?.endereco || "";
  form.email = estabelecimento?.email || "";
  form.telefone = estabelecimento?.telefone ? String(estabelecimento.telefone) : "";
  form.rede_social = estabelecimento?.rede_social || "";
  form.tp_pag = normalizarPagamentos(estabelecimento?.tp_pag);

  // Recria as opções padrão e adiciona tipos personalizados já salvos
  opcoesPagamento.value = [...PAGAMENTOS_PADRAO];
  form.tp_pag.forEach((valor) => {
    if (!opcoesPagamento.value.some((opcao) => opcao.valor === valor)) {
      opcoesPagamento.value.push({
        valor,
        icone: "fa-circle-plus",
        personalizado: true,
      });
    }
  });

  dias.value = montarDias(estabelecimento);
  novoPagamento.value = "";
  erros.value = [];
}

watch(() => props.estabelecimento, preencher, { immediate: true });

function alternarPagamento(valor) {
  const indice = form.tp_pag.indexOf(valor);
  if (indice > -1) {
    form.tp_pag.splice(indice, 1);
  } else {
    form.tp_pag.push(valor);
  }
}

function adicionarPagamento() {
  const valor = novoPagamento.value.trim();
  if (!valor) return;

  const existente = opcoesPagamento.value.find(
    (opcao) => opcao.valor.toLowerCase() === valor.toLowerCase()
  );

  if (existente) {
    if (!form.tp_pag.includes(existente.valor)) {
      form.tp_pag.push(existente.valor);
    }
  } else {
    opcoesPagamento.value.push({
      valor,
      icone: "fa-circle-plus",
      personalizado: true,
    });
    form.tp_pag.push(valor);
  }

  novoPagamento.value = "";
}

function adicionarHorario(dia) {
  dia.horarios.push({ horaIni: "08:00", horaFim: "18:00" });
}

function removerHorario(dia, indice) {
  dia.horarios.splice(indice, 1);
  if (dia.horarios.length === 0) {
    dia.aberto = false;
  }
}

function marcarTodos() {
  dias.value.forEach((dia) => {
    dia.aberto = true;
    if (dia.horarios.length === 0) {
      dia.horarios.push({ horaIni: "08:00", horaFim: "18:00" });
    }
  });
}

function marcarSegundaSexta() {
  const diasUteis = [
    "segunda-feira",
    "terça-feira",
    "quarta-feira",
    "quinta-feira",
    "sexta-feira",
  ];

  dias.value.forEach((dia) => {
    dia.aberto = diasUteis.includes(dia.dia);
    if (dia.aberto && dia.horarios.length === 0) {
      dia.horarios.push({ horaIni: "08:00", horaFim: "18:00" });
    }
  });
}

function aplicarHorarioTodos() {
  if (!horaTodosIni.value || !horaTodosFim.value) {
    toast.aviso("Informe o horário de início e de término.");
    return;
  }

  if (horaTodosIni.value === horaTodosFim.value) {
    toast.aviso("O horário de início e de término não podem ser iguais.");
    return;
  }

  const abertos = dias.value.filter((dia) => dia.aberto);
  if (abertos.length === 0) {
    toast.aviso("Ative pelo menos um dia antes de aplicar o horário.");
    return;
  }

  abertos.forEach((dia) => {
    dia.horarios = [
      { horaIni: horaTodosIni.value, horaFim: horaTodosFim.value },
    ];
  });

  toast.sucesso(`Horário aplicado em ${abertos.length} dia(s).`, 2500);
}

function validar() {
  const lista = [];

  if (!form.nome_empresa.trim()) lista.push("Informe a razão social.");
  if (!form.descricao.trim()) lista.push("Informe uma descrição.");
  if (!String(form.cnpj_cpf).trim()) lista.push("Informe o CNPJ ou CPF.");
  if (!form.admin.trim()) lista.push("Informe o administrador responsável.");
  if (!form.endereco.trim()) lista.push("Informe o endereço.");
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    lista.push("Informe um e-mail válido.");
  }

  const diasAbertos = dias.value.filter((dia) => dia.aberto);

  if (diasAbertos.length === 0) {
    lista.push("Ative pelo menos um dia de funcionamento.");
  }

  diasAbertos.forEach((dia) => {
    if (dia.horarios.length === 0) {
      lista.push(`Adicione pelo menos um horário para ${dia.dia}.`);
      return;
    }

    dia.horarios.forEach((horario) => {
      if (!horario.horaIni || !horario.horaFim) {
        lista.push(`Preencha os horários de ${dia.dia}.`);
      } else if (horario.horaIni === horario.horaFim) {
        lista.push(
          `Em ${dia.dia}, o horário de início e de término não podem ser iguais.`
        );
      }
    });
  });

  if (form.tp_pag.length === 0) {
    lista.push("Selecione pelo menos uma forma de pagamento.");
  }

  erros.value = [...new Set(lista)];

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
  if (props.salvando) return;
  if (!validar()) {
    toast.erro("Existem campos pendentes no formulário.");
    return;
  }

  const diasFunc = dias.value
    .filter((dia) => dia.aberto && dia.horarios.length > 0)
    .map((dia) => ({
      dia: dia.dia,
      horarios: dia.horarios.map((horario) => ({
        horaIni: horario.horaIni,
        horaFim: horario.horaFim,
      })),
    }));

  emit("salvar", {
    nome_empresa: form.nome_empresa.trim(),
    descricao: form.descricao.trim(),
    cnpj_cpf: String(form.cnpj_cpf).trim(),
    admin: form.admin.trim(),
    op_retirada: form.op_retirada,
    logo: form.logo.trim(),
    endereco: form.endereco.trim(),
    email: form.email.trim(),
    telefone: String(form.telefone).trim(),
    rede_social: form.rede_social.trim(),
    tp_pag: [...form.tp_pag],
    dias_func: diasFunc,
    horarios: horariosUnicos(diasFunc),
  });
}
</script>

<template>
  <form ref="formRef" novalidate @submit.prevent="submeter">
    <div v-if="erros.length" class="alert-soft alert-soft--danger">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <div>
        <strong>Corrija os itens abaixo para continuar:</strong>
        <ul>
          <li v-for="erro in erros" :key="erro">{{ erro }}</li>
        </ul>
      </div>
    </div>

    <!-- Sobre o estabelecimento -->
    <section class="form-section">
      <div class="form-section__head">
        <div class="ico"><i class="fa-solid fa-store"></i></div>
        <div>
          <h3>Sobre o estabelecimento</h3>
          <p>Informações principais exibidas no catálogo</p>
        </div>
      </div>

      <div class="form-grid">
        <div class="span-8">
          <label class="form-label" for="nome_empresa">
            Razão social <span class="req">*</span>
          </label>
          <input
            id="nome_empresa"
            v-model="form.nome_empresa"
            type="text"
            class="form-control"
            placeholder="Nome da empresa"
            required
          />
        </div>

        <div class="span-4">
          <label class="form-label" for="cnpj_cpf">
            CNPJ ou CPF <span class="req">*</span>
          </label>
          <input
            id="cnpj_cpf"
            v-model="form.cnpj_cpf"
            type="text"
            inputmode="numeric"
            class="form-control"
            placeholder="Somente números"
            required
          />
        </div>

        <div class="span-12">
          <label class="form-label" for="descricao">
            Descrição <span class="req">*</span>
          </label>
          <textarea
            id="descricao"
            v-model="form.descricao"
            class="form-control"
            placeholder="Descreva o seu estabelecimento"
            required
          ></textarea>
        </div>

        <div class="span-6">
          <label class="form-label" for="admin">
            Administrador(a) <span class="req">*</span>
          </label>
          <input
            id="admin"
            v-model="form.admin"
            type="text"
            class="form-control"
            placeholder="Responsável pelo painel"
            required
          />
        </div>

        <div class="span-6">
          <label class="form-label" for="op_retirada">
            Retirada no local? <span class="req">*</span>
          </label>
          <select
            id="op_retirada"
            v-model="form.op_retirada"
            class="form-select"
            required
          >
            <option value="sim">Sim, aceita retirada</option>
            <option value="nao">Não aceita retirada</option>
          </select>
        </div>

        <div class="span-12">
          <label class="form-label" for="logo">Logo da empresa</label>
          <input
            id="logo"
            v-model="form.logo"
            type="url"
            class="form-control"
            placeholder="https://exemplo.com/logo.png"
          />
          <div class="form-hint">
            Informe a URL pública de uma imagem. Exibida nos cards do painel.
          </div>
        </div>
      </div>
    </section>

    <!-- Formas de pagamento -->
    <section class="form-section">
      <div class="form-section__head">
        <div class="ico"><i class="fa-solid fa-credit-card"></i></div>
        <div>
          <h3>Formas de pagamento aceitas <span class="req">*</span></h3>
          <p>Selecione todas as opções disponíveis no estabelecimento</p>
        </div>
      </div>

      <div class="pay-grid">
        <button
          v-for="opcao in opcoesPagamento"
          :key="opcao.valor"
          type="button"
          class="pay-chip"
          :class="{ active: form.tp_pag.includes(opcao.valor) }"
          :aria-pressed="form.tp_pag.includes(opcao.valor)"
          @click="alternarPagamento(opcao.valor)"
        >
          <span class="pay-chip__icon">
            <i class="fa-solid" :class="opcao.icone"></i>
          </span>
          <span>{{ opcao.valor }}</span>
          <i class="fa-solid fa-check pay-chip__check"></i>
        </button>
      </div>

      <div class="pay-add">
        <input
          v-model="novoPagamento"
          type="text"
          class="form-control"
          placeholder="Adicionar outra forma de pagamento"
          @keydown.enter.prevent="adicionarPagamento"
        />
        <button type="button" class="btn btn-soft" @click="adicionarPagamento">
          <i class="fa-solid fa-plus"></i>
          Adicionar
        </button>
      </div>

      <div v-if="form.tp_pag.length" class="form-hint">
        <strong>{{ form.tp_pag.length }}</strong> forma(s) selecionada(s).
      </div>
      <div v-else class="form-hint">
        Nenhuma forma de pagamento selecionada.
      </div>
    </section>

    <!-- Dias e horários -->
    <section class="form-section">
      <div class="form-section__head">
        <div class="ico"><i class="fa-regular fa-clock"></i></div>
        <div>
          <h3>Dias e horários <span class="req">*</span></h3>
          <p>Defina os dias de funcionamento e os intervalos de cada dia</p>
        </div>
      </div>

      <div class="schedule-tools">
        <div class="schedule-tools__label">Atalhos</div>
        <button type="button" class="btn btn-sm btn-soft" @click="marcarSegundaSexta">
          <i class="fa-solid fa-briefcase"></i>
          Segunda a sexta
        </button>
        <button type="button" class="btn btn-sm btn-soft" @click="marcarTodos">
          <i class="fa-solid fa-calendar-days"></i>
          Todos os dias
        </button>

        <div class="schedule-tools__times ms-auto">
          <input v-model="horaTodosIni" type="time" class="form-control" />
          <span class="time-sep">até</span>
          <input v-model="horaTodosFim" type="time" class="form-control" />
          <button type="button" class="btn btn-sm btn-soft--brand" @click="aplicarHorarioTodos">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            Aplicar aos dias ativos
          </button>
        </div>
      </div>

      <div class="schedule-list">
        <div
          v-for="dia in dias"
          :key="dia.dia"
          class="day-card"
          :class="{ 'day-card--closed': !dia.aberto }"
        >
          <div class="day-card__head">
            <label class="switch" :title="dia.aberto ? 'Fechar dia' : 'Abrir dia'">
              <input v-model="dia.aberto" type="checkbox" />
              <span class="switch__track"></span>
            </label>

            <div class="day-card__name">{{ dia.dia }}</div>

            <span
              class="badge-soft"
              :class="dia.aberto ? 'badge-soft--success' : 'badge-soft--muted'"
            >
              <span class="dot"></span>
              {{ dia.aberto ? "Aberto" : "Fechado" }}
            </span>

            <button
              v-if="dia.aberto"
              type="button"
              class="btn btn-sm btn-soft ms-auto"
              @click="adicionarHorario(dia)"
            >
              <i class="fa-solid fa-plus"></i>
              Horário
            </button>
          </div>

          <div v-if="dia.aberto" class="day-card__times">
            <div
              v-for="(horario, indice) in dia.horarios"
              :key="indice"
              class="time-row"
            >
              <input v-model="horario.horaIni" type="time" class="form-control" />
              <span class="time-sep">até</span>
              <input v-model="horario.horaFim" type="time" class="form-control" />
              <button
                type="button"
                class="btn-icon btn-icon--danger"
                title="Remover horário"
                @click="removerHorario(dia, indice)"
              >
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>

            <div v-if="dia.horarios.length === 0" class="form-hint">
              Adicione pelo menos um horário para este dia.
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Endereço e contatos -->
    <section class="form-section">
      <div class="form-section__head">
        <div class="ico"><i class="fa-solid fa-location-dot"></i></div>
        <div>
          <h3>Endereço e contatos</h3>
          <p>Como os clientes encontram o estabelecimento</p>
        </div>
      </div>

      <div class="form-grid">
        <div class="span-12">
          <label class="form-label" for="endereco">
            Endereço <span class="req">*</span>
          </label>
          <input
            id="endereco"
            v-model="form.endereco"
            type="text"
            class="form-control"
            placeholder="Rua, número, bairro, cidade"
            required
          />
        </div>

        <div class="span-6">
          <label class="form-label" for="email">E-mail</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            class="form-control"
            placeholder="contato@empresa.com"
          />
        </div>

        <div class="span-6">
          <label class="form-label" for="telefone">Telefone</label>
          <input
            id="telefone"
            v-model="form.telefone"
            type="tel"
            class="form-control"
            placeholder="(00) 00000-0000"
          />
        </div>

        <div class="span-12">
          <label class="form-label" for="rede_social">Redes sociais</label>
          <input
            id="rede_social"
            v-model="form.rede_social"
            type="text"
            class="form-control"
            placeholder="@usuario ou link do perfil"
          />
        </div>
      </div>
    </section>

    <div class="form-actions">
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
        {{ salvando ? "Salvando..." : modo === "editar" ? "Salvar alterações" : "Cadastrar estabelecimento" }}
      </button>
    </div>
  </form>
</template>
