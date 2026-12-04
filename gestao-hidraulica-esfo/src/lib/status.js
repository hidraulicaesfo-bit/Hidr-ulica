import { I } from '../icons';

/** Regra oficial de status (Vermelho → Amarelo → Roxo → Verde). */
export const nextStatus = (c) => c.status === 'realizado' ? 'realizado'
  : c.especializada ? 'especializada' : c.responsavelId ? 'pendente' : 'aberto';

export const statusOf = (c) => nextStatus(c);
export const STATUS = {
  aberto:    { label: 'Sem atribuição',  bar: 'bg-red-600',     chip: 'bg-red-600 text-white',      soft: 'bg-red-50 text-red-700 ring-red-200',            Icon: I.Circle },
  pendente:  { label: 'Reparo pendente', bar: 'bg-amber-400',   chip: 'bg-amber-400 text-amber-950', soft: 'bg-amber-50 text-amber-800 ring-amber-300',      Icon: I.Clock },
  especializada: { label: 'Necessita de especializada', bar: 'bg-purple-600', chip: 'bg-purple-600 text-white', soft: 'bg-purple-100 text-purple-800 ring-purple-500', Icon: I.Wrench },
  realizado: { label: 'Realizado',       bar: 'bg-emerald-600', chip: 'bg-emerald-600 text-white',  soft: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: I.CheckCircle },
};
export const ORDER = { aberto: 0, especializada: 1, pendente: 2, realizado: 3 };

export const STATUS_DOC = { aberto: 'Sem atribuição', pendente: 'Em andamento', especializada: 'Necessita de especializada', realizado: 'Realizado' };
export const DOT = { aberto: '#dc2626', pendente: '#f5b800', especializada: '#9333ea', realizado: '#059669' };
export const DOC_BADGE = {
  aberto: 'bg-red-50 text-red-700 border-red-500',
  pendente: 'bg-amber-50 text-amber-800 border-amber-500',
  especializada: 'bg-purple-100 text-purple-800 border-purple-500',
  realizado: 'bg-emerald-50 text-emerald-700 border-emerald-500',
};

