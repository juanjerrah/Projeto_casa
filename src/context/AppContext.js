import React, { createContext, useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@projeto_casa';

const initialState = {
  parcelasEntrada: [],
  financiamento: [],
  comodos: [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'LOAD':
      return { ...state, ...action.payload };

    // Parcelas Entrada
    case 'ADD_PARCELA_ENTRADA':
      return { ...state, parcelasEntrada: [...state.parcelasEntrada, action.payload] };
    case 'UPDATE_PARCELA_ENTRADA':
      return {
        ...state,
        parcelasEntrada: state.parcelasEntrada.map(p =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'DELETE_PARCELA_ENTRADA':
      return {
        ...state,
        parcelasEntrada: state.parcelasEntrada.filter(p => p.id !== action.payload),
      };

    // Financiamento
    case 'ADD_PARCELA_FINANCIAMENTO':
      return { ...state, financiamento: [...state.financiamento, action.payload] };
    case 'UPDATE_PARCELA_FINANCIAMENTO':
      return {
        ...state,
        financiamento: state.financiamento.map(p =>
          p.id === action.payload.id ? action.payload : p
        ),
      };
    case 'DELETE_PARCELA_FINANCIAMENTO':
      return {
        ...state,
        financiamento: state.financiamento.filter(p => p.id !== action.payload),
      };

    // Cômodos / Enxoval
    case 'ADD_COMODO':
      return { ...state, comodos: [...state.comodos, action.payload] };
    case 'UPDATE_COMODO':
      return {
        ...state,
        comodos: state.comodos.map(c => (c.id === action.payload.id ? action.payload : c)),
      };
    case 'DELETE_COMODO':
      return { ...state, comodos: state.comodos.filter(c => c.id !== action.payload) };
    case 'ADD_ITEM_COMODO':
      return {
        ...state,
        comodos: state.comodos.map(c =>
          c.id === action.payload.comodoId
            ? { ...c, itens: [...c.itens, action.payload.item] }
            : c
        ),
      };
    case 'UPDATE_ITEM_COMODO':
      return {
        ...state,
        comodos: state.comodos.map(c =>
          c.id === action.payload.comodoId
            ? {
                ...c,
                itens: c.itens.map(i =>
                  i.id === action.payload.item.id ? action.payload.item : i
                ),
              }
            : c
        ),
      };
    case 'DELETE_ITEM_COMODO':
      return {
        ...state,
        comodos: state.comodos.map(c =>
          c.id === action.payload.comodoId
            ? { ...c, itens: c.itens.filter(i => i.id !== action.payload.itemId) }
            : c
        ),
      };

    default:
      return state;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(data => {
      if (data) dispatch({ type: 'LOAD', payload: JSON.parse(data) });
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useApp() {
  return useContext(AppContext);
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
