/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import React from 'react';
import { onAuthStateChanged, User as FirebaseUser, signOut, updatePassword } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, addDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User, UserRole } from './types';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import AdminPanel from './components/AdminPanel';
import ActivityForm from './components/ActivityForm';
import RewardsStore from './components/RewardsStore';
import Leaderboard from './components/Leaderboard';
import { LogOut, LayoutDashboard, PlusCircle, Trophy, ShoppingBag, ShieldCheck, Menu, X, Sun, Moon, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { COMPANY_LOGO, SETORES } from './constants';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [selectedSector, setSelectedSector] = useState<string>('Todos');

  const userSectorsList = useMemo(() => {
    if (!userData) return [];
    if (userData.tipo === 'admin') return SETORES;
    return userData.setores && userData.setores.length > 0 
      ? userData.setores 
      : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
  }, [userData]);

  const activeSector = selectedSector;

  useEffect(() => {
    if (!userData) return;
    if (userData.tipo === 'admin') {
      // Keep selectedSector as is
    } else {
      const sectors = userData.setores && userData.setores.length > 0 
        ? userData.setores 
        : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
      if (sectors.length === 1) {
        setSelectedSector(sectors[0]);
      } else if (sectors.length > 1) {
        setSelectedSector('Todos');
      } else {
        setSelectedSector('Agendamento');
      }
    }
  }, [userData]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser);
        if (firebaseUser) {
          // Check if user exists in Firestore
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (!userDoc.exists()) {
            // Create default user profile
            const isDefaultAdmin = firebaseUser.email?.toLowerCase() === 'samuel.bagolin@setuptecnologia.com.br';
            const newUser: User = {
              id: firebaseUser.uid,
              nome: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Usuário',
              email: firebaseUser.email || '',
              tipo: isDefaultAdmin ? 'admin' : 'colaborador',
              saldo_creditos: 0,
              pontos_totais: 0,
              equipe: 'Geral',
              setor: 'Geral',
              foto_url: firebaseUser.photoURL || '',
            };
            await setDoc(userDocRef, newUser);
            setUserData(newUser);
          } else {
            const data = userDoc.data() as User;
            // Ensure email in Firestore matches Auth email
            if (firebaseUser.email && data.email !== firebaseUser.email) {
              await updateDoc(userDocRef, { email: firebaseUser.email });
              data.email = firebaseUser.email;
            }
            
            // Force default admin email to be admin
            const isDefaultAdmin = firebaseUser.email?.toLowerCase() === 'samuel.bagolin@setuptecnologia.com.br';
            if (isDefaultAdmin && data.tipo !== 'admin') {
              await updateDoc(userDocRef, { tipo: 'admin' });
              data.tipo = 'admin';
            }
            
            // Seed prizes if admin
            if (data.tipo === 'admin') {
              const prizesRef = collection(db, 'premios');
              const prizesSnap = await getDoc(doc(db, 'metadata', 'prizes_seeded'));
              if (!prizesSnap.exists()) {
                const initialPrizes = [
                  { nome: 'Caixa de chocolate', creditos_necessarios: 20, ativo: true, foto_url: 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=400', quantidade: 10 },
                  { nome: 'Energético', creditos_necessarios: 10, ativo: true, foto_url: 'https://images.unsplash.com/photo-1622543925917-763c34d15384?w=400', quantidade: 20 },
                  { nome: 'Salgadinho', creditos_necessarios: 8, ativo: true, foto_url: 'https://images.unsplash.com/photo-1599490659213-e2b9527bb087?w=400', quantidade: 15 },
                  { nome: 'Bolacha', creditos_necessarios: 6, ativo: true, foto_url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400', quantidade: 30 },
                ];
                for (const p of initialPrizes) {
                  await addDoc(prizesRef, p);
                }
                await setDoc(doc(db, 'metadata', 'prizes_seeded'), { seeded: true });
              }

              // Seed activity types
              const activityTypesRef = collection(db, 'tipos_atividades');
              const activityTypesSnap = await getDoc(doc(db, 'metadata', 'activity_types_seeded'));
              if (!activityTypesSnap.exists()) {
                const initialTypes = [
                  { label: 'Avaliação Positiva', value: 'Avaliação Positiva', credits: 1 },
                  { label: 'Pré-Retenção', value: 'Pré-Retenção', credits: 3 },
                  { label: 'Recebimento Inadimplência', value: 'Recebimento Inadimplência', credits: 4 },
                ];
                for (const t of initialTypes) {
                  await addDoc(activityTypesRef, t);
                }
                await setDoc(doc(db, 'metadata', 'activity_types_seeded'), { seeded: true });
              }
            }
            
            // Listen for real-time updates
            onSnapshot(userDocRef, (doc) => {
              setUserData(doc.data() as User);
            });
          }
        } else {
          setUserData(null);
        }
      } catch (error) {
        console.error("Auth state change error:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    signOut(auth);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    try {
      await updatePassword(auth.currentUser, newPassword);
      alert('Senha alterada com sucesso!');
      setShowPasswordModal(false);
      setNewPassword('');
    } catch (error: any) {
      console.error(error);
      alert(`Erro ao alterar senha: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'líder', 'colaborador'] },
    { id: 'activity', label: 'Registrar Atividade', icon: PlusCircle, roles: ['colaborador', 'líder', 'admin'] },
    { id: 'rewards', label: 'Prêmios', icon: ShoppingBag, roles: ['colaborador', 'líder', 'admin'] },
    { id: 'leaderboard', label: 'Ranking', icon: Trophy, roles: ['colaborador', 'líder', 'admin'] },
    { id: 'admin', label: 'Administração', icon: ShieldCheck, roles: ['admin', 'líder'] },
  ];

  const userRole = (userData?.tipo || 'colaborador').toLowerCase() as UserRole;
  const filteredTabs = tabs.filter(tab => tab.roles.includes(userRole));

  const renderContent = () => {
    switch (currentTab) {
      case 'dashboard': return <Dashboard userData={userData} activeSector={activeSector} />;
      case 'activity': return <ActivityForm userData={userData} activeSector={activeSector} onComplete={() => setCurrentTab('dashboard')} />;
      case 'rewards': return <RewardsStore userData={userData} activeSector={activeSector} />;
      case 'leaderboard': return <Leaderboard userData={userData} activeSector={activeSector} />;
      case 'admin': return <AdminPanel userData={userData} activeSector={activeSector} />;
      default: return <Dashboard userData={userData} activeSector={activeSector} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row transition-colors duration-300">
      {/* Mobile Header */}
      <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-blue-100 dark:bg-blue-900/30 p-1.5 rounded-lg">
            <Trophy className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <span className="font-bold text-slate-800 dark:text-white tracking-tight">Gamificação CS</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-slate-600 dark:text-slate-400">
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-600 dark:text-slate-400">
            {isSidebarOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {(isSidebarOpen || !isMobile) && (
          <motion.aside
            initial={isMobile ? { x: -300 } : false}
            animate={{ x: 0 }}
            exit={isMobile ? { x: -300 } : false}
            className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-40 flex flex-col transition-all duration-300 ${isMobile && !isSidebarOpen ? '-translate-x-full' : 'translate-x-0'}`}
          >
            <div className="p-6 hidden md:flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-xl shadow-lg shadow-blue-100/50 dark:shadow-none">
                  <Trophy className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <span className="font-bold text-xl text-slate-800 dark:text-white tracking-tight">Gamificação CS</span>
              </div>
            </div>

            {(userData?.tipo === 'admin' || userSectorsList.length > 1) && (
              <div className="px-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  Setor Ativo ({userData?.tipo === 'admin' ? 'Admin' : 'Meus Setores'})
                </label>
                <select
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                  className="w-full text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                >
                  <option value="Todos">Todos os Setores</option>
                  {userSectorsList.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex-1 px-4 py-4 space-y-1">
              {filteredTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setCurrentTab(tab.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    currentTab === tab.id
                      ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <tab.icon className={`w-5 h-5 ${currentTab === tab.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 mb-2"
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                {isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
              </button>
              
              <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 mb-4">
                <div className="flex items-center gap-3 mb-2">
                  {userData?.foto_url ? (
                    <img src={userData.foto_url} alt={userData.nome} className="w-10 h-10 rounded-full object-cover border-2 border-indigo-500" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-700 dark:text-indigo-400 font-bold">
                      {userData?.nome?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{userData?.nome}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate mb-1">{userData?.email}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize font-medium">{userData?.tipo} • {userData?.setor}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700 mb-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Saldo</span>
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    {Number.isInteger(userData?.saldo_creditos || 0) 
                      ? (userData?.saldo_creditos || 0).toString() 
                      : (userData?.saldo_creditos || 0).toFixed(1).replace('.', ',')
                    } pts
                  </span>
                </div>
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="w-full flex items-center justify-center gap-2 py-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-indigo-900/30 hover:bg-indigo-50 transition-all"
                >
                  <Key className="w-3 h-3" />
                  Alterar Senha
                </button>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all duration-200"
              >
                <LogOut className="w-5 h-5" />
                Sair
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {renderContent()}
        </div>
      </main>

      {/* Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Alterar Senha</h2>
                <button onClick={() => setShowPasswordModal(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X />
                </button>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nova Senha</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Mínimo 6 caracteres"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 transition-all"
                >
                  Confirmar Alteração
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
