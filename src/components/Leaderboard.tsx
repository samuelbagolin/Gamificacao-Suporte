import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { User } from '../types';
import { Trophy, Medal, Award, TrendingUp, Users } from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardProps {
  userData: User | null;
  activeSector: string;
}

export default function Leaderboard({ userData, activeSector }: LeaderboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      
      // Only collaborators participate in the leaderboard
      let filtered = docs.filter(u => u.tipo === 'colaborador');
      
      if (userData?.tipo === 'líder') {
        const leaderSectors = userData.setores && userData.setores.length > 0 
          ? userData.setores 
          : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        filtered = filtered.filter(u => {
          if (u.lider_id === userData.id) return true;
          const userSectors = u.setores && u.setores.length > 0
            ? u.setores
            : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
          return leaderSectors.some(s => userSectors.includes(s));
        });
      }
      
      if (activeSector && activeSector !== 'Todos') {
        filtered = filtered.filter(u => {
          const userSectors = u.setores && u.setores.length > 0
            ? u.setores
            : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
          return userSectors.includes(activeSector);
        });
      }
        
      // Sort desc by points
      const sorted = filtered.sort((a, b) => (b.pontos_totais || 0) - (a.pontos_totais || 0));
      
      setUsers(sorted.slice(0, 10));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeSector, userData]);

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
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Ranking {activeSector === 'Todos' ? 'Geral' : activeSector} 🏆
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Veja quem são os destaques do setor.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Total de Participantes: {users.length}</span>
        </div>
      </header>

      {/* Centered Top 3 Podium */}
      {users.length > 0 && (
        <div className="flex flex-col md:flex-row items-center md:items-end justify-center gap-6 max-w-4xl mx-auto py-6">
          
          {/* 2nd Place */}
          {users[1] && (
            <div className="w-full md:w-64 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center text-center order-2 md:order-1 h-64 justify-center relative">
              <div className="absolute top-4 left-4 bg-slate-100 dark:bg-slate-800 w-8 h-8 rounded-full flex items-center justify-center font-bold text-slate-500">2</div>
              <div className="w-18 h-18 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold mb-3 border-4 border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
                {users[1].foto_url ? (
                  <img src={users[1].foto_url} alt={users[1].nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  users[1].nome.charAt(0).toUpperCase()
                )}
              </div>
              <Medal className="w-6 h-6 text-slate-400 mb-2" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate w-full">{users[1].nome}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate w-full">{users[1].setor}</p>
              <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-2">{formatPoints(users[1].pontos_totais)} pts</p>
            </div>
          )}

          {/* 1st Place */}
          {users[0] && (
            <div className="w-full md:w-72 bg-white dark:bg-slate-900 p-8 rounded-3xl border-2 border-indigo-500 dark:border-indigo-500 shadow-xl flex flex-col items-center text-center order-1 md:order-2 h-80 justify-center relative transform md:-translate-y-4">
              <div className="absolute top-4 left-4 bg-yellow-400 text-yellow-950 w-10 h-10 rounded-full flex items-center justify-center font-black text-lg shadow-md">1</div>
              <div className="w-24 h-24 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-3xl mb-4 border-4 border-yellow-400 shadow-lg overflow-hidden">
                {users[0].foto_url ? (
                  <img src={users[0].foto_url} alt={users[0].nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  users[0].nome.charAt(0).toUpperCase()
                )}
              </div>
              <Trophy className="w-10 h-10 text-yellow-500 mb-2" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate w-full">{users[0].nome}</h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate w-full mb-3">{users[0].setor}</p>
              <div className="bg-indigo-50 dark:bg-indigo-900/20 px-6 py-1.5 rounded-full">
                <span className="text-lg font-black text-indigo-700 dark:text-indigo-400">{formatPoints(users[0].pontos_totais || 0)} pts</span>
              </div>
            </div>
          )}

          {/* 3rd Place */}
          {users[2] && (
            <div className="w-full md:w-64 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col items-center text-center order-3 h-64 justify-center relative">
              <div className="absolute top-4 left-4 bg-slate-100 dark:bg-slate-800 w-8 h-8 rounded-full flex items-center justify-center font-bold text-slate-500">3</div>
              <div className="w-18 h-18 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold mb-3 border-4 border-amber-500/30 shadow-md overflow-hidden">
                {users[2].foto_url ? (
                  <img src={users[2].foto_url} alt={users[2].nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  users[2].nome.charAt(0).toUpperCase()
                )}
              </div>
              <Medal className="w-6 h-6 text-amber-600 mb-2" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate w-full">{users[2].nome}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate w-full">{users[2].setor}</p>
              <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-2">{formatPoints(users[2].pontos_totais)} pts</p>
            </div>
          )}

        </div>
      )}

      {/* Full List Below */}
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden">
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
  );
}
