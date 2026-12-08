# Painel Administrativo — Catálogo Digital

Painel em **Vue 3 + Firebase Realtime Database** para gerenciar estabelecimentos,
categorias e produtos de um catálogo digital.

## Funcionalidades

- **Dashboard** com indicadores em tempo real (estabelecimentos, abertos agora,
  produtos e categorias), acesso rápido e distribuição de produtos por categoria.
- **Estabelecimentos**
  - Cadastro completo com validação de campos.
  - Seleção de **formas de pagamento aceitas** (opções prontas + tipos
    personalizados).
  - Dias e horários de funcionamento **por dia**, com atalhos (segunda a sexta /
    todos os dias) e aplicação de horário em lote.
  - **Edição** completa dos dados em modal.
  - **Exclusão** com confirmação, removendo também os produtos vinculados.
  - Busca por nome, endereço ou administrador.
  - Indicador de aberto/fechado calculado em tempo real, inclusive para horários
    que atravessam a meia-noite.
- **Catálogo**
  - Cadastro, renomeação e exclusão de categorias (a renomeação atualiza os
    produtos vinculados).
  - Cadastro de produtos com prévia de preço e imagem.
- **Produtos**
  - Tabela com busca, filtros por categoria, disponibilidade e local de venda.
  - Paginação no lado do cliente.
  - **Edição** e **exclusão** com confirmação.

## Estrutura

```
src/
├── assets/main.css                     # Design system global
├── components/
│   ├── estabelecimentos/
│   │   ├── EditEstabelecimento.vue     # Lista + edição/exclusão
│   │   └── EstabelecimentoForm.vue     # Formulário reutilizável (criar/editar)
│   ├── produtos/ProdutoForm.vue        # Formulário reutilizável de produto
│   └── ui/
│       ├── AppModal.vue                # Modal acessível e reutilizável
│       └── ToastContainer.vue          # Notificações
├── composables/useToast.js             # Notificações globais
├── utils/horarios.js                   # Regras de dias/horários e formatação
├── views/                              # Páginas do painel
├── firebase.js                         # Configuração e helpers do Firebase
└── router/index.js                     # Rotas com títulos por página
```

## Configuração

```
npm install
```

### Desenvolvimento

```
npm run serve
```

### Build de produção

```
npm run build
```

### Lint

```
npm run lint
```

## Observações

- A **logo do estabelecimento** é armazenada como URL pública de imagem.
- As alterações são refletidas em tempo real via `onValue` do Realtime Database.
- As regras do Firebase precisam permitir leitura e escrita nas coleções
  `estabelecimentos`, `categorias` e `produtos`.
