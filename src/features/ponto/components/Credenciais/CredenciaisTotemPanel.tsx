'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CreditCard,
  ExternalLink,
  Pencil,
  Printer,
  QrCode,
  Search,
  Tablet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Portal } from '@/components/ui/Portal';
import { pontoApi } from '../../apis/pontoApi';
import { formatCpf, isValidCpf } from '../../utils/pontoFormatters';
import { TotemWifiLockCard } from './TotemWifiLockCard';
import type { ColaboradorPonto } from '../../types';

interface CredenciaisTotemPanelProps {
  funcionarios: ColaboradorPonto[];
  loading: boolean;
  onReload: () => Promise<void>;
}

export function CredenciaisTotemPanel({
  funcionarios,
  loading,
  onReload,
}: CredenciaisTotemPanelProps) {
  const [busca, setBusca] = useState('');
  const [badgeColab, setBadgeColab] = useState<ColaboradorPonto | null>(null);
  const [cpfModalColab, setCpfModalColab] = useState<ColaboradorPonto | null>(
    null
  );
  const [novoCpf, setNovoCpf] = useState('');
  const [savingCpf, setSavingCpf] = useState(false);

  useEffect(() => {
    onReload().catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return funcionarios;
    const qDigits = q.replace(/\D/g, '');
    return funcionarios.filter((f) => {
      const rawCpf = (f.cpf ?? '').replace(/\D/g, '');
      const fmtCpf = formatCpf(f.cpf);
      const textMatch = `${f.nome} ${f.cargo} ${f.departamento_nome} ${fmtCpf}`
        .toLowerCase()
        .includes(q);
      const cpfMatch = qDigits.length >= 3 && rawCpf.includes(qDigits);
      return textMatch || cpfMatch;
    });
  }, [funcionarios, busca]);

  const handleSalvarCpf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpfModalColab) return;

    const cleanCpf = novoCpf.replace(/\D/g, '');
    if (!cleanCpf) {
      toast.error('Informe o CPF do colaborador.');
      return;
    }
    if (cleanCpf.length !== 11 || !isValidCpf(cleanCpf)) {
      toast.error('Informe um CPF válido contendo 11 dígitos.');
      return;
    }

    setSavingCpf(true);
    try {
      const updated = await pontoApi.atualizarCpfColaborador(
        cpfModalColab.id,
        cleanCpf
      );
      toast.success(
        `CPF de ${cpfModalColab.nome} salvo: ${formatCpf(updated.cpf ?? cleanCpf)}`
      );
      setCpfModalColab(null);
      setNovoCpf('');
      await onReload();
      setBadgeColab((prev) =>
        prev && prev.id === cpfModalColab.id
          ? { ...prev, cpf: updated.cpf ?? cleanCpf }
          : prev
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao atualizar CPF.'
      );
    } finally {
      setSavingCpf(false);
    }
  };

  const handleRegenerarQr = async (colab: ColaboradorPonto) => {
    if (
      !window.confirm(
        `Gerar novo QR Code para ${colab.nome}? O crachá impresso anterior deixará de funcionar.`
      )
    ) {
      return;
    }
    try {
      const cred = await pontoApi.regenerarQrColaborador(colab.id);
      toast.success('Novo QR Code gerado!');
      await onReload();
      setBadgeColab((prev) =>
        prev && prev.id === colab.id ? { ...prev, credencial: cred } : prev
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao regenerar QR Code.'
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Banner Modo Totem da Loja */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
            <Tablet className="w-3.5 h-3.5" />
            <span>Quiosque / Tablet da Pizzaria</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">
            Acesso por CPF & Crachás QR Code
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Os funcionários batem o ponto sem login no tablet da loja digitando os 11 números do próprio CPF cadastrado ou aproximando o Crachá QR Code.
          </p>
        </div>

        <Link
          href="/ponto/totem"
          target="_blank"
          className="self-start sm:self-center inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-lg shadow-emerald-500/20 transition-all shrink-0"
        >
          <span>Abrir Tela do Tablet</span>
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* Trava de Rede Wi-Fi Exclusiva do Totem */}
      <TotemWifiLockCard />

      {/* Busca */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 shadow-xs">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, departamento ou CPF..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:border-red-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid de Credenciais */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((colab) => (
          <div
            key={colab.id}
            className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                  {colab.avatar}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {colab.nome}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
                    {colab.cargo} • {colab.departamento_nome}
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  colab.status === 'ativo'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {colab.status}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {colab.cpf ? (
                  <CreditCard className="w-4 h-4 text-teal-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    CPF do Tablet
                  </div>
                  {colab.cpf ? (
                    <div className="text-base sm:text-lg font-black font-mono tracking-wider text-slate-900 tabular-nums truncate">
                      {formatCpf(colab.cpf)}
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-amber-600">
                      Sem CPF cadastrado
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCpfModalColab(colab);
                    setNovoCpf(formatCpf(colab.cpf));
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                    colab.cpf
                      ? 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                      : 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>{colab.cpf ? 'Editar CPF' : 'Definir CPF'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBadgeColab(colab)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-emerald-400" />
                <span>Ver Crachá QR Code</span>
              </button>

              <button
                type="button"
                onClick={() => handleRegenerarQr(colab)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-600 cursor-pointer"
                title="Invalidar QR atual e gerar outro"
              >
                Trocar QR
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Definir / Alterar CPF */}
      {cpfModalColab && (
        <Portal>
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900">
                  {cpfModalColab.cpf
                    ? 'Alterar CPF do Colaborador'
                    : 'Cadastrar CPF do Colaborador'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCpfModalColab(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Informe o CPF válido (11 dígitos) de{' '}
                <strong>{cpfModalColab.nome}</strong> para liberação de batida
                no Totem da Loja.
              </p>

              <form onSubmit={handleSalvarCpf} className="space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={novoCpf}
                  onChange={(e) => setNovoCpf(formatCpf(e.target.value))}
                  placeholder="000.000.000-00"
                  required
                  autoFocus
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-center text-xl font-black font-mono tracking-wider text-slate-900 focus:border-emerald-600 focus:outline-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCpfModalColab(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={
                      savingCpf || novoCpf.replace(/\D/g, '').length !== 11
                    }
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-md cursor-pointer"
                  >
                    {savingCpf ? 'Salvando...' : 'Salvar CPF'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </Portal>
      )}

      {/* Modal Crachá QR Code Imprimível */}
      {badgeColab && badgeColab.credencial && (
        <Portal>
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5"
            >
              <div className="flex items-center justify-between print:hidden">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Crachá de Ponto Imperial
                </span>
                <button
                  type="button"
                  onClick={() => setBadgeColab(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-3xl border-2 border-slate-900 p-6 text-center space-y-4 bg-white">
                <div className="inline-block px-3 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-widest">
                  IMPERIAL PIZZA
                </div>

                <div>
                  <h4 className="text-lg font-black text-slate-900">
                    {badgeColab.nome}
                  </h4>
                  <p className="text-xs font-bold text-slate-500">
                    {badgeColab.cargo} • {badgeColab.departamento_nome}
                  </p>
                </div>

                <div className="inline-flex p-4 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <QRCodeSVG
                    value={badgeColab.credencial.qr_token}
                    size={180}
                    level="H"
                  />
                </div>

                <div className="text-[11px] font-bold text-slate-500">
                  CPF no Totem:{' '}
                  <strong className="text-slate-900 font-mono tracking-wider">
                    {badgeColab.cpf
                      ? formatCpf(badgeColab.cpf)
                      : 'Pendente no cadastro'}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Crachá</span>
                </button>
              </div>
            </motion.div>
          </div>
        </Portal>
      )}
    </motion.div>
  );
}
