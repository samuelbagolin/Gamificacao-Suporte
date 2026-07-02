import { useState, useEffect } from 'react';
import { collection, addDoc, Timestamp, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { User, TipoAtividade } from '../types';
import { Camera, Upload, Send, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React from 'react';

interface ActivityFormProps {
  userData: User | null;
  activeSector: string;
  onComplete: () => void;
}

export default function ActivityForm({ userData, activeSector, onComplete }: ActivityFormProps) {
  const [activityTypes, setActivityTypes] = useState<TipoAtividade[]>([]);
  const [tipoAtividade, setTipoAtividade] = useState('');
  const [observacao, setObservacao] = useState('');
  const [pipedriveLink, setPipedriveLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'tipos_atividades'), (snapshot) => {
      const types = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as TipoAtividade))
        .filter(t => !t.setor || t.setor === activeSector);
      setActivityTypes(types);
      if (types.length > 0) {
        setTipoAtividade(types[0].value);
      }
    });
    return () => unsub();
  }, [activeSector]);

  const formatPoints = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(1).replace('.', ',');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData) return;

    setLoading(true);
    setError('');

    try {
      const selectedType = activityTypes.find(t => t.value === tipoAtividade);
      
      await addDoc(collection(db, 'atividades'), {
        user_id: userData.id,
        userName: userData.nome,
        tipo_atividade: tipoAtividade,
        anexo_url: pipedriveLink,
        status: 'pendente',
        creditos: selectedType?.credits || 0,
        data: Timestamp.now(),
        observacao,
        setor: userData.setor || activeSector || 'Agendamento',
      });

      setSuccess(true);
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (err: any) {
      setError('Erro ao registrar atividade: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="bg-emerald-100 dark:bg-emerald-900/20 p-6 rounded-full mb-6"
        >
          <CheckCircle className="w-16 h-16 text-emerald-600 dark:text-emerald-400" />
        </motion.div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Atividade Registrada!</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Sua evidência foi enviada para aprovação.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Registrar Atividade</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Envie o link do Pipedrive para acumular créditos.</p>
        <p className="text-amber-600 dark:text-amber-400 text-sm font-bold mt-2 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-xl border border-amber-100 dark:border-amber-900/30">
          ⚠️ Atenção: A evidência deve ser registrada obrigatoriamente no Pipedrive também.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Tipo de Atividade</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activityTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => setTipoAtividade(type.value)}
                className={`p-4 rounded-2xl border-2 transition-all text-left ${
                  tipoAtividade === type.value
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400'
                    : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider mb-1 opacity-70">{formatPoints(type.credits)} pts</p>
                <p className="text-sm font-bold leading-tight">{type.label}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Link do Pipedrive (Obrigatório)</label>
          <div className="relative">
            <ExternalLink className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="url"
              value={pipedriveLink}
              onChange={(e) => setPipedriveLink(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all dark:text-white"
              placeholder="https://suaempresa.pipedrive.com/deal/..."
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Observação (Opcional)</label>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all min-h-[100px] dark:text-white"
            placeholder="Descreva brevemente a atividade..."
          />
        </div>

        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-2xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              Enviando...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Enviar para Aprovação
            </>
          )}
        </button>
      </form>
    </div>
  );
}
