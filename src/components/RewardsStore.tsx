import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, Timestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Premio, Resgate } from '../types';
import { ShoppingBag, Gift, CheckCircle, AlertCircle, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RewardsStoreProps {
  userData: User | null;
  activeSector: string;
}

export default function RewardsStore({ userData, activeSector }: RewardsStoreProps) {
  const [premios, setPremios] = useState<Premio[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'premios'), where('ativo', '==', true));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Premio))
        .filter(p => !p.setor || p.setor === activeSector);
      setPremios(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeSector]);

  const formatPoints = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(1).replace('.', ',');
  };

  const handleRedeem = async (premio: Premio) => {
    if (!userData) return;
    if (premio.quantidade <= 0) {
      setError('Este prêmio está esgotado.');
      setTimeout(() => setError(null), 3000);
      return;
    }
    if (userData.saldo_creditos < premio.creditos_necessarios) {
      setError('Saldo insuficiente para resgatar este prêmio.');
      setTimeout(() => setError(null), 3000);
      return;
    }

    setRedeeming(premio.id);
    setError(null);

    try {
      // 1. Create redemption request
      await addDoc(collection(db, 'resgates'), {
        user_id: userData.id,
        userName: userData.nome,
        premio_id: premio.id,
        premioName: premio.nome,
        creditos_gastos: premio.creditos_necessarios,
        status: 'pendente',
        data: Timestamp.now(),
        setor: userData.setor || activeSector || 'Agendamento',
      });

      // 2. Deduct credits from user
      const userRef = doc(db, 'users', userData.id);
      await updateDoc(userRef, {
        saldo_creditos: increment(-premio.creditos_necessarios)
      });

      // 3. Deduct quantity from prize
      const premioRef = doc(db, 'premios', premio.id);
      await updateDoc(premioRef, {
        quantidade: increment(-1)
      });

      setSuccess(premio.nome);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError('Erro ao resgatar prêmio: ' + err.message);
    } finally {
      setRedeeming(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Loja de Prêmios 🎁</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Troque seus créditos por recompensas incríveis.</p>
        </div>
        <div className="flex items-center gap-3 px-6 py-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none">
          <Award className="w-6 h-6 text-white" />
          <div className="text-white">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-none">Seu Saldo</p>
            <p className="text-xl font-black leading-none mt-1">{formatPoints(userData?.saldo_creditos || 0)} pts</p>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-2xl flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </motion.div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-sm rounded-2xl flex items-center gap-3"
          >
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            Resgate de <strong>{success}</strong> solicitado com sucesso!
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {premios.length === 0 && !loading ? (
          <div className="col-span-full py-20 text-center text-slate-400 dark:text-slate-500">
            Nenhum prêmio disponível no momento.
          </div>
        ) : (
          premios.map((premio) => {
            const canAfford = (userData?.saldo_creditos || 0) >= premio.creditos_necessarios;
            const inStock = premio.quantidade > 0;
            const canRedeem = canAfford && inStock;
            
            return (
              <motion.div
                key={premio.id}
                whileHover={{ y: -5 }}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden flex flex-col"
              >
                <div className="h-40 bg-slate-50 dark:bg-slate-800 flex items-center justify-center relative">
                  {premio.foto_url ? (
                    <img src={premio.foto_url} alt={premio.nome} className="w-full h-full object-cover" />
                  ) : (
                    <div className="bg-white dark:bg-slate-700 p-4 rounded-2xl shadow-sm">
                      <Gift className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
                    </div>
                  )}
                  <div className="absolute top-4 right-4 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded-lg">
                    {formatPoints(premio.creditos_necessarios)} pts
                  </div>
                  {!inStock && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                      <span className="text-white font-black uppercase tracking-widest text-sm bg-red-600 px-4 py-1 rounded-full">Esgotado</span>
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{premio.nome}</h3>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${inStock ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
                      {premio.quantidade} un
                    </span>
                  </div>
                  <button
                    onClick={() => handleRedeem(premio)}
                    disabled={!canRedeem || redeeming === premio.id}
                    className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                      canRedeem
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 dark:shadow-none'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {redeeming === premio.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        {!inStock ? 'Esgotado' : !canAfford ? 'Saldo Insuficiente' : 'Resgatar'}
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
