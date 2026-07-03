import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, increment, addDoc, Timestamp, deleteDoc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as signOutAuth } from 'firebase/auth';
import { db } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { User, Atividade, Premio, Resgate, UserRole, TipoAtividade } from '../types';
import { CheckCircle, XCircle, Users, Gift, Clock, ShieldCheck, Plus, Trash2, Edit2, ExternalLink, Award, Trophy, ListChecks, X, RefreshCw, History, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React from 'react';
import { SETORES } from '../constants';

interface AdminPanelProps {
  userData: User | null;
  activeSector: string;
}

export default function AdminPanel({ userData, activeSector }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState('atividades');
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [activities, setActivities] = useState<Atividade[]>([]);
  const [premios, setPremios] = useState<Premio[]>([]);
  const [resgates, setResgates] = useState<Resgate[]>([]);
  const [activityTypes, setActivityTypes] = useState<TipoAtividade[]>([]);
  const [loading, setLoading] = useState(true);

  // New Prize Form
  const [showPrizeForm, setShowPrizeForm] = useState(false);
  const [newPrize, setNewPrize] = useState({ nome: '', creditos_necessarios: 0, foto_url: '', quantidade: 0, setor: '' });

  // New User Form
  const [showUserForm, setShowUserForm] = useState(false);
  const [newUser, setNewUser] = useState({ nome: '', email: '', password: '', tipo: 'colaborador' as UserRole, equipe: '', setor: '', foto_url: '', lider_id: '' });
  const [newUserSetores, setNewUserSetores] = useState<string[]>([]);

  // New Activity Type Form
  const [showActivityTypeForm, setShowActivityTypeForm] = useState(false);
  const [newActivityType, setNewActivityType] = useState({ label: '', credits: 0, setor: '' });

  // Editing states
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingUserSetores, setEditingUserSetores] = useState<string[]>([]);
  const [editingPrize, setEditingPrize] = useState<Premio | null>(null);
  const [editingActivityType, setEditingActivityType] = useState<TipoAtividade | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // History states
  const [historyActivities, setHistoryActivities] = useState<Atividade[]>([]);
  const [historyResgates, setHistoryResgates] = useState<Resgate[]>([]);
  const [searchHistory, setSearchHistory] = useState('');
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  const filteredActivities = useMemo(() => {
    if (userData?.tipo === 'líder') {
      const leaderSectors = userData.setores && userData.setores.length > 0 
        ? userData.setores 
        : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
      return activities.filter(a => {
        const u = allUsers.find(user => user.id === a.user_id);
        if (!u) return false;
        if (u.lider_id === userData.id) return true;
        const userSectors = u.setores && u.setores.length > 0
          ? u.setores
          : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        return leaderSectors.some(s => userSectors.includes(s));
      });
    }
    return activities;
  }, [activities, allUsers, userData]);

  const filteredResgates = useMemo(() => {
    if (userData?.tipo === 'líder') {
      const leaderSectors = userData.setores && userData.setores.length > 0 
        ? userData.setores 
        : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
      return resgates.filter(r => {
        const u = allUsers.find(user => user.id === r.user_id);
        if (!u) return false;
        if (u.lider_id === userData.id) return true;
        const userSectors = u.setores && u.setores.length > 0
          ? u.setores
          : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        return leaderSectors.some(s => userSectors.includes(s));
      });
    }
    return resgates;
  }, [resgates, allUsers, userData]);

  const filteredHistoryActivities = useMemo(() => {
    if (userData?.tipo === 'líder') {
      const leaderSectors = userData.setores && userData.setores.length > 0 
        ? userData.setores 
        : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
      return historyActivities.filter(a => {
        const u = allUsers.find(user => user.id === a.user_id);
        if (!u) return false;
        if (u.lider_id === userData.id) return true;
        const userSectors = u.setores && u.setores.length > 0
          ? u.setores
          : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        return leaderSectors.some(s => userSectors.includes(s));
      });
    }
    return historyActivities;
  }, [historyActivities, allUsers, userData]);

  const filteredHistoryResgates = useMemo(() => {
    if (userData?.tipo === 'líder') {
      const leaderSectors = userData.setores && userData.setores.length > 0 
        ? userData.setores 
        : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
      return historyResgates.filter(r => {
        const u = allUsers.find(user => user.id === r.user_id);
        if (!u) return false;
        if (u.lider_id === userData.id) return true;
        const userSectors = u.setores && u.setores.length > 0
          ? u.setores
          : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        return leaderSectors.some(s => userSectors.includes(s));
      });
    }
    return historyResgates;
  }, [historyResgates, allUsers, userData]);

  const [isRejecting, setIsRejecting] = useState<string | null>(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');

  const formatPoints = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(1).replace('.', ',');
  };

  useEffect(() => {
    if (!userData || (userData.tipo !== 'admin' && userData.tipo !== 'líder')) return;

    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      setAllUsers(docs);
      if (userData.tipo === 'líder') {
        const leaderSectors = userData.setores && userData.setores.length > 0 
          ? userData.setores 
          : (userData.setor ? userData.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
        docs = docs.filter(u => {
          if (u.lider_id === userData.id) return true;
          const userSectors = u.setores && u.setores.length > 0
            ? u.setores
            : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
          return leaderSectors.some(s => userSectors.includes(s));
        });
      }
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(u => {
          const userSectors = u.setores && u.setores.length > 0
            ? u.setores
            : (u.setor ? u.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
          return userSectors.includes(activeSector);
        });
      }
      setUsers(docs);
    });

    const unsubActivities = onSnapshot(query(collection(db, 'atividades'), where('status', '==', 'pendente')), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Atividade));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(a => a.setor === activeSector);
      }
      setActivities(docs);
    });

    const unsubPremios = onSnapshot(collection(db, 'premios'), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Premio));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(p => !p.setor || p.setor === activeSector);
      }
      setPremios(docs);
    });

    const unsubResgates = onSnapshot(query(collection(db, 'resgates'), where('status', '!=', 'entregue')), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resgate));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(r => r.setor === activeSector);
      }
      setResgates(docs);
    });

    const unsubActivityTypes = onSnapshot(collection(db, 'tipos_atividades'), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TipoAtividade));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(t => !t.setor || t.setor === activeSector);
      }
      setActivityTypes(docs);
    });

    const unsubHistoryActivities = onSnapshot(query(collection(db, 'atividades'), where('status', 'in', ['aprovado', 'recusado'])), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Atividade));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(a => a.setor === activeSector);
      }
      setHistoryActivities(docs);
    });

    const unsubHistoryResgates = onSnapshot(query(collection(db, 'resgates'), where('status', 'in', ['aprovado', 'entregue'])), (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Resgate));
      if (activeSector && activeSector !== 'Todos') {
        docs = docs.filter(r => r.setor === activeSector);
      }
      setHistoryResgates(docs);
    });

    setLoading(false);
    return () => {
      unsubUsers();
      unsubActivities();
      unsubPremios();
      unsubResgates();
      unsubActivityTypes();
      unsubHistoryActivities();
      unsubHistoryResgates();
    };
  }, [userData, activeSector]);

  const handleRecalculateUserScore = async (userId: string, isRecursive = false) => {
    if (!userData) return;
    
    try {
      console.log(`[Recalculate] Starting for user: ${userId} (Recursive: ${isRecursive})`);
      
      // 1. Get the user document to know their role and leader
      const userSnap = await getDoc(doc(db, 'users', userId));
      if (!userSnap.exists()) {
        console.error(`[Recalculate] User ${userId} not found`);
        return;
      }
      const user = userSnap.data() as User;

      // Security check: Only admin can recalculate anyone, leaders can recalculate their team
      const isAdmin = userData.tipo === 'admin';
      const isTheirLeader = userData.id === user.lider_id;
      
      if (!isAdmin && !isTheirLeader && userData.id !== userId) {
        console.warn(`[Recalculate] Permission denied for ${userData.id} to recalculate ${userId}`);
        return;
      }

      // 2. Calculate points from their OWN approved activities
      const activitiesSnap = await getDocs(query(
        collection(db, 'atividades'),
        where('user_id', '==', userId),
        where('status', '==', 'aprovado')
      ));
      const ownTotalPoints = activitiesSnap.docs.reduce((sum, doc) => {
        const val = Number(doc.data().creditos);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      console.log(`[Recalculate] Own points for ${userId}: ${ownTotalPoints}`);

      // 3. Calculate spent points from redemptions
      const redemptionsSnap = await getDocs(query(
        collection(db, 'resgates'),
        where('user_id', '==', userId),
        where('status', 'in', ['aprovado', 'entregue', 'pendente'])
      ));
      
      const premiosSnap = await getDocs(collection(db, 'premios'));
      const premiosMap = premiosSnap.docs.reduce((acc, doc) => {
        acc[doc.id] = Number(doc.data().creditos_necessarios) || 0;
        return acc;
      }, {} as Record<string, number>);

      const spentPoints = redemptionsSnap.docs.reduce((sum, doc) => {
        const data = doc.data();
        let cost = 0;
        if (data.creditos_gastos !== undefined && data.creditos_gastos !== null) {
          cost = Number(data.creditos_gastos);
        } else {
          cost = Number(premiosMap[data.premio_id]) || 0;
        }
        return sum + (isNaN(cost) ? 0 : cost);
      }, 0);

      console.log(`[Recalculate] Spent points for ${userId}: ${spentPoints}`);

      // 4. If the user is a leader, calculate bonus from their team
      let teamBonus = 0;
      if (user.tipo === 'líder' || user.tipo === 'admin') {
        const teamMembersSnap = await getDocs(query(
          collection(db, 'users'),
          where('lider_id', '==', userId)
        ));
        const teamMemberIds = teamMembersSnap.docs.map(doc => doc.id);
        
        if (teamMemberIds.length > 0) {
          let totalTeamPoints = 0;
          for (let i = 0; i < teamMemberIds.length; i += 30) {
            const chunk = teamMemberIds.slice(i, i + 30);
            const teamActivitiesSnap = await getDocs(query(
              collection(db, 'atividades'),
              where('user_id', 'in', chunk),
              where('status', '==', 'aprovado')
            ));
            totalTeamPoints += teamActivitiesSnap.docs.reduce((sum, doc) => {
              const val = Number(doc.data().creditos);
              return sum + (isNaN(val) ? 0 : val);
            }, 0);
          }
          teamBonus = Math.round(totalTeamPoints * 0.1 * 10) / 10;
        }
      }

      console.log(`[Recalculate] Team bonus for ${userId}: ${teamBonus}`);

      const finalTotalPoints = ownTotalPoints + teamBonus;
      const finalBalance = Math.max(0, finalTotalPoints - spentPoints);

      const roundedTotal = Math.round(finalTotalPoints * 10) / 10;
      const roundedBalance = Math.round(finalBalance * 10) / 10;

      console.log(`[Recalculate] Final for ${userId} - Total: ${roundedTotal}, Balance: ${roundedBalance}`);

      // 5. Update the user document
      await updateDoc(doc(db, 'users', userId), {
        saldo_creditos: roundedBalance,
        pontos_totais: roundedTotal
      });

      // 6. If this user has a leader, recalculate the leader's score too
      if (user.lider_id && !isRecursive) {
        console.log(`[Recalculate] Triggering recursive update for leader: ${user.lider_id}`);
        await handleRecalculateUserScore(user.lider_id, true);
      }
      
      if (!isRecursive) {
        console.log(`[Recalculate] Finished for ${userId}`);
      }
    } catch (error: any) {
      console.error(`[Recalculate] Error for user ${userId}:`, error);
      if (!isRecursive) {
        alert("Erro ao recalcular pontuação: " + error.message);
      }
    }
  };

  const handleApproveActivity = async (activity: Atividade, reason?: string) => {
    if (userData?.tipo !== 'admin' && userData?.tipo !== 'líder') return;
    try {
      const activityRef = doc(db, 'atividades', activity.id);
      
      // Check if already processed to avoid double points
      const activitySnap = await getDoc(activityRef);
      if (activitySnap.exists() && activitySnap.data().status !== 'pendente') {
        console.log("Atividade já processada.");
        return;
      }

      await updateDoc(activityRef, { status: 'aprovado' });

      const userRef = doc(db, 'users', activity.user_id);
      await updateDoc(userRef, { 
        saldo_creditos: increment(Number(activity.creditos)),
        pontos_totais: increment(Number(activity.creditos))
      });

      // Leader Bonus Logic (10% to specific leader)
      const userDoc = await getDoc(userRef);
      const user = userDoc.data() as User;
      
      if (user.lider_id) {
        const leaderRef = doc(db, 'users', user.lider_id);
        const bonus = Math.round(Number(activity.creditos) * 0.1 * 10) / 10;
        await updateDoc(leaderRef, { 
          saldo_creditos: increment(bonus),
          pontos_totais: increment(bonus)
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectActivity = async (id: string) => {
    if (!motivoRecusa.trim()) {
      alert('Por favor, informe o motivo da recusa.');
      return;
    }

    try {
      const activityRef = doc(db, 'atividades', id);
      
      // Check if already processed
      const activitySnap = await getDoc(activityRef);
      if (activitySnap.exists() && activitySnap.data().status !== 'pendente') {
        console.log("Atividade já processada.");
        setIsRejecting(null);
        setMotivoRecusa('');
        return;
      }

      await updateDoc(activityRef, { 
        status: 'recusado',
        motivo_recusa: motivoRecusa.trim()
      });
      setIsRejecting(null);
      setMotivoRecusa('');
    } catch (error) {
      console.error("Erro ao recusar atividade:", error);
    }
  };

  const handleApproveResgate = async (resgateId: string) => {
    await updateDoc(doc(db, 'resgates', resgateId), { status: 'aprovado' });
  };

  const handleDeliverResgate = async (resgateId: string) => {
    await updateDoc(doc(db, 'resgates', resgateId), { status: 'entregue' });
  };

  const handleResetAllScores = async () => {
    if (userData?.tipo !== 'admin') {
      alert('Apenas administradores podem resetar as pontuações.');
      return;
    }

    setIsResetting(true);
    try {
      // 1. Reset all users
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const userPromises = usersSnapshot.docs.map(userDoc => 
        updateDoc(doc(db, 'users', userDoc.id), {
          saldo_creditos: 0,
          pontos_totais: 0
        })
      );
      await Promise.all(userPromises);

      // 2. Clear activities
      const activitiesSnapshot = await getDocs(collection(db, 'atividades'));
      const activityPromises = activitiesSnapshot.docs.map(activityDoc => 
        deleteDoc(doc(db, 'atividades', activityDoc.id))
      );
      await Promise.all(activityPromises);

      // 3. Clear redemptions
      const resgatesSnapshot = await getDocs(collection(db, 'resgates'));
      const resgatePromises = resgatesSnapshot.docs.map(resgateDoc => 
        deleteDoc(doc(db, 'resgates', resgateDoc.id))
      );
      await Promise.all(resgatePromises);

      alert('Sistema resetado com sucesso para produção!');
      setShowResetConfirm(false);
    } catch (err) {
      console.error(err);
      alert('Erro ao resetar sistema.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleAddPrize = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'premios'), {
      nome: newPrize.nome,
      creditos_necessarios: newPrize.creditos_necessarios,
      foto_url: newPrize.foto_url,
      quantidade: newPrize.quantidade,
      ativo: true,
      setor: newPrize.setor || (activeSector !== 'Todos' ? activeSector : 'Agendamento')
    });
    setNewPrize({ nome: '', creditos_necessarios: 0, foto_url: '', quantidade: 0, setor: '' });
    setShowPrizeForm(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Check if user already exists in Firestore by email
      const usersQuery = query(collection(db, 'users'), where('email', '==', newUser.email));
      const usersSnapshot = await getDocs(usersQuery);
      if (!usersSnapshot.empty) {
        alert('Este e-mail já está cadastrado no sistema.');
        return;
      }

      // Create user in Firebase Auth using a secondary app instance
      // to avoid logging out the current admin user
      const secondaryAppName = `secondary-app-${Date.now()}`;
      const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, newUser.email, newUser.password);
      const uid = userCredential.user.uid;

      // Sign out from secondary app
      await signOutAuth(secondaryAuth);

      // Save user data in Firestore with the UID from Auth
      const finalSetores = newUserSetores.length > 0 ? newUserSetores : [activeSector !== 'Todos' ? activeSector : 'Agendamento'];
      await setDoc(doc(db, 'users', uid), {
        id: uid,
        nome: newUser.nome,
        email: newUser.email,
        tipo: newUser.tipo,
        equipe: newUser.equipe,
        setor: finalSetores.join(', '),
        setores: finalSetores,
        foto_url: newUser.foto_url,
        lider_id: newUser.lider_id || null,
        saldo_creditos: 0,
        pontos_totais: 0,
      });

      alert('Usuário criado com sucesso no Firebase Auth e Firestore!');
      setNewUser({ nome: '', email: '', password: '', tipo: 'colaborador', equipe: '', setor: '', foto_url: '', lider_id: '' });
      setNewUserSetores([]);
      setShowUserForm(false);
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        alert('Este e-mail já está em uso por outro usuário.');
      } else {
        alert(`Erro ao criar usuário: ${err.message}`);
      }
    }
  };

  const handleDeletePrize = async (id: string) => {
    if (userData?.tipo !== 'admin' && userData?.tipo !== 'líder') {
      alert('Apenas administradores ou líderes podem excluir prêmios.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'premios', id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrize) return;
    try {
      const prizeRef = doc(db, 'premios', editingPrize.id);
      await updateDoc(prizeRef, {
        nome: editingPrize.nome,
        creditos_necessarios: editingPrize.creditos_necessarios,
        quantidade: editingPrize.quantidade,
        foto_url: editingPrize.foto_url
      });
      setEditingPrize(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (userData?.tipo !== 'admin' && userData?.tipo !== 'líder') {
      alert('Apenas administradores ou líderes podem excluir usuários.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const userRef = doc(db, 'users', editingUser.id);
      const oldUser = users.find(u => u.id === editingUser.id);
      
      // Calculate point differences
      const diffTotal = Number(editingUser.pontos_totais || 0) - (oldUser?.pontos_totais || 0);
      const diffSaldo = Number(editingUser.saldo_creditos || 0) - (oldUser?.saldo_creditos || 0);

      await updateDoc(userRef, {
        nome: editingUser.nome,
        email: editingUser.email,
        equipe: editingUser.equipe || '',
        setor: editingUserSetores.join(', '),
        setores: editingUserSetores,
        foto_url: editingUser.foto_url || '',
        tipo: editingUser.tipo,
        lider_id: editingUser.lider_id || null,
        saldo_creditos: Number(editingUser.saldo_creditos || 0),
        pontos_totais: Number(editingUser.pontos_totais || 0)
      });

      // If points changed and there's a leader, update the leader automatically (10% of the diff)
      if (editingUser.lider_id && (diffTotal !== 0 || diffSaldo !== 0)) {
        const leaderRef = doc(db, 'users', editingUser.lider_id);
        const bonusSaldo = Math.round(diffSaldo * 0.1 * 10) / 10;
        const bonusTotal = Math.round(diffTotal * 0.1 * 10) / 10;
        await updateDoc(leaderRef, {
          saldo_creditos: increment(bonusSaldo),
          pontos_totais: increment(bonusTotal)
        });
      }

      setEditingUser(null);
    } catch (err) {
      console.error(err);
      alert('Erro ao atualizar usuário.');
    }
  };

  const handleUpdateUserRole = async (userId: string, role: UserRole) => {
    await updateDoc(doc(db, 'users', userId), { tipo: role });
  };

  const handleAddActivityType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'tipos_atividades'), {
        label: newActivityType.label,
        value: newActivityType.label,
        credits: Number(newActivityType.credits),
        setor: newActivityType.setor || (activeSector !== 'Todos' ? activeSector : 'Agendamento')
      });
      setNewActivityType({ label: '', credits: 0, setor: '' });
      setShowActivityTypeForm(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateActivityType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingActivityType) return;
    try {
      await updateDoc(doc(db, 'tipos_atividades', editingActivityType.id), {
        label: editingActivityType.label,
        value: editingActivityType.label,
        credits: Number(editingActivityType.credits)
      });
      setEditingActivityType(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteActivityType = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tipos_atividades', id));
    } catch (err) {
      console.error(err);
      alert('Erro ao excluir tipo de atividade.');
    }
  };

  const tabs = [
    { id: 'atividades', label: 'Aprovações', icon: Clock, count: filteredActivities.length },
    { id: 'historico', label: 'Histórico', icon: History },
    { id: 'tipos_atividades', label: 'Atividades', icon: ListChecks, count: activityTypes.length },
    { id: 'resgates', label: 'Resgates', icon: Gift, count: filteredResgates.length },
    { id: 'usuarios', label: 'Usuários', icon: Users, count: users.length },
    { id: 'premios', label: 'Prêmios', icon: Award, count: premios.length },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Painel de Administração 🛡️</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Gerencie usuários, aprove atividades e controle o estoque de prêmios.</p>
          <div className="mt-2 p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl">
            <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium flex items-center gap-2">
              <Trophy className="w-3 h-3" />
              <b>Cálculo de Líderes:</b> Os líderes recebem automaticamente um bônus de 10% sobre o valor de cada atividade aprovada de seus colaboradores vinculados.
              Exemplo: Se um colaborador ganha 10 pontos, seu líder recebe {formatPoints(1)} ponto extra.
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.count > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                activeTab === tab.id ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm shadow-slate-200/50 dark:shadow-none overflow-hidden transition-colors">
        {activeTab === 'atividades' && (
          <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center bg-red-50/50 dark:bg-red-900/10">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-sm font-bold">Zona de Perigo (Produção)</span>
            </div>
            <button
              onClick={() => setShowResetConfirm(true)}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-100 dark:shadow-none transition-all text-xs flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Zerar Tudo para Produção
            </button>
          </div>
        )}

        <AnimatePresence>
          {showResetConfirm && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-slate-900 rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <ShieldCheck className="w-8 h-8" />
                  <h2 className="text-2xl font-bold">Confirmação Crítica</h2>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-6">
                  Esta ação irá zerar o saldo e a pontuação total de <strong>TODOS</strong> os usuários, e excluir todas as atividades e resgates registrados.
                  <br /><br />
                  Tem certeza que deseja prosseguir com o reset para produção?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    disabled={isResetting}
                    className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 transition-all disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleResetAllScores}
                    disabled={isResetting}
                    className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-100 dark:shadow-none hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isResetting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Confirmar Reset'
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {activeTab === 'atividades' && (
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {filteredActivities.length === 0 ? (
              <div className="p-20 text-center text-slate-400 dark:text-slate-500">Nenhuma atividade pendente de aprovação.</div>
            ) : (
              filteredActivities.map((activity) => (
                <div key={activity.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {activity.userPhoto ? (
                      <img src={activity.userPhoto} alt={activity.userName} className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold flex-shrink-0">
                        {activity.userName?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{activity.userName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{activity.tipo_atividade} • {formatPoints(activity.creditos)} pts</p>
                      {activity.observacao && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 italic">"{activity.observacao}"</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {activity.anexo_url && (
                      <a href={activity.anexo_url} target="_blank" rel="noreferrer" className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold">
                        <ExternalLink className="w-4 h-4" />
                        Ver Anexo
                      </a>
                    )}
                    <button
                      onClick={() => setIsRejecting(activity.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-colors"
                      title="Recusar"
                    >
                      <XCircle className="w-6 h-6" />
                    </button>
                    <button
                      onClick={() => handleApproveActivity(activity)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-100 dark:shadow-none transition-all flex items-center gap-2 text-sm"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Aprovar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                Histórico por Colaborador
              </h3>
              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar colaborador..."
                  value={searchHistory}
                  onChange={(e) => setSearchHistory(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-4">
              {users
                .filter(u => u.nome.toLowerCase().includes(searchHistory.toLowerCase()) || u.email.toLowerCase().includes(searchHistory.toLowerCase()))
                .map((user) => {
                  const userActivities = filteredHistoryActivities.filter(a => a.user_id === user.id);
                  const userResgates = filteredHistoryResgates.filter(r => r.user_id === user.id);
                  const isExpanded = expandedUser === user.id;

                  if (userActivities.length === 0 && userResgates.length === 0) return null;

                  return (
                    <div key={user.id} className="border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
                      <button
                        onClick={() => setExpandedUser(isExpanded ? null : user.id)}
                        className="w-full p-4 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {user.foto_url ? (
                            <img src={user.foto_url} alt={user.nome} className="w-10 h-10 rounded-full object-cover border border-indigo-100" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-700 dark:text-indigo-400 font-bold text-sm">
                              {user.nome.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="text-left">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{user.nome}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              {userActivities.filter(a => a.status === 'aprovado').length} aprovadas • {userActivities.filter(a => a.status === 'recusado').length} recusadas • {userResgates.length} resgates
                            </p>
                          </div>
                        </div>
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-slate-100 dark:border-slate-800"
                          >
                            <div className="p-4 space-y-6">
                              {/* Activities History */}
                              <div>
                                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                  <ListChecks className="w-3 h-3" />
                                  Atividades Processadas
                                </h4>
                                {userActivities.length === 0 ? (
                                  <p className="text-xs text-slate-400 italic">Nenhuma atividade processada.</p>
                                ) : (
                                  <div className="space-y-2">
                                    {userActivities.sort((a, b) => b.data.toMillis() - a.data.toMillis()).map((activity) => (
                                      <div key={activity.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-50 dark:border-slate-800 rounded-xl flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                          <div className={`p-1.5 rounded-lg ${
                                            activity.status === 'aprovado' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'bg-red-50 dark:bg-red-900/20 text-red-600'
                                          }`}>
                                            {activity.status === 'aprovado' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                          </div>
                                          <div>
                                            <p className="text-xs font-bold text-slate-900 dark:text-white">{activity.tipo_atividade}</p>
                                            <p className="text-[10px] text-slate-500">{activity.data.toDate().toLocaleDateString('pt-BR')}</p>
                                            {activity.status === 'recusado' && activity.motivo_recusa && (
                                              <p className="text-[10px] text-red-500 italic mt-0.5">Motivo: {activity.motivo_recusa}</p>
                                            )}
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <p className={`text-xs font-bold ${activity.status === 'aprovado' ? 'text-emerald-600' : 'text-slate-400 line-through'}`}>
                                            {activity.status === 'aprovado' ? `+${formatPoints(activity.creditos)} pts` : `${formatPoints(activity.creditos)} pts`}
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Resgates History */}
                              <div>
                                <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                  <Gift className="w-3 h-3" />
                                  Resgates Realizados
                                </h4>
                                {userResgates.length === 0 ? (
                                  <p className="text-xs text-slate-400 italic">Nenhum resgate realizado.</p>
                                ) : (
                                  <div className="space-y-2">
                                    {userResgates.sort((a, b) => b.data.toMillis() - a.data.toMillis()).map((resgate) => (
                                      <div key={resgate.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-50 dark:border-slate-800 rounded-xl flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                          <div className="p-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-lg">
                                            <Gift className="w-4 h-4" />
                                          </div>
                                          <div>
                                            <p className="text-xs font-bold text-slate-900 dark:text-white">{resgate.premioName}</p>
                                            <p className="text-[10px] text-slate-500">{resgate.data.toDate().toLocaleDateString('pt-BR')}</p>
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
                                            resgate.status === 'entregue' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                                          }`}>
                                            {resgate.status}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {activeTab === 'tipos_atividades' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Gestão de Tipos de Atividades</h3>
              <button
                onClick={() => setShowActivityTypeForm(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none transition-all flex items-center gap-2 text-sm"
              >
                <Plus className="w-4 h-4" />
                Novo Tipo de Atividade
              </button>
            </div>

            {showActivityTypeForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddActivityType}
                className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Nome da Atividade</label>
                  <input
                    type="text"
                    value={newActivityType.label}
                    onChange={(e) => setNewActivityType({ ...newActivityType, label: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    placeholder="Ex: Avaliação Positiva"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Pontuação (Créditos)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newActivityType.credits}
                    onChange={(e) => setNewActivityType({ ...newActivityType, credits: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Setor</label>
                  <select
                    value={newActivityType.setor || (activeSector !== 'Todos' ? activeSector : 'Agendamento')}
                    onChange={(e) => setNewActivityType({ ...newActivityType, setor: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  >
                    {activeSector !== 'Todos' ? (
                      <option value={activeSector}>{activeSector}</option>
                    ) : (
                      SETORES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))
                    )}
                  </select>
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button
                    type="submit"
                    className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 transition-all text-sm"
                  >
                    Salvar Atividade
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowActivityTypeForm(false)}
                    className="px-6 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-300 transition-all text-sm"
                  >
                    Cancelar
                  </button>
                </div>
              </motion.form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activityTypes.map((type) => (
                <div key={type.id} className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
                  {editingActivityType?.id === type.id ? (
                    <form onSubmit={handleUpdateActivityType} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nome</label>
                        <input
                          type="text"
                          value={editingActivityType.label}
                          onChange={(e) => setEditingActivityType({ ...editingActivityType, label: e.target.value })}
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pontos</label>
                        <input
                          type="number"
                          step="0.1"
                          value={editingActivityType.credits}
                          onChange={(e) => setEditingActivityType({ ...editingActivityType, credits: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                          required
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" className="flex-1 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg">Salvar</button>
                        <button type="button" onClick={() => setEditingActivityType(null)} className="flex-1 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg">Sair</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <span className="px-2 py-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-lg uppercase tracking-wider">
                            {formatPoints(type.credits)} Pontos
                          </span>
                          <div className="flex gap-1">
                            <button
                              onClick={() => setEditingActivityType(type)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Editar"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteActivityType(type.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                              title="Excluir"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white">{type.label}</h4>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'resgates' && (
          <div className="divide-y divide-slate-50 dark:divide-slate-800">
            {filteredResgates.length === 0 ? (
              <div className="p-20 text-center text-slate-400 dark:text-slate-500">Nenhum pedido de resgate pendente.</div>
            ) : (
              filteredResgates.map((resgate) => (
                <div key={resgate.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-700 dark:text-indigo-400 font-bold flex-shrink-0">
                      <Gift className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{resgate.userName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Resgate: {resgate.premioName}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mt-1">Status: {resgate.status}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {resgate.status === 'pendente' ? (
                      <button
                        onClick={() => handleApproveResgate(resgate.id)}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none transition-all text-sm"
                      >
                        Aprovar Pedido
                      </button>
                    ) : (
                      <button
                        onClick={() => handleDeliverResgate(resgate.id)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-100 transition-all text-sm"
                      >
                        Marcar como Entregue
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'usuarios' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Gestão de Usuários</h3>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (!confirm("Isso irá recalcular o saldo de TODOS os usuários com base nas atividades aprovadas. Continuar?")) return;
                    setIsResetting(true);
                    try {
                      let count = 0;
                      for (const user of users) {
                        await handleRecalculateUserScore(user.id, true);
                        count++;
                      }
                      alert(`${count} usuários recalculados com sucesso!`);
                    } catch (error: any) {
                      console.error("Erro ao recalcular tudo:", error);
                      alert("Erro ao recalcular tudo: " + error.message);
                    } finally {
                      setIsResetting(false);
                    }
                  }}
                  disabled={isResetting}
                  className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 font-bold rounded-xl border border-emerald-100 dark:border-emerald-800 hover:bg-emerald-100 transition-all flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
                  Recalcular Tudo
                </button>
                <button
                  onClick={() => setShowUserForm(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none transition-all flex items-center gap-2 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Criar Usuário
                </button>
              </div>
            </div>

            {showUserForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddUser}
                className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Nome</label>
                  <input
                    type="text"
                    value={newUser.nome}
                    onChange={(e) => setNewUser({ ...newUser, nome: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Senha Padrão</label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                    minLength={6}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Perfil</label>
                  <select
                    value={newUser.tipo}
                    onChange={(e) => setNewUser({ ...newUser, tipo: e.target.value as UserRole })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  >
                    <option value="colaborador">Colaborador</option>
                    <option value="líder">Líder</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Equipe</label>
                  <input
                    type="text"
                    value={newUser.equipe}
                    onChange={(e) => setNewUser({ ...newUser, equipe: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Setores Selecionados</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {newUserSetores.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">Nenhum setor selecionado (será usado o padrão)</span>
                    ) : (
                      newUserSetores.map(s => (
                        <span key={s} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-lg border border-indigo-100 dark:border-indigo-900">
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {SETORES.map(s => {
                      const isSelected = newUserSetores.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setNewUserSetores(newUserSetores.filter(x => x !== s));
                            } else {
                              setNewUserSetores([...newUserSetores, s]);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                            isSelected 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Link da Foto</label>
                  <input
                    type="url"
                    value={newUser.foto_url}
                    onChange={(e) => setNewUser({ ...newUser, foto_url: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                {newUser.tipo === 'colaborador' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Líder Responsável</label>
                    <select
                      value={newUser.lider_id}
                      onChange={(e) => setNewUser({ ...newUser, lider_id: e.target.value })}
                      className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    >
                      <option value="">Nenhum Líder</option>
                      {users.filter(u => u.tipo === 'líder' || u.tipo === 'admin').map(leader => (
                        <option key={leader.id} value={leader.id}>{leader.nome}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="md:col-span-2 lg:col-span-3 flex gap-2 justify-end">
                  <button type="button" onClick={() => setShowUserForm(false)} className="px-6 py-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-700">Cancelar</button>
                  <button type="submit" className="px-8 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-md">Criar Usuário</button>
                </div>
              </motion.form>
            )}

            {editingUser && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleUpdateUser}
                className="p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-200 dark:border-indigo-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Nome</label>
                  <input
                    type="text"
                    value={editingUser.nome || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, nome: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    value={editingUser.email || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Perfil</label>
                  <select
                    value={editingUser.tipo || 'colaborador'}
                    onChange={(e) => setEditingUser({ ...editingUser, tipo: e.target.value as UserRole })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  >
                    <option value="colaborador">Colaborador</option>
                    <option value="líder">Líder</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Equipe</label>
                  <input
                    type="text"
                    value={editingUser.equipe || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, equipe: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-2">Setores Selecionados</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {editingUserSetores.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">Nenhum setor selecionado (será vazio)</span>
                    ) : (
                      editingUserSetores.map(s => (
                        <span key={s} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-lg border border-indigo-100 dark:border-indigo-900">
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {SETORES.map(s => {
                      const isSelected = editingUserSetores.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setEditingUserSetores(editingUserSetores.filter(x => x !== s));
                            } else {
                              setEditingUserSetores([...editingUserSetores, s]);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                            isSelected 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Link da Foto</label>
                  <input
                    type="url"
                    value={editingUser.foto_url || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, foto_url: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                {editingUser.tipo === 'colaborador' && (
                  <div>
                    <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Líder Responsável</label>
                    <select
                      value={editingUser.lider_id || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, lider_id: e.target.value })}
                      className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    >
                      <option value="">Nenhum Líder</option>
                      {users.filter(u => u.tipo === 'líder' || u.tipo === 'admin').map(leader => (
                        <option key={leader.id} value={leader.id}>{leader.nome}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Saldo de Créditos</label>
                  <input
                    type="number"
                    value={editingUser.saldo_creditos || 0}
                    onChange={(e) => setEditingUser({ ...editingUser, saldo_creditos: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Pontos Totais</label>
                  <input
                    type="number"
                    value={editingUser.pontos_totais || 0}
                    onChange={(e) => setEditingUser({ ...editingUser, pontos_totais: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2 lg:col-span-3 flex gap-2 justify-end">
                  <button type="button" onClick={() => setEditingUser(null)} className="px-6 py-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-700">Cancelar</button>
                  <button type="submit" className="px-8 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-md">Salvar Alterações</button>
                </div>
              </motion.form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Usuário</th>
                    <th className="px-6 py-4">Setor/Equipe</th>
                    <th className="px-6 py-4">Saldo</th>
                    <th className="px-6 py-4">Perfil</th>
                    <th className="px-6 py-4">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {user.foto_url ? (
                            <img src={user.foto_url} alt={user.nome} className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold text-xs">
                              {user.nome.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{user.nome}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                        {user.setor || 'N/A'} / {user.equipe || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-indigo-600 dark:text-indigo-400">{formatPoints(user.saldo_creditos)} pts</td>
                      <td className="px-6 py-4">
                        <select
                          value={user.tipo}
                          onChange={(e) => handleUpdateUserRole(user.id, e.target.value as UserRole)}
                          className="text-xs font-bold bg-slate-100 dark:bg-slate-700 dark:text-white border-none rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-indigo-500"
                          disabled={userData?.tipo !== 'admin'}
                        >
                          <option value="colaborador">Colaborador</option>
                          <option value="líder">Líder</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              setEditingUser(user);
                              const sectors = user.setores && user.setores.length > 0
                                ? user.setores
                                : (user.setor ? user.setor.split(',').map(s => s.trim()).filter(Boolean) : []);
                              setEditingUserSetores(sectors);
                            }}
                            className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                            title="Editar Usuário"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {(userData?.tipo === 'admin' || (userData?.tipo === 'líder' && user.lider_id === userData.id)) && (
                            <button 
                              onClick={() => handleRecalculateUserScore(user.id)}
                              className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                              title="Recalcular Pontuação (Sincronizar com Atividades)"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                          {(userData?.tipo === 'admin' || userData?.tipo === 'líder') && (
                            <button 
                              onClick={() => handleDeleteUser(user.id)}
                              className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                              title="Excluir Usuário"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'premios' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Catálogo de Prêmios</h3>
              <button
                onClick={() => setShowPrizeForm(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none transition-all flex items-center gap-2 text-sm"
              >
                <Plus className="w-4 h-4" />
                Novo Prêmio
              </button>
            </div>

            {showPrizeForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddPrize}
                className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Nome do Prêmio</label>
                  <input
                    type="text"
                    value={newPrize.nome}
                    onChange={(e) => setNewPrize({ ...newPrize, nome: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Créditos Necessários</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPrize.creditos_necessarios}
                    onChange={(e) => setNewPrize({ ...newPrize, creditos_necessarios: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Quantidade em Estoque</label>
                  <input
                    type="number"
                    value={newPrize.quantidade}
                    onChange={(e) => setNewPrize({ ...newPrize, quantidade: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Link da Foto</label>
                  <input
                    type="url"
                    value={newPrize.foto_url}
                    onChange={(e) => setNewPrize({ ...newPrize, foto_url: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    placeholder="https://exemplo.com/imagem.jpg"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Setor</label>
                  <select
                    value={newPrize.setor || (activeSector !== 'Todos' ? activeSector : 'Agendamento')}
                    onChange={(e) => setNewPrize({ ...newPrize, setor: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  >
                    {activeSector !== 'Todos' ? (
                      <option value={activeSector}>{activeSector}</option>
                    ) : (
                      SETORES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))
                    )}
                  </select>
                </div>
                <div className="md:col-span-2 flex gap-2 justify-end">
                  <button type="button" onClick={() => setShowPrizeForm(false)} className="px-6 py-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-700">Cancelar</button>
                  <button type="submit" className="px-8 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-md">Salvar Prêmio</button>
                </div>
              </motion.form>
            )}

            {editingPrize && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleUpdatePrize}
                className="p-6 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-200 dark:border-indigo-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Nome do Prêmio</label>
                  <input
                    type="text"
                    value={editingPrize.nome || ''}
                    onChange={(e) => setEditingPrize({ ...editingPrize, nome: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Créditos Necessários</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editingPrize.creditos_necessarios || 0}
                    onChange={(e) => setEditingPrize({ ...editingPrize, creditos_necessarios: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Quantidade em Estoque</label>
                  <input
                    type="number"
                    value={editingPrize.quantidade || 0}
                    onChange={(e) => setEditingPrize({ ...editingPrize, quantidade: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">Link da Foto</label>
                  <input
                    type="url"
                    value={editingPrize.foto_url || ''}
                    onChange={(e) => setEditingPrize({ ...editingPrize, foto_url: e.target.value })}
                    className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2 flex gap-2 justify-end">
                  <button type="button" onClick={() => setEditingPrize(null)} className="px-6 py-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-bold rounded-xl border border-slate-200 dark:border-slate-700">Cancelar</button>
                  <button type="submit" className="px-8 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-md">Salvar Alterações</button>
                </div>
              </motion.form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {premios.map((premio) => (
                <div key={premio.id} className="p-4 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <div className="flex items-center gap-3">
                    {premio.foto_url ? (
                      <img src={premio.foto_url} alt={premio.nome} className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center">
                        <Gift className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{premio.nome}</p>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-indigo-600 dark:text-indigo-400">{formatPoints(premio.creditos_necessarios)} pts</p>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">•</span>
                        <p className={`text-[10px] font-bold ${premio.quantidade > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {premio.quantidade} em estoque
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingPrize(premio)}
                      className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                      title="Editar Prêmio"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {(userData?.tipo === 'admin' || userData?.tipo === 'líder') && (
                      <button
                        onClick={() => handleDeletePrize(premio.id)}
                        className="p-2 text-slate-300 hover:text-red-600 transition-colors"
                        title="Excluir Prêmio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Rejection Modal */}
        <AnimatePresence>
          {isRejecting && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-slate-900 rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Recusar Atividade</h2>
                  <button onClick={() => setIsRejecting(null)} className="p-2 text-slate-400 hover:text-slate-600">
                    <X />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Motivo da Recusa</label>
                    <textarea
                      required
                      value={motivoRecusa}
                      onChange={(e) => setMotivoRecusa(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none min-h-[120px]"
                      placeholder="Explique por que a atividade foi recusada..."
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsRejecting(null)}
                      className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold rounded-xl hover:bg-slate-200 transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => handleRejectActivity(isRejecting)}
                      className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-100 dark:shadow-none hover:bg-red-700 transition-all"
                    >
                      Confirmar Recusa
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
