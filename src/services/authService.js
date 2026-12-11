// Application-level role permissions (demonstration only - NOT a security boundary).
import { dataService } from './dataService';
import { storageService } from './storageService';
export const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
export const GROUPS = [
  ['overview', 'Overview'], ['master', 'Master Management'], ['procurement', 'Procurement'], ['inventory', 'Inventory'], ['mother', 'Mother Plant Management'], ['lab', 'Tissue Culture Laboratory'],
  ['hardening', 'Greenhouse & Hardening'], ['qc', 'Quality Control'], ['batch', 'Batch Management'], ['sales', 'Sales & Orders'], ['dispatch', 'Packaging & Dispatch'], ['crm', 'Farmer Support / CRM'],
  ['hr', 'HR & Payroll'], ['finance', 'Accounts & Finance'], ['compliance', 'Compliance & Documentation'], ['reports', 'Reports & Analytics'], ['settings', 'User Management & Settings'],
];
export const authService = {
  currentUser() { const id = storageService.get('currentUserId'); const users = dataService.list('users'); return users.find((u) => u.id === id) || users[0] || { id: 'x', name: 'Guest', roleId: '' }; },
  setCurrentUser(id) { storageService.set('currentUserId', id); dataService.audit('Switched role', 'users', id, 'Switched demo user'); dataService.setObj('settings', { ...dataService.getObj('settings') }); },
  role() { return dataService.get('roles', this.currentUser().roleId); },
  can(group, action = 'view') { const r = this.role(); if (!r) return true; if (r.name === 'Super Admin') return true; const p = (r.permissions || {})[group] || []; return p.includes(action); },
};
