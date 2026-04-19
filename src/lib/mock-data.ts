export type ShiftType = 'ORDIN' | 'EXTRA' | 'FOLGA';

export interface Employee {
  id: string;
  name: string;
  role: string;
  roles?: string[];
}

export interface Post {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  requiredRoles?: string[];
}

export interface Shift {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  type: ShiftType;
  postId?: string;
}

export const INITIAL_EMPLOYEES: Employee[] = [
  { id: '1', name: 'João Silva', role: 'Supervisor', roles: ['Supervisor', 'Operacional'] },
  { id: '2', name: 'Maria Santos', role: 'Agente', roles: ['Operacional'] },
  { id: '3', name: 'Pedro Costa', role: 'Agente', roles: ['Operacional', 'Motorista'] },
  { id: '4', name: 'Ana Oliveira', role: 'Agente', roles: ['Operacional'] },
  { id: '5', name: 'Carlos Pereira', role: 'Agente', roles: ['Motorista'] },
  { id: '6', name: 'Lucia Ramos', role: 'Supervisor', roles: ['Supervisor'] },
  { id: '7', name: 'Ricardo Dias', role: 'Agente', roles: ['Operacional'] },
];

export const FIXED_POSTS: Post[] = [
  { id: 'p1', name: 'Portaria Principal', startTime: '06:00', endTime: '18:00', requiredRoles: ['Operacional'] },
  { id: 'p2', name: 'Ronda Motorizada', startTime: '18:00', endTime: '06:00', requiredRoles: ['Motorista'] },
  { id: 'p3', name: 'Central de Monitoramento', startTime: '08:00', endTime: '20:00', requiredRoles: ['Operacional'] },
  { id: 'p4', name: 'Recepção VIP', startTime: '09:00', endTime: '18:00', requiredRoles: ['Operacional'] },
];

export const MOCK_SHIFTS: Shift[] = [];
// Generate some random initial shifts for February 2024
const daysInMonth = 29;
INITIAL_EMPLOYEES.forEach((emp) => {
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `2024-02-${day.toString().padStart(2, '0')}`;
    const rand = Math.random();
    let type: ShiftType = 'ORDIN';
    if (rand < 0.2) type = 'FOLGA';
    else if (rand > 0.9) type = 'EXTRA';
    
    MOCK_SHIFTS.push({
      id: `${emp.id}-${dateStr}`,
      employeeId: emp.id,
      date: dateStr,
      type
    });
  }
});