import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Atividade, Resgate } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TrendingUp, Clock, CheckCircle, XCircle, Gift, Award } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  userData: User | null;
}

export default function Dashboard({ userData }: DashboardProps) {
  const [activities, setActivities] = useState<Atividade[]>([]);
  const [resgates, setResgates] = useState<Resgate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData) return;

    const q = query(
      collection(db, 'atividades'),
      where('user_id', '==', userData.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Atividade));
      // Sort client-side to avoid composite index requirement
      const sortedDocs = docs.sort((a, b) => b.data.toMillis() - a.data.toMillis()).slice(0, 5);
      setActivities(sortedDocs);
      setLoading(false);
    }, (error) => {
      console.error("Erro ao carregar atividades:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  useEffect(() => {
    if (!userData) return;

    const q = query(
      collection(db, 'resgates'),
      where('user_id', '==', userData.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resgate));
      // Sort client-side to avoid composite index requirement
      const sortedDocs = docs.sort((a, b) => b.data.toMillis() - a.data.toMillis()).slice(0, 5);
      setResgates(sortedDocs);
    }, (error) => {
      console.error("Erro ao carregar resgates:", error);
    });

    return () => unsubscribe();
  }, [userData]);

  const stats = [
    { label: 'Saldo Atual', value: userData?.saldo_creditos || 0, icon: Award, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Atividades Pendentes', value: activities.filter(a => a.status === 'pendente').length, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Resgates Realizados', value: resgates.length, icon: Gift, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Olá, {userData?.nome}! 👋</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Acompanhe seu progresso e conquiste novos prêmios.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Equipe: {userData?.equipe}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none flex items-center gap-4"
          >
            <div className={`${stat.bg} dark:bg-slate-800 p-4 rounded-2xl`}>
              <stat.icon className={`w-6 h-6 ${stat.color} dark:text-indigo-400`} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activities */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Atividades Recentes</h2>
            <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300">Ver tudo</button>
          </div>
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {activities.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">Nenhuma atividade registrada.</div>
            ) : (
              activities.map((activity) => (
                <div key={activity.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-xl ${
                      activity.status === 'aprovado' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' :
                      activity.status === 'recusado' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' :
                      'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                    }`}>
                      {activity.status === 'aprovado' ? <CheckCircle className="w-5 h-5" /> :
                       activity.status === 'recusado' ? <XCircle className="w-5 h-5" /> :
                       <Clock className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{activity.tipo_atividade}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {format(activity.data.toDate(), "d 'de' MMMM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">+{activity.creditos} pts</p>
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${
                      activity.status === 'aprovado' ? 'text-emerald-600 dark:text-emerald-400' :
                      activity.status === 'recusado' ? 'text-red-600 dark:text-red-400' :
                      'text-amber-600 dark:text-amber-400'
                    }`}>
                      {activity.status}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Redemptions */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Resgates de Prêmios</h2>
            <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300">Ver tudo</button>
          </div>
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {resgates.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">Nenhum resgate solicitado.</div>
            ) : (
              resgates.map((resgate) => (
                <div key={resgate.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Prêmio #{resgate.premio_id.slice(0, 4)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {format(resgate.data.toDate(), "d 'de' MMMM", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      resgate.status === 'entregue' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' :
                      resgate.status === 'aprovado' ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' :
                      'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                    }`}>
                      {resgate.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
