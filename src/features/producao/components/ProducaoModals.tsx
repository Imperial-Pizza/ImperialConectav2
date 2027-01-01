'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Lock, Search, UserPlus, X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import type { Comanda, Montador } from '../types';

interface AtribuirMontadorModalProps {
  comanda: Comanda | null;
  montadores: Montador[];
  onClose: () => void;
  onConfirm: (comandaId: string, montador: Montador) => Promise<void>;
}

export function AtribuirMontadorModal({
  comanda,
  montadores,
  onClose,
  onConfirm,
}: AtribuirMontadorModalProps) {
  const [selectedId, setSelectedId] = useState(comanda?.montadorId ?? '');
  const [busca, setBusca] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedId(comanda?.montadorId ?? '');
    setBusca('');
  }, [comanda]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return montadores;
    return montadores.filter((m) => m.nome.toLowerCase().includes(q));
  }, [montadores, busca]);

  if (!comanda) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const montador = montadores.find((m) => m.id === selectedId);
    if (!montador) return;
    setSaving(true);
    try {
      await onConfirm(comanda.id, montador);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Trocar montador · CMD {comanda.numero}
                </h3>
                <p className="text-xs text-slate-500">
                  Atual: {comanda.montadorNome}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Novo montador responsável
              </label>

              {montadores.length > 6 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Filtrar montador..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                  />
                </div>
              )}

              {montadores.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Nenhum montador disponível.
                </p>
              ) : filtrados.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Nenhum montador encontrado.
                </p>
              ) : (
                <div
                  role="group"
                  aria-label="Novo montador responsável"
                  className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-0.5"
                >
                  {filtrados.map((m) => {
                    const selected = selectedId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedId(selected ? '' : m.id)}
                        className={`h-10 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          selected
                            ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-500/25 shadow-sm'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {selected ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : m.presente ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Com ponto ativo" />
                        ) : null}
                        <span className="truncate">{m.nome}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || !selectedId}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {saving ? 'Salvando...' : 'Atualizar montador'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

interface RegistrarErroModalProps {
  comanda: Comanda | null;
  onClose: () => void;
  onConfirm: (comandaId: string, tipoErro: string, descricao?: string) => Promise<void>;
}

const TIPOS_ERRO = [
  'Sabor errado',
  'Queimada / Passou do ponto',
  'Faltou ingrediente / Borda',
  'Pizza trocada / Atraso',
  'Outro',
];

export function RegistrarErroModal({
  comanda,
  onClose,
  onConfirm,
}: RegistrarErroModalProps) {
  const [tipoErro, setTipoErro] = useState(TIPOS_ERRO[0]);
  const [descricao, setDescricao] = useState('');
  const [saving, setSaving] = useState(false);

  if (!comanda) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(comanda.id, tipoErro, descricao.trim() || undefined);
      setDescricao('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Registrar erro · CMD {comanda.numero}
                </h3>
                <p className="text-xs text-slate-500">
                  Montador: {comanda.montadorNome}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Tipo de ocorrência
              </label>
              <select
                value={tipoErro}
                onChange={(e) => setTipoErro(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
              >
                {TIPOS_ERRO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Detalhes (opcional)
              </label>
              <textarea
                rows={3}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva o que aconteceu..."
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {saving ? 'Registrando...' : 'Registrar erro'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

interface EncerrarCozinhaModalProps {
  open: boolean;
  totalComandas: number;
  noForno: number;
  onClose: () => void;
  onConfirm: (observacoes?: string) => Promise<void>;
}

export function EncerrarCozinhaModal({
  open,
  totalComandas,
  noForno,
  onClose,
  onConfirm,
}: EncerrarCozinhaModalProps) {
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Encerrar cozinha
                </h3>
                <p className="text-xs text-slate-500">
                  Fecha o turno atual com {totalComandas} comandas registradas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {noForno > 0 && (
              <div className="rounded-xl bg-orange-50 border border-orange-200 p-3 text-xs text-orange-800">
                Atenção: ainda existem <strong>{noForno}</strong> comandas marcadas como{' '}
                <strong>No forno</strong>.
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {saving ? 'Encerrando...' : 'Confirmar encerramento'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
