import { reactive } from "vue";

// Fila global de notificações (toasts)
export const toasts = reactive([]);

let sequencia = 0;

export function useToast() {
  function remover(id) {
    const indice = toasts.findIndex((toast) => toast.id === id);
    if (indice > -1) toasts.splice(indice, 1);
  }

  function notificar(mensagem, tipo = "success", duracao = 4000) {
    const id = ++sequencia;
    toasts.push({ id, mensagem, tipo });

    if (duracao > 0) {
      setTimeout(() => remover(id), duracao);
    }

    return id;
  }

  return {
    remover,
    notificar,
    sucesso: (mensagem, duracao) => notificar(mensagem, "success", duracao),
    erro: (mensagem, duracao) => notificar(mensagem, "error", duracao),
    aviso: (mensagem, duracao) => notificar(mensagem, "warning", duracao),
    info: (mensagem, duracao) => notificar(mensagem, "info", duracao),
  };
}
