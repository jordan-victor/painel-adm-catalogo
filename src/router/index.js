import { createRouter, createWebHashHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import CatalogoView from "@/views/CatalogoView.vue";
import listaProdsView from "@/views/produtos/listaProdsView.vue";

const routes = [
  {
    path: "/",
    name: "home",
    component: HomeView,
    meta: {
      titulo: "Dashboard",
      subtitulo: "Visão geral do seu catálogo digital",
    },
  },
  {
    path: "/about",
    name: "about",
    // route level code-splitting
    // this generates a separate chunk (about.[hash].js) for this route
    // which is lazy-loaded when the route is visited.
    component: () => import(/* webpackChunkName: "about" */ "../views/AboutView.vue"),
    meta: {
      titulo: "Sobre",
      subtitulo: "Informações sobre o painel",
    },
  },
  {
    path: "/cadastro",
    name: "cadastro",
    component: () => import("../views/CadastroView.vue"),
    meta: {
      titulo: "Estabelecimentos",
      subtitulo: "Cadastre, edite e remova estabelecimentos",
    },
  },
  {
    path: "/catalogo",
    name: "catalogo",
    component: CatalogoView,
    meta: {
      titulo: "Catálogo",
      subtitulo: "Organize categorias e cadastre produtos",
    },
  },
  {
    path: "/listaprodutos",
    name: "listaprodutos",
    component: listaProdsView,
    meta: {
      titulo: "Produtos",
      subtitulo: "Consulte, edite e remova os produtos cadastrados",
    },
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

export default router;
