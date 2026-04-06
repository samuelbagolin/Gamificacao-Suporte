import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { User } from '../types';
import { Trophy, Medal, Award, TrendingUp, Users } from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardProps {
  userData: User | null;
}

export default function Leaderboard({ userData }: LeaderboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('pontos_totais', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setUsers(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const formatPoints = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(1).replace('.', ',');
  };

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0: return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 1: return <Medal className="w-6 h-6 text-slate-400" />;
      case 2: return <Medal className="w-6 h-6 text-amber-600" />;
      default: return <span className="text-sm font-bold text-slate-400">#{index + 1}</span>;
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Ranking Geral 🏆</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Veja quem são os destaques da semana.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Total de Participantes: {users.length}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top 3 Podium */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600"></div>
            <div className="w-24 h-24 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-3xl mb-4 border-4 border-white dark:border-slate-800 shadow-lg overflow-hidden">
              {users[0]?.foto_url ? (
                <img src={users[0].foto_url} alt={users[0].nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                users[0]?.nome.charAt(0).toUpperCase()
              )}
            </div>
            <Trophy className="w-10 h-10 text-yellow-500 absolute top-12 right-12 -rotate-12" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{users[0]?.nome}</h2>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-4">{users[0]?.setor}</p>
            <div className="bg-indigo-50 dark:bg-indigo-900/20 px-6 py-2 rounded-2xl">
              <span className="text-2xl font-black text-indigo-700 dark:text-indigo-400">{formatPoints(users[0]?.pontos_totais || 0)} pts</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {users.slice(1, 3).map((user, i) => (
              <div key={user.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold text-xl mb-3 border-2 border-white dark:border-slate-800 shadow-md overflow-hidden">
                  {user.foto_url ? (
                    <img src={user.foto_url} alt={user.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    user.nome.charAt(0).toUpperCase()
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate w-full">{user.nome}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate w-full">{user.setor}</p>
                <p className="text-xs font-black text-indigo-600 dark:text-indigo-400 mt-2">{formatPoints(user.pontos_totais)} pts</p>
              </div>
            ))}
          </div>
        </div>

        {/* Full List */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top 10 Colaboradores</h2>
          </div>
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {users.map((user, index) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${user.id === userData?.id ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 flex items-center justify-center">
                    {getRankIcon(index)}
                  </div>
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold overflow-hidden">
                    {user.foto_url ? (
                      <img src={user.foto_url} alt={user.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      user.nome.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {user.nome}
                      {user.id === userData?.id && <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full font-bold uppercase">Você</span>}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{user.setor}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{formatPoints(user.pontos_totais)} pts</p>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    <TrendingUp className="w-3 h-3" />
                    Ativo
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
