// Utilitários compartilhados para dias e horários de funcionamento

export const DIAS_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

// Ordem de exibição: segunda a domingo
export const DIAS_EXIBICAO = [
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
  "domingo",
];

export const ABREVIACOES_DIAS = {
  "segunda-feira": "SEG",
  "terça-feira": "TER",
  "quarta-feira": "QUA",
  "quinta-feira": "QUI",
  "sexta-feira": "SEX",
  "sábado": "SÁB",
  domingo: "DOM",
};

/** Converte "HH:MM" em minutos desde a meia-noite. */
export function minutos(hora) {
  if (!hora || typeof hora !== "string" || !hora.includes(":")) return null;
  const [h, m] = hora.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/** Nome do dia da semana de uma data. */
export function diaSemana(data = new Date()) {
  return DIAS_SEMANA[data.getDay()];
}

/**
 * Verifica se o estabelecimento está aberto agora.
 * Considera também horários que atravessam a meia-noite
 * (ex.: 22:00 até 02:00).
 */
export function estaAbertoAgora(diasFunc, agora = new Date()) {
  if (!Array.isArray(diasFunc) || diasFunc.length === 0) return false;

  const hoje = diaSemana(agora);
  const indiceOntem = (agora.getDay() + 6) % 7;
  const ontem = DIAS_SEMANA[indiceOntem];
  const atual = agora.getHours() * 60 + agora.getMinutes();

  const diaHoje = diasFunc.find((dia) => dia.dia === hoje);
  const diaOntem = diasFunc.find((dia) => dia.dia === ontem);

  const abertoHoje = (diaHoje?.horarios || []).some((horario) => {
    const ini = minutos(horario.horaIni);
    const fim = minutos(horario.horaFim);
    if (ini === null || fim === null || ini === fim) return false;

    // Horário normal
    if (fim > ini) return atual >= ini && atual < fim;
    // Atravessa a meia-noite: vale até o fim na madrugada seguinte
    return atual >= ini;
  });

  if (abertoHoje) return true;

  // Madrugada de um horário iniciado no dia anterior
  return (diaOntem?.horarios || []).some((horario) => {
    const ini = minutos(horario.horaIni);
    const fim = minutos(horario.horaFim);
    if (ini === null || fim === null || ini === fim) return false;
    return fim < ini && atual < fim;
  });
}

/** Horários de um dia específico. */
export function horariosDoDia(diasFunc, nomeDia) {
  const dia = (diasFunc || []).find((item) => item.dia === nomeDia);
  return dia?.horarios || [];
}

/** Texto resumido dos horários de hoje. */
export function resumoHorariosHoje(diasFunc, agora = new Date()) {
  const horarios = horariosDoDia(diasFunc, diaSemana(agora));
  if (horarios.length === 0) return "Fechado hoje";
  return horarios
    .map((horario) => `${horario.horaIni} às ${horario.horaFim}`)
    .join(" · ");
}

/** Retorna uma lista sem horários duplicados. */
export function horariosUnicos(diasFunc) {
  const vistos = new Set();
  const resultado = [];

  (diasFunc || []).forEach((dia) => {
    (dia.horarios || []).forEach((horario) => {
      const chave = `${horario.horaIni}-${horario.horaFim}`;
      if (!vistos.has(chave)) {
        vistos.add(chave);
        resultado.push({
          horaIni: horario.horaIni,
          horaFim: horario.horaFim,
        });
      }
    });
  });

  return resultado;
}

/** Data por extenso em pt-BR. */
export function formatarData(data = new Date()) {
  return data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

/** Hora atual em pt-BR. */
export function formatarHora(data = new Date()) {
  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Formata um valor numérico como moeda brasileira. */
export function formatarMoeda(valor) {
  const numero = Number(valor);
  if (Number.isNaN(numero)) return "R$ 0,00";
  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
