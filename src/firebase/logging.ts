
'use client';

import { doc, setDoc, Firestore } from 'firebase/firestore';

export interface AuditLog {
  id: string;
  usuario: string;
  acao: string;
  detalhes: string;
  data: string;
}

/**
 * Grava um log de auditoria no Firestore de forma não bloqueante.
 */
export function logAction(db: Firestore, usuario: string, acao: string, detalhes: string) {
  const id = `LOG_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const logRef = doc(db, 'logs', id);
  
  const logData: AuditLog = {
    id,
    usuario,
    acao,
    detalhes,
    data: new Date().toISOString(),
  };

  setDoc(logRef, logData).catch(err => {
    console.warn("Falha ao gravar log de auditoria", err);
  });
}
