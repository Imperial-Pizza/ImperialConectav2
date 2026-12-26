'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSignature,
  Fingerprint,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCpf, TIPO_BATIDA_LABELS } from '../../utils/pontoFormatters';
import {
  formatDataPorExtenso,
  valorMonetarioPorExtenso,
} from '../../utils/contratoDiarista';
import type { ColaboradorPonto, TipoBatida } from '../../types';

interface DiaristaContratoStepProps {
  colaborador: ColaboradorPonto;
  serverTime: string | null;
  tipoEscolhido: TipoBatida;
  busy: boolean;
  /** Se false, pula o contrato e exige apenas a foto de entrada. */
  exigeContrato?: boolean;
  onCancel: () => void;
  onConfirmarBatida: () => Promise<void>;
}

export function DiaristaContratoStep({
  colaborador,
  serverTime,
  tipoEscolhido,
  busy,
  exigeContrato = true,
  onCancel,
  onConfirmarBatida,
}: DiaristaContratoStepProps) {
  const [contratoAceito, setContratoAceito] = useState(!exigeContrato);
  const [mostrarContratoExpandido, setMostrarContratoExpandido] =
    useState(exigeContrato);
  const [aceitoEmTexto, setAceitoEmTexto] = useState<string>('');

  // Câmera para captura da foto após aceite
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);

  const cpfFormatado = colaborador.cpf
    ? formatCpf(colaborador.cpf)
    : 'Conforme cadastro';
  const valorDiaria = Math.max(0, Number(colaborador.valor_remuneracao ?? 0));
  const valorDiariaFmt = valorDiaria.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const valorExtenso =
    valorDiaria > 0 ? valorMonetarioPorExtenso(valorDiaria) : '';
  const hasPix = Boolean(colaborador.chave_pix?.trim());
  const dataExtenso = formatDataPorExtenso(serverTime);

  // Liga a câmera assim que o colaborador aceita o contrato e ainda não tirou a foto
  useEffect(() => {
    if (!contratoAceito || fotoDataUrl) {
      setCameraReady(false);
      return;
    }

    let active = true;
    let stream: MediaStream | null = null;

    const startSelfieCamera = async () => {
      setCameraError(null);
      setCameraReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Acesso direto à webcam indisponível neste navegador. Toque em "Capturar Foto" abaixo para usar a câmera do dispositivo.'
        );
        return;
      }

      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: 'user',
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      } catch {
        if (active) {
          setCameraError(
            'Não foi possível acessar a câmera automaticamente. Permita o uso da câmera no navegador ou toque em "Capturar Foto".'
          );
        }
      }
    };

    void startSelfieCamera();

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [contratoAceito, fotoDataUrl]);

  const handleAceitarContrato = () => {
    const agora = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setAceitoEmTexto(`Aceite eletrônico confirmado às ${agora}`);
    setContratoAceito(true);
    setMostrarContratoExpandido(false);
    toast.success('Contrato aceito! Tire uma foto para concluir o registro.');
  };

  const handleCapturarFotoWebcam = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      toast.error('Aguarde a imagem da câmera carregar para tirar a foto.');
      return;
    }

    const canvas = document.createElement('canvas');
    const maxW = 640;
    const scale = Math.min(1, maxW / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      toast.error('Erro ao processar captura da foto.');
      return;
    }

    // Espelha horizontalmente para corresponder à pré-visualização selfie
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setFotoDataUrl(dataUrl);
  }, []);

  const handleFileCaptureFallback = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione ou capture uma imagem válida.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho / Status do Termo de Diarista */}
      {exigeContrato && (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              contratoAceito
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 text-white'
            }`}
          >
            {contratoAceito ? (
              <Check className="w-4 h-4 stroke-[2.6]" />
            ) : (
              <FileSignature className="w-4 h-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-black text-slate-900">
              {contratoAceito
                ? 'Contrato de Diarista Aceito'
                : 'Termo de Prestação de Serviços — Diarista (1ª Batida do Dia)'}
            </p>
            <p className="text-[11px] text-slate-600">
              {contratoAceito
                ? aceitoEmTexto
                : 'Confira seus dados no contrato abaixo e aceite para liberar a foto de registro.'}
            </p>
          </div>
        </div>

        {contratoAceito && (
          <button
            type="button"
            onClick={() => setMostrarContratoExpandido((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <span>{mostrarContratoExpandido ? 'Ocultar texto' : 'Ver contrato'}</span>
            {mostrarContratoExpandido ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
      )}

      {/* Documento do Contrato Preenchido com os Dados do Usuário */}
      {mostrarContratoExpandido && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 max-h-72 sm:max-h-80 overflow-y-auto space-y-3.5 text-xs text-slate-700 leading-relaxed select-text">
          <h3 className="text-xs sm:text-sm font-black text-slate-900 text-center uppercase tracking-tight pb-2 border-b border-slate-200">
            Contrato Particular de Prestação de Serviços de Diarista
          </h3>

          <p>
            Pelo presente instrumento particular, as partes abaixo
            identificadas:
          </p>

          <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1">
            <p className="font-black text-slate-900 text-[11px] uppercase">
              CONTRATADA (DIARISTA):
            </p>
            <p>
              <span className="text-slate-500 font-semibold">Nome completo:</span>{' '}
              <strong className="text-slate-900">{colaborador.nome}</strong>
            </p>
            <p>
              <span className="text-slate-500 font-semibold">CPF:</span>{' '}
              <strong className="font-mono text-slate-900">{cpfFormatado}</strong>
            </p>
          </div>

          <p>
            Resolvem celebrar o presente Contrato de Prestação de Serviços de
            Diarista, mediante as cláusulas e condições seguintes:
          </p>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 1ª – DO OBJETO
            </h4>
            <p>
              O presente contrato tem como objeto a prestação de serviços
              autônomos na função de{' '}
              <strong className="text-slate-900">
                {colaborador.cargo || 'Diarista'}
              </strong>{' '}
              ({colaborador.departamento_nome || 'Operação'}), compreendendo as
              atividades operacionais previamente combinadas entre as partes.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 2ª – DOS DIAS E DA PRESTAÇÃO DOS SERVIÇOS
            </h4>
            <p>
              Os serviços serão prestados mediante combinação prévia entre as
              partes, respeitando a frequência acordada de até 2 (dois) dias por
              semana.
            </p>
            {colaborador.jornada_trabalho && (
              <p>
                <span className="text-slate-500 font-semibold">
                  Horário estimado:
                </span>{' '}
                <strong className="text-slate-900">
                  {colaborador.jornada_trabalho}
                </strong>
              </p>
            )}
            <p>
              A prestação ocorrerá de maneira autônoma, sem exigência de
              exclusividade, observadas as condições previamente acordadas.
            </p>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 3ª – DO VALOR E DA FORMA DE PAGAMENTO
            </h4>
            <p>
              Pelos serviços prestados, a CONTRATANTE pagará à CONTRATADA o
              valor de:
            </p>
            <p className="rounded-xl bg-white border border-slate-200 px-3 py-2 font-black text-slate-900">
              {valorDiaria > 0
                ? `R$ ${valorDiariaFmt} (${valorExtenso}) por diária.`
                : 'Valor por diária conforme previamente acordado entre as partes.'}
            </p>
            <p>O pagamento será realizado por:</p>
            <div className="pl-2 space-y-0.5 font-mono text-[11px] text-slate-800">
              <p>( &nbsp; ) Dinheiro</p>
              <p className="font-black text-emerald-700">
                ( X ) PIX
                {hasPix && colaborador.chave_pix
                  ? ` — Chave: ${colaborador.chave_pix}`
                  : ' / Conforme combinado'}
              </p>
              <p>( &nbsp; ) Transferência bancária</p>
            </div>
            <p>
              O pagamento será efetuado ao término de cada diária ou conforme
              acordo entre as partes.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 4ª – DOS MATERIAIS E EQUIPAMENTOS
            </h4>
            <p>
              Os produtos, utensílios e equipamentos necessários à execução dos
              serviços serão disponibilizados pela CONTRATANTE, salvo acordo
              diferente entre as partes.
            </p>
            <p>
              A CONTRATADA deverá utilizar os materiais de maneira adequada e
              comunicar eventual necessidade de reposição.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 5ª – DAS RESPONSABILIDADES DA CONTRATADA
            </h4>
            <p>São responsabilidades da CONTRATADA:</p>
            <ul className="space-y-0.5 pl-2">
              <li>
                I. Executar os serviços acordados com zelo, cuidado e
                responsabilidade;
              </li>
              <li>
                II. Zelar pelos móveis, utensílios, equipamentos e demais bens
                do estabelecimento;
              </li>
              <li>
                III. Comunicar à CONTRATANTE qualquer ocorrência ou dano
                identificado durante a prestação dos serviços;
              </li>
              <li>
                IV. Manter sigilo sobre informações pessoais e particulares às
                quais eventualmente tenha acesso;
              </li>
              <li>
                V. Utilizar adequadamente os produtos e equipamentos
                disponibilizados.
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 6ª – DAS RESPONSABILIDADES DA CONTRATANTE
            </h4>
            <p>São responsabilidades da CONTRATANTE:</p>
            <ul className="space-y-0.5 pl-2">
              <li>
                I. Disponibilizar os materiais necessários, conforme combinado;
              </li>
              <li>
                II. Efetuar o pagamento na forma e nos prazos acordados;
              </li>
              <li>
                III. Informar previamente sobre necessidades específicas do
                serviço;
              </li>
              <li>
                IV. Proporcionar condições adequadas e seguras para a execução
                dos serviços.
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 7ª – DAS FALTAS E CANCELAMENTOS
            </h4>
            <p>
              Caso qualquer uma das partes precise cancelar uma diária
              previamente combinada, deverá comunicar a outra com antecedência
              mínima de 24 (vinte e quatro) horas, sempre que possível.
              Eventuais alterações de datas deverão ser acordadas entre as
              partes.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 8ª – DA AUTONOMIA DA PRESTAÇÃO DOS SERVIÇOS
            </h4>
            <p>
              As partes reconhecem que a contratação é realizada para prestação
              de serviços autônomos, sem exclusividade e com autonomia na
              execução das atividades, observadas as condições acordadas. A
              presente contratação deverá respeitar os requisitos legais
              aplicáveis à atividade de diarista, especialmente a Lei
              Complementar nº 150/2015.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 9ª – DA RESCISÃO
            </h4>
            <p>
              O presente contrato poderá ser encerrado por qualquer uma das
              partes, mediante comunicação prévia, preferencialmente com
              antecedência de 7 (sete) dias. Os serviços efetivamente prestados
              até a data do encerramento deverão ser devidamente pagos.
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-black text-slate-900 uppercase text-[11px]">
              CLÁUSULA 10ª – DAS DISPOSIÇÕES GERAIS
            </h4>
            <p>
              Qualquer alteração nas condições deste contrato deverá ser
              realizada mediante acordo entre as partes. O presente instrumento
              representa o entendimento firmado entre CONTRATANTE e CONTRATADA,
              respeitando sempre a legislação brasileira vigente.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <p>
              <strong className="text-slate-900">Data:</strong> {dataExtenso}.
            </p>

            <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1">
              <p className="font-black text-slate-900 text-[11px] uppercase">
                ASSINATURA — CONTRATADA (DIARISTA)
              </p>
              <p>
                <span className="text-slate-500 font-semibold">Assinatura:</span>{' '}
                <strong
                  className={
                    contratoAceito ? 'text-emerald-700' : 'text-amber-600'
                  }
                >
                  {contratoAceito
                    ? `${colaborador.nome} (${aceitoEmTexto})`
                    : 'Pendente de aceite eletrônico abaixo'}
                </strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">Nome:</span>{' '}
                <strong className="text-slate-900">{colaborador.nome}</strong>
              </p>
              <p>
                <span className="text-slate-500 font-semibold">CPF:</span>{' '}
                <strong className="font-mono text-slate-900">
                  {cpfFormatado}
                </strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ETAPA A: Botão de Aceitar o Contrato */}
      {!contratoAceito ? (
        <div className="grid grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="py-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={handleAceitarContrato}
            className="col-span-2 py-4 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-black shadow-lg flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <FileSignature className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="truncate">Li e Aceito o Contrato de Diarista</span>
          </motion.button>
        </div>
      ) : (
        /* ETAPA B: Assim que aceita, aparece a câmera + botão de Tirar Foto e, após a foto, o botão de registrar a batida */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileCaptureFallback}
            className="hidden"
          />

          {!fotoDataUrl ? (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 aspect-video max-h-60 mx-auto flex items-center justify-center">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="w-full h-full object-cover -scale-x-100"
                />

                {cameraReady && !cameraError && (
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-[10px] font-black text-emerald-300">
                    Posicione seu rosto e toque em Tirar Foto
                  </span>
                )}

                {cameraError && (
                  <div className="absolute inset-0 bg-slate-50 p-5 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 shadow-2xs">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-medium text-slate-600 max-w-xs leading-relaxed">
                      {cameraError}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  className="py-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>

                {cameraError ? (
                  <motion.button
                    whileTap={{ scale: 0.985 }}
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="col-span-2 py-4 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-black shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>Capturar Foto</span>
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.985 }}
                    type="button"
                    disabled={!cameraReady}
                    onClick={handleCapturarFotoWebcam}
                    className="col-span-2 py-4 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-black shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>
                      {cameraReady ? 'Tirar Foto' : 'Iniciando câmera...'}
                    </span>
                  </motion.button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={fotoDataUrl}
                    alt={`Foto de ${colaborador.nome}`}
                    className="w-16 h-16 rounded-xl object-cover border border-emerald-300 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Foto capturada com sucesso!
                    </span>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      Contrato aceito e registro fotográfico pronto.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setFotoDataUrl(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tirar Outra</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={busy}
                  className="py-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-black text-slate-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>

                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="button"
                  disabled={busy}
                  onClick={() => void onConfirmarBatida()}
                  className="col-span-2 py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-sm font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <Fingerprint className="w-5 h-5 shrink-0" />
                  <span className="truncate">
                    {busy
                      ? 'Registrando...'
                      : `Confirmar ${TIPO_BATIDA_LABELS[tipoEscolhido]}`}
                  </span>
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
