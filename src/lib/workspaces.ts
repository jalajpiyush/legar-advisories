/**
 * Workspace Management Utility
 * Allows multi-workspace management for law firms, in-house legal teams, and advocates.
 */

export interface Workspace {
  id: string;
  name: string;
  practiceArea: string;
  jurisdiction: string;
  color: string;
  initials: string;
  createdAt: number;
  description?: string;
}

const STORAGE_KEY = 'legal_advisories_workspaces';
const ACTIVE_WORKSPACE_KEY = 'legal_advisories_active_workspace_id';

export const PRACTICE_AREAS = [
  'General Corporate & Commercial',
  'Criminal Law & BNS 2023 Concordance',
  'Cheque Dishonour & Recovery (Sec 138 NI Act)',
  'Dispute Resolution & Arbitration',
  'Civil Litigation & Property Disputes',
  'Constitutional & Appellate Practice',
  'Banking, IBC & Insolvency Law',
  'IP, Media & Technology Law',
  'In-House Compliance & Governance'
];

export const JURISDICTIONS = [
  'Supreme Court of India',
  'High Court of Delhi',
  'High Court of Bombay',
  'High Court of Allahabad',
  'High Court of Karnataka',
  'High Court of Madras',
  'High Court of Calcutta',
  'NCLT / NCLAT (National Company Law)',
  'Pan-India General Legal Jurisdiction'
];

export const WORKSPACE_COLORS = [
  { name: 'Classic Slate', bg: 'bg-[#1C2333]', text: 'text-white', hex: '#1C2333' },
  { name: 'Royal Blue', bg: 'bg-blue-600', text: 'text-white', hex: '#2563EB' },
  { name: 'Deep Emerald', bg: 'bg-emerald-700', text: 'text-white', hex: '#047857' },
  { name: 'Imperial Amber', bg: 'bg-amber-600', text: 'text-white', hex: '#D97706' },
  { name: 'Judicial Purple', bg: 'bg-purple-700', text: 'text-white', hex: '#7E22CE' },
  { name: 'Crimson Burgundy', bg: 'bg-rose-800', text: 'text-white', hex: '#9F1239' },
];

export function getInitials(name: string): string {
  if (!name) return 'L';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getDefaultWorkspace(userDisplayName?: string | null): Workspace {
  const name = userDisplayName ? `${userDisplayName}'s Workspace` : 'Primary Legal Workspace';
  return {
    id: 'default-workspace',
    name: name,
    practiceArea: 'General Corporate & Commercial',
    jurisdiction: 'Supreme Court of India',
    color: '#1C2333',
    initials: getInitials(name),
    createdAt: Date.now(),
    description: 'Default primary advisory and research workspace'
  };
}

export function getWorkspaces(userDisplayName?: string | null): Workspace[] {
  if (typeof window === 'undefined') return [getDefaultWorkspace(userDisplayName)];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const defaultWs = getDefaultWorkspace(userDisplayName);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([defaultWs]));
      return [defaultWs];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (e) {
    console.error('Error reading workspaces from localStorage:', e);
    return [];
  }
}

export function getAccountWorkspace(userDisplayName?: string | null, email?: string | null): Workspace {
  const name = userDisplayName || (email ? email.split('@')[0] : 'Personal Account');
  const initials = email 
    ? email.substring(0, 2).toUpperCase() 
    : (userDisplayName ? getInitials(userDisplayName) : 'JA');
  return {
    id: 'account',
    name: name,
    practiceArea: 'Personal Account',
    jurisdiction: 'Supreme Court of India',
    color: '#000000',
    initials: initials,
    createdAt: 0,
    description: 'Primary Personal Account Workspace'
  };
}

export function getActiveWorkspace(userDisplayName?: string | null, email?: string | null): Workspace {
  const workspaces = getWorkspaces(userDisplayName);
  try {
    const activeId = typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_WORKSPACE_KEY) : null;
    if (activeId === 'account' || activeId === 'default') {
      return getAccountWorkspace(userDisplayName, email);
    }
    if (activeId) {
      const found = workspaces.find(w => w.id === activeId);
      if (found) return found;
    }
  } catch (e) {
    console.error('Error reading active workspace ID:', e);
  }

  // If no specific active workspace is set, prefer custom workspace if any exists, otherwise Account
  if (workspaces.length > 0) {
    return workspaces[0];
  }
  return getAccountWorkspace(userDisplayName, email);
}

export function setActiveWorkspace(workspaceId: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
  window.dispatchEvent(new CustomEvent('workspace-changed', { detail: { workspaceId } }));
}

export function createWorkspace(data: {
  name: string;
  practiceArea?: string;
  jurisdiction?: string;
  color?: string;
  description?: string;
}, userDisplayName?: string | null): Workspace {
  const workspaces = getWorkspaces(userDisplayName);
  const newWorkspace: Workspace = {
    id: `ws-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: data.name.trim() || 'My Legal Workspace',
    practiceArea: data.practiceArea || 'General Corporate & Commercial',
    jurisdiction: data.jurisdiction || 'Supreme Court of India',
    color: data.color || '#1C2333',
    initials: getInitials(data.name || 'LW'),
    createdAt: Date.now(),
    description: data.description || ''
  };

  const updated = [...workspaces, newWorkspace];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  void import('./cloudStore').then(m => m.pushWorkspacesToCloud()).catch(() => {});
  setActiveWorkspace(newWorkspace.id);
  return newWorkspace;
}

export function deleteWorkspace(workspaceId: string, userDisplayName?: string | null, email?: string | null): void {
  const workspaces = getWorkspaces(userDisplayName);
  const updated = workspaces.filter(w => w.id !== workspaceId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  void import('./cloudStore').then(m => m.pushWorkspacesToCloud()).catch(() => {});
  
  const currentActive = typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_WORKSPACE_KEY) : null;
  if (currentActive === workspaceId) {
    if (updated.length > 0) {
      setActiveWorkspace(updated[0].id);
    } else {
      setActiveWorkspace('account');
    }
  } else {
    window.dispatchEvent(new CustomEvent('workspace-changed', { detail: { workspaceId: currentActive } }));
  }
}
