import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'líder' | 'colaborador';

export interface User {
  id: string;
  nome: string;
  email: string;
  tipo: UserRole;
  equipe?: string;
  setor?: string;
  setores?: string[];
  saldo_creditos: number;
  pontos_totais: number;
  foto_url?: string;
  lider_id?: string;
}

export type AtividadeStatus = 'pendente' | 'aprovado' | 'recusado';

export interface Atividade {
  id: string;
  user_id: string;
  tipo_atividade: string;
  anexo_url?: string;
  status: AtividadeStatus;
  creditos: number;
  data: Timestamp;
  observacao?: string;
  motivo_recusa?: string;
  userName?: string;
  userPhoto?: string;
  setor?: string;
}

export interface Premio {
  id: string;
  nome: string;
  creditos_necessarios: number;
  ativo: boolean;
  foto_url?: string;
  quantidade: number;
  setor?: string;
}

export type ResgateStatus = 'pendente' | 'aprovado' | 'entregue';

export interface Resgate {
  id: string;
  user_id: string;
  premio_id: string;
  status: ResgateStatus;
  data: Timestamp;
  userName?: string; // Denormalized for display
  premioName?: string; // Denormalized for display
  setor?: string;
}

export interface TipoAtividade {
  id: string;
  label: string;
  value: string;
  credits: number;
  setor?: string;
}
