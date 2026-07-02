import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Atividade, Resgate } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { TrendingUp, Clock, CheckCircle, XCircle, Gift, Award, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  userData: User | null;
  activeSector?: string;
}

export default function Dashboard({ userData, activeSector }: DashboardProps) {
  const [activities, setActivities] = useState<Atividade[]>([]);
  const [resgates, setResgates] = useState<Resgate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedActivity, setSelectedActivity] = useState<Atividade | null>(null);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [showAllResgates, setShowAllResgates] = useState(false);

  useEffect(() => {
    if (!userData) return;

    const q = query(
      collection(db, 'atividades'),
      where('user_id', '==', userData.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Atividade));
      // Sort client-side to avoid composite index requirement
      const sortedDocs = docs.sort((a, b) => b.data.toMillis() - a.data.toMillis());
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
      const sortedDocs = docs.sort((a, b) => b.data.toMillis() - a.data.toMillis());
      setResgates(sortedDocs);
    }, (error) => {
      console.error("Erro ao carregar resgates:", error);
    });

    return () => unsubscribe();
  }, [userData]);

  const formatPoints = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(1).replace('.', ',');
  };

  const stats = [
    { label: 'Saldo Atual', value: formatPoints(userData?.saldo_creditos || 0), icon: Award, color: 'text-indigo-600', bg: 'bg-indigo-50' },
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
            <button 
              onClick={() => setShowAllActivities(true)}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
            >
              Ver tudo
            </button>
          </div>
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {activities.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">Nenhuma atividade registrada.</div>
            ) : (
              activities.slice(0, 5).map((activity) => (
                <div 
                  key={activity.id} 
                  onClick={() => setSelectedActivity(activity)}
                  className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-xl group-hover:scale-110 transition-transform ${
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
                      {activity.status === 'recusado' && activity.motivo_recusa && (
                        <p className="text-[10px] text-red-500 dark:text-red-400 mt-1 font-medium italic">
                          Motivo: {activity.motivo_recusa}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <div>
                      {activity.status !== 'recusado' && (
                        <p className="text-sm font-bold text-slate-900 dark:text-white">+{formatPoints(activity.creditos)} pts</p>
                      )}
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${
                        activity.status === 'aprovado' ? 'text-emerald-600 dark:text-emerald-400' :
                        activity.status === 'recusado' ? 'text-red-600 dark:text-red-400' :
                        'text-amber-600 dark:text-amber-400'
                      }`}>
                        {activity.status}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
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
            <button 
              onClick={() => setShowAllResgates(true)}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
            >
              Ver tudo
            </button>
          </div>
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {resgates.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500">Nenhum resgate solicitado.</div>
            ) : (
              resgates.slice(0, 5).map((resgate) => (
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

      {/* Activity Details Modal */}
      <AnimatePresence>
        {selectedActivity && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800"
            >
              <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Detalhes da Atividade</h3>
                <button 
                  onClick={() => setSelectedActivity(null)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${
                    selectedActivity.status === 'aprovado' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' :
                    selectedActivity.status === 'recusado' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' :
                    'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                  }`}>
                    {selectedActivity.status === 'aprovado' ? <CheckCircle className="w-8 h-8" /> :
                     selectedActivity.status === 'recusado' ? <XCircle className="w-8 h-8" /> :
                     <Clock className="w-8 h-8" />}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{selectedActivity.tipo_atividade}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {format(selectedActivity.data.toDate(), "d 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Status</p>
                    <p className={`text-sm font-bold uppercase ${
                      selectedActivity.status === 'aprovado' ? 'text-emerald-600' :
                      selectedActivity.status === 'recusado' ? 'text-red-600' :
                      'text-amber-600'
                    }`}>
                      {selectedActivity.status}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Pontuação</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedActivity.status === 'recusado' ? '0 pts' : `+${formatPoints(selectedActivity.creditos)} pts`}
                    </p>
                  </div>
                </div>

                {selectedActivity.status === 'recusado' && selectedActivity.motivo_recusa && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-2xl">
                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-wider mb-1">Motivo da Recusa</p>
                    <p className="text-sm text-red-600 dark:text-red-400 font-medium italic">"{selectedActivity.motivo_recusa}"</p>
                  </div>
                )}

                {selectedActivity.observacao && (
                  <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Sua Observação</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      {selectedActivity.observacao}
                    </p>
                  </div>
                )}

                {selectedActivity.anexo_url && (
                  <a 
                    href={selectedActivity.anexo_url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="w-full py-4 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-all"
                  >
                    <ExternalLink className="w-5 h-5" />
                    Ver Evidência no Pipedrive
                  </a>
                )}

                <button 
                  onClick={() => setSelectedActivity(null)}
                  className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                >
                  Fechar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* All Activities Modal */}
      <AnimatePresence>
        {showAllActivities && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Todas as Atividades</h3>
                <button 
                  onClick={() => setShowAllActivities(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2">
                <div className="divide-y divide-slate-50 dark:divide-slate-800">
                  {activities.map((activity) => (
                    <div 
                      key={activity.id} 
                      onClick={() => {
                        setSelectedActivity(activity);
                        setShowAllActivities(false);
                      }}
                      className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer group"
                    >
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
                        {activity.status !== 'recusado' && (
                          <p className="text-sm font-bold text-slate-900 dark:text-white">+{formatPoints(activity.creditos)} pts</p>
                        )}
                        <p className={`text-[10px] font-bold uppercase tracking-wider ${
                          activity.status === 'aprovado' ? 'text-emerald-600 dark:text-emerald-400' :
                          activity.status === 'recusado' ? 'text-red-600 dark:text-red-400' :
                          'text-amber-600 dark:text-amber-400'
                        }`}>
                          {activity.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* All Resgates Modal */}
      <AnimatePresence>
        {showAllResgates && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Todos os Resgates</h3>
                <button 
                  onClick={() => setShowAllResgates(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2">
                <div className="divide-y divide-slate-50 dark:divide-slate-800">
                  {resgates.map((resgate) => (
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
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
