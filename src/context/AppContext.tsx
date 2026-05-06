import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
} from 'react';
import { initSchema } from '../database/db';
import * as EnxovalRepo from '../database/repositories/enxovalRepo';
import * as FinanciamentoRepo from '../database/repositories/financiamentoRepo';
import * as ParcelasEntradaRepo from '../database/repositories/parcelasEntradaRepo';
import {
  AppState,
  Comodo,
  ItemEnxoval,
  ParcelaEntrada,
  ParcelaFinanciamento,
} from '../types';

// ─── State & Actions ────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOAD_ALL'; payload: Omit<AppState, 'loading'> }
  | { type: 'SET_PARCELAS_ENTRADA'; payload: ParcelaEntrada[] }
  | { type: 'SET_FINANCIAMENTO'; payload: ParcelaFinanciamento[] }
  | { type: 'SET_COMODOS'; payload: Comodo[] };

const initialState: AppState = {
  parcelasEntrada: [],
  financiamento: [],
  comodos: [],
  loading: true,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'LOAD_ALL':
      return { ...state, ...action.payload, loading: false };
    case 'SET_PARCELAS_ENTRADA':
      return { ...state, parcelasEntrada: action.payload };
    case 'SET_FINANCIAMENTO':
      return { ...state, financiamento: action.payload };
    case 'SET_COMODOS':
      return { ...state, comodos: action.payload };
    default:
      return state;
  }
}

// ─── Context ────────────────────────────────────────────────────────────────

interface AppContextValue {
  state: AppState;

  // Parcelas Entrada
  addParcelaEntrada: (p: ParcelaEntrada) => Promise<void>;
  updateParcelaEntrada: (p: ParcelaEntrada) => Promise<void>;
  deleteParcelaEntrada: (id: string) => Promise<void>;

  // Financiamento
  addParcelaFinanciamento: (p: ParcelaFinanciamento) => Promise<void>;
  updateParcelaFinanciamento: (p: ParcelaFinanciamento) => Promise<void>;
  deleteParcelaFinanciamento: (id: string) => Promise<void>;

  // Enxoval
  addComodo: (c: Omit<Comodo, 'itens'>) => Promise<void>;
  updateComodo: (c: Omit<Comodo, 'itens'>) => Promise<void>;
  deleteComodo: (id: string) => Promise<void>;
  addItem: (item: ItemEnxoval) => Promise<void>;
  updateItem: (item: ItemEnxoval) => Promise<void>;
  deleteItem: (itemId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

// ─── Provider ───────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const reload = useCallback(async () => {
    const [parcelasEntrada, financiamento, comodos] = await Promise.all([
      ParcelasEntradaRepo.getAllParcelasEntrada(),
      FinanciamentoRepo.getAllFinanciamento(),
      EnxovalRepo.getAllComodos(),
    ]);
    dispatch({ type: 'LOAD_ALL', payload: { parcelasEntrada, financiamento, comodos } });
  }, []);

  useEffect(() => {
    initSchema().then(reload);
  }, [reload]);

  // Parcelas Entrada
  const addParcelaEntrada = useCallback(async (p: ParcelaEntrada) => {
    await ParcelasEntradaRepo.insertParcelaEntrada(p);
    dispatch({ type: 'SET_PARCELAS_ENTRADA', payload: await ParcelasEntradaRepo.getAllParcelasEntrada() });
  }, []);

  const updateParcelaEntrada = useCallback(async (p: ParcelaEntrada) => {
    await ParcelasEntradaRepo.updateParcelaEntrada(p);
    dispatch({ type: 'SET_PARCELAS_ENTRADA', payload: await ParcelasEntradaRepo.getAllParcelasEntrada() });
  }, []);

  const deleteParcelaEntrada = useCallback(async (id: string) => {
    await ParcelasEntradaRepo.deleteParcelaEntrada(id);
    dispatch({
      type: 'SET_PARCELAS_ENTRADA',
      payload: state.parcelasEntrada.filter(p => p.id !== id),
    });
  }, [state.parcelasEntrada]);

  // Financiamento
  const addParcelaFinanciamento = useCallback(async (p: ParcelaFinanciamento) => {
    await FinanciamentoRepo.insertFinanciamento(p);
    dispatch({ type: 'SET_FINANCIAMENTO', payload: await FinanciamentoRepo.getAllFinanciamento() });
  }, []);

  const updateParcelaFinanciamento = useCallback(async (p: ParcelaFinanciamento) => {
    await FinanciamentoRepo.updateFinanciamento(p);
    dispatch({ type: 'SET_FINANCIAMENTO', payload: await FinanciamentoRepo.getAllFinanciamento() });
  }, []);

  const deleteParcelaFinanciamento = useCallback(async (id: string) => {
    await FinanciamentoRepo.deleteFinanciamento(id);
    dispatch({
      type: 'SET_FINANCIAMENTO',
      payload: state.financiamento.filter(p => p.id !== id),
    });
  }, [state.financiamento]);

  // Enxoval – Cômodos
  const addComodo = useCallback(async (c: Omit<Comodo, 'itens'>) => {
    await EnxovalRepo.insertComodo(c);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  const updateComodo = useCallback(async (c: Omit<Comodo, 'itens'>) => {
    await EnxovalRepo.updateComodo(c);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  const deleteComodo = useCallback(async (id: string) => {
    await EnxovalRepo.deleteComodo(id);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  // Enxoval – Itens
  const addItem = useCallback(async (item: ItemEnxoval) => {
    await EnxovalRepo.insertItem(item);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  const updateItem = useCallback(async (item: ItemEnxoval) => {
    await EnxovalRepo.updateItem(item);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  const deleteItem = useCallback(async (itemId: string) => {
    await EnxovalRepo.deleteItem(itemId);
    dispatch({ type: 'SET_COMODOS', payload: await EnxovalRepo.getAllComodos() });
  }, []);

  const value: AppContextValue = {
    state,
    addParcelaEntrada,
    updateParcelaEntrada,
    deleteParcelaEntrada,
    addParcelaFinanciamento,
    updateParcelaFinanciamento,
    deleteParcelaFinanciamento,
    addComodo,
    updateComodo,
    deleteComodo,
    addItem,
    updateItem,
    deleteItem,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
