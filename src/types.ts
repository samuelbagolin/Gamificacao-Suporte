import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'líder' | 'colaborador';

export interface User {
  id: string;
  nome: string;
  email: string;
  tipo: UserRole;
  equipe?: string;
  setor?: string;
  saldo_creditos: number;
  pontos_totais: number;
  foto_url?: string;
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
  userName?: string;
  userPhoto?: string;
}

export interface Premio {
  id: string;
  nome: string;
  creditos_necessarios: number;
  ativo: boolean;
  foto_url?: string;
  quantidade: number;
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
}

export const ACTIVITY_TYPES = [
  { label: 'Avaliação Positiva', value: 'Avaliação Positiva', credits: 1 },
  { label: 'Pré-Retenção', value: 'Pré-Retenção', credits: 3 },
  { label: 'Recebimento Inadimplência', value: 'Recebimento Inadimplência', credits: 4 },
];
