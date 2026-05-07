export interface ParcelaEntrada {
  id: string;
  numero: number;
  valor: number;
  vencimento: string;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

export interface ParcelaFinanciamento {
  id: string;
  numero: number;
  valor: number;
  amortizacao: number;
  juros: number;
  saldoDevedor: number;
  vencimento: string;
  pago: boolean;
  amortizada: boolean;
  dataPagamento: string;
  observacao: string;
}

export interface ItemEnxoval {
  id: string;
  comodoId: string;
  descricao: string;
  valorUnitario: number;
  quantidade: number;
  comprado: boolean;
  observacao: string;
}

export interface Comodo {
  id: string;
  nome: string;
  icone: string;
  itens: ItemEnxoval[];
}

export interface JurosObra {
  id: string;
  mes: string;       // MM/YYYY
  valor: number;
  pago: boolean;
  dataPagamento: string;
  observacao: string;
}

export interface AppState {
  parcelasEntrada: ParcelaEntrada[];
  financiamento: ParcelaFinanciamento[];
  comodos: Comodo[];
  jurosObra: JurosObra[];
  dataEntrega: string; // DD/MM/YYYY, vazio se não definido
  loading: boolean;
}
