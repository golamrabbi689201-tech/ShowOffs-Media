/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User 
} from 'firebase/auth';
import { 
  getFirestore, doc, getDoc, setDoc, onSnapshot, collection, query, orderBy, 
  addDoc, updateDoc, deleteDoc, getDocFromServer 
} from 'firebase/firestore';
import { 
  LayoutDashboard, Users, CheckSquare, Calendar, Shield, LogOut, Menu, X, 
  Plus, Search, Filter, MoreVertical, MessageSquare, Clock, AlertCircle,
  Trash2, Edit2, ExternalLink, Phone, Instagram, Facebook, Linkedin,
  CheckCircle2, Circle, PlayCircle, Send, TrendingUp, Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';

// --- CONFIG ---
import firebaseConfig from '../firebase-applet-config.json';

// --- FIREBASE INITIALIZATION ---
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();

export const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);

// --- TYPES ---
export type UserRole = 'admin' | 'member';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  createdAt: string;
}

export type LeadSource = 'LinkedIn' | 'Instagram' | 'Facebook' | 'WhatsApp';
export type LeadStatus = 'warm' | 'hot' | 'interested' | 'convert';

export interface Lead {
  id: string;
  name: string;
  source: LeadSource;
  status: LeadStatus;
  assignedTo: string;
  notes: string;
  contactInfo: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Standup {
  id: string;
  userId: string;
  userName: string;
  date: string;
  yesterday: string;
  today: string;
  blockers: string;
  createdAt: string;
}

// --- UTILS ---
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- COMPONENTS ---

// 1. Dashboard
function Dashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [standups, setStandups] = useState<Standup[]>([]);

  useEffect(() => {
    const unsubLeads = onSnapshot(collection(db, 'leads'), (snap) => {
      setLeads(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead)));
    });
    const unsubTasks = onSnapshot(collection(db, 'tasks'), (snap) => {
      setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    });
    const unsubStandups = onSnapshot(collection(db, 'standups'), (snap) => {
      setStandups(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Standup)));
    });
    return () => { unsubLeads(); unsubTasks(); unsubStandups(); };
  }, []);

  const stats = [
    { label: 'Total Leads', value: leads.length, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Active Tasks', value: tasks.filter(t => t.status !== 'done').length, icon: CheckSquare, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Conversions', value: leads.filter(l => l.status === 'convert').length, icon: TrendingUp, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Standups Today', value: standups.filter(s => s.date === new Date().toISOString().split('T')[0]).length, icon: Clock, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ];

  const sourceData = [
    { name: 'LinkedIn', value: leads.filter(l => l.source === 'LinkedIn').length },
    { name: 'Instagram', value: leads.filter(l => l.source === 'Instagram').length },
    { name: 'Facebook', value: leads.filter(l => l.source === 'Facebook').length },
    { name: 'WhatsApp', value: leads.filter(l => l.source === 'WhatsApp').length },
  ].filter(d => d.value > 0);

  const statusData = [
    { name: 'Warm', value: leads.filter(l => l.status === 'warm').length },
    { name: 'Hot', value: leads.filter(l => l.status === 'hot').length },
    { name: 'Interested', value: leads.filter(l => l.status === 'interested').length },
    { name: 'Convert', value: leads.filter(l => l.status === 'convert').length },
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Executive Dashboard</h1>
        <p className="text-slate-400 mt-1">Real-time overview of your agency performance.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-2xl ${stat.bg}`}><stat.icon className={`w-6 h-6 ${stat.color}`} /></div>
            </div>
            <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
            <h3 className="text-3xl font-bold text-white mt-1">{stat.value}</h3>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><Target className="w-5 h-5 text-blue-500" />Lead Sources</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }} itemStyle={{ color: '#fff' }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-3xl">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-500" />Status Distribution</h3>
          <div className="h-80 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {statusData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }} itemStyle={{ color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. Leads
function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<LeadStatus | 'all'>('all');
  const { isAdmin } = useAuth();
  const [formData, setFormData] = useState({ name: '', source: 'LinkedIn' as LeadSource, status: 'warm' as LeadStatus, contactInfo: '', notes: '', assignedTo: '' });

  useEffect(() => {
    const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setLeads(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead))));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'leads'), { ...formData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setIsModalOpen(false);
    setFormData({ name: '', source: 'LinkedIn', status: 'warm', contactInfo: '', notes: '', assignedTo: '' });
  };

  const updateStatus = async (id: string, status: LeadStatus) => {
    await updateDoc(doc(db, 'leads', id), { status, updatedAt: new Date().toISOString() });
  };

  const deleteLead = async (id: string) => {
    if (window.confirm('Delete this lead?')) await deleteDoc(doc(db, 'leads', id));
  };

  const filteredLeads = leads.filter(l => (l.name.toLowerCase().includes(search.toLowerCase())) && (filter === 'all' || l.status === filter));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Lead Management</h1>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20 flex items-center gap-2"><Plus className="w-5 h-5" />Add Lead</button>
      </div>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input type="text" placeholder="Search leads..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl pl-12 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredLeads.map((lead) => (
            <motion.div key={lead.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl group hover:border-slate-700 transition-all">
              <div className="flex items-start justify-between mb-4">
                <h3 className="font-bold text-white">{lead.name}</h3>
                {isAdmin && <button onClick={() => deleteLead(lead.id)} className="p-2 text-slate-500 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>}
              </div>
              <div className="space-y-4">
                <span className={cn("px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", lead.status === 'convert' ? "bg-emerald-500/10 text-emerald-500" : "bg-blue-500/10 text-blue-500")}>{lead.status}</span>
                <p className="text-sm text-slate-400 line-clamp-2">{lead.notes || 'No notes.'}</p>
                <select value={lead.status} onChange={(e) => updateStatus(lead.id, e.target.value as LeadStatus)} className="bg-slate-800 border-none text-xs text-white rounded-lg px-2 py-1 focus:ring-0">
                  <option value="warm">Warm</option><option value="hot">Hot</option><option value="interested">Interested</option><option value="convert">Convert</option>
                </select>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-8">Add New Lead</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <input required type="text" placeholder="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white" />
              <select value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value as LeadSource })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white">
                <option value="LinkedIn">LinkedIn</option><option value="Instagram">Instagram</option><option value="Facebook">Facebook</option><option value="WhatsApp">WhatsApp</option>
              </select>
              <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold">Create Lead</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className="w-full text-slate-400">Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// 3. Tasks
function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const { profile, isAdmin } = useAuth();
  const [formData, setFormData] = useState({ title: '', description: '', status: 'todo' as TaskStatus, priority: 'medium' as TaskPriority, assignedTo: '', dueDate: '' });

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task))));
  }, []);

  useEffect(() => {
    if (selectedTask) {
      const q = query(collection(db, `tasks/${selectedTask.id}/comments`), orderBy('createdAt', 'asc'));
      return onSnapshot(q, (snap) => setComments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment))));
    }
  }, [selectedTask]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'tasks'), { ...formData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setIsModalOpen(false);
    setFormData({ title: '', description: '', status: 'todo', priority: 'medium', assignedTo: '', dueDate: '' });
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !newComment.trim() || !profile) return;
    await addDoc(collection(db, `tasks/${selectedTask.id}/comments`), { taskId: selectedTask.id, authorId: profile.uid, authorName: profile.displayName, content: newComment, createdAt: new Date().toISOString() });
    setNewComment('');
  };

  return (
    <div className="flex gap-8 h-[calc(100vh-8rem)]">
      <div className="flex-1 space-y-6 overflow-y-auto pr-4 custom-scrollbar">
        <div className="flex items-center justify-between sticky top-0 bg-slate-950 py-2 z-10">
          <h1 className="text-3xl font-bold text-white tracking-tight">Tasks</h1>
          <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2"><Plus className="w-5 h-5" />New Task</button>
        </div>
        <div className="space-y-4">
          {tasks.map((task) => (
            <div key={task.id} onClick={() => setSelectedTask(task)} className={cn("bg-slate-900/50 border p-5 rounded-3xl cursor-pointer transition-all", selectedTask?.id === task.id ? "border-blue-500 ring-1 ring-blue-500/50" : "border-slate-800 hover:border-slate-700")}>
              <h3 className="font-bold text-lg text-white">{task.title}</h3>
              <p className="text-xs text-slate-500 mt-1">Assigned to {task.assignedTo || 'Unassigned'}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="w-[450px] bg-slate-900/50 border border-slate-800 rounded-3xl flex flex-col overflow-hidden">
        {selectedTask ? (
          <>
            <div className="p-8 border-b border-slate-800">
              <h2 className="text-2xl font-bold text-white mb-4">{selectedTask.title}</h2>
              <p className="text-slate-400 text-sm">{selectedTask.description || 'No description.'}</p>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-4">
                  <div className="w-8 h-8 bg-slate-800 rounded-full flex items-center justify-center text-xs font-bold text-slate-400 shrink-0">{c.authorName[0]}</div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">{c.authorName}</p>
                    <p className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-2xl mt-1">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={addComment} className="p-6 border-t border-slate-800 flex gap-2">
              <input type="text" placeholder="Comment..." value={newComment} onChange={(e) => setNewComment(e.target.value)} className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white" />
              <button type="submit" className="text-blue-500"><Send className="w-5 h-5" /></button>
            </form>
          </>
        ) : <div className="flex-1 flex items-center justify-center text-slate-500">Select a task</div>}
      </div>
    </div>
  );
}

// 4. Standups
function Standups() {
  const [standups, setStandups] = useState<Standup[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { profile } = useAuth();
  const todayDate = new Date().toISOString().split('T')[0];
  const [formData, setFormData] = useState({ yesterday: '', today: '', blockers: '' });

  useEffect(() => {
    const q = query(collection(db, 'standups'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setStandups(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Standup))));
  }, []);

  const hasSubmittedToday = standups.some(s => s.userId === profile?.uid && s.date === todayDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await addDoc(collection(db, 'standups'), { userId: profile.uid, userName: profile.displayName, date: todayDate, ...formData, createdAt: new Date().toISOString() });
    setIsModalOpen(false);
    setFormData({ yesterday: '', today: '', blockers: '' });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Standups</h1>
        {!hasSubmittedToday && <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2"><Plus className="w-5 h-5" />Submit Standup</button>}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          {standups.map((s) => (
            <div key={s.id} className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl">
              <h4 className="font-bold text-white">{s.userName}</h4>
              <p className="text-xs text-slate-500 mb-4">{format(new Date(s.createdAt), 'MMM d, yyyy')}</p>
              <div className="space-y-2 text-sm text-slate-300">
                <p><span className="text-slate-500 font-bold">Yesterday:</span> {s.yesterday}</p>
                <p><span className="text-slate-500 font-bold">Today:</span> {s.today}</p>
                {s.blockers && <p className="text-red-400"><span className="text-red-500 font-bold">Blockers:</span> {s.blockers}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-8">Daily Standup</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <textarea required placeholder="Yesterday" value={formData.yesterday} onChange={(e) => setFormData({ ...formData, yesterday: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white h-24" />
              <textarea required placeholder="Today" value={formData.today} onChange={(e) => setFormData({ ...formData, today: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white h-24" />
              <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold">Submit Update</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className="w-full text-slate-400">Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// 5. Admin Panel
function AdminPanel() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setUsers(snap.docs.map(doc => ({ ...doc.data() } as UserProfile))));
  }, []);

  const updateUserRole = async (uid: string, role: UserRole) => {
    await updateDoc(doc(db, 'users', uid), { role });
  };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-white tracking-tight">Admin</h1>
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-950/50 border-b border-slate-800">
            <tr><th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">User</th><th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Role</th><th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {users.map((u) => (
              <tr key={u.uid} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-6 py-4"><div className="flex items-center gap-3"><img src={u.photoURL} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" /><div><p className="text-sm font-bold text-white">{u.displayName}</p><p className="text-xs text-slate-500">{u.email}</p></div></div></td>
                <td className="px-6 py-4"><span className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-500">{u.role}</span></td>
                <td className="px-6 py-4 text-right"><button onClick={() => updateUserRole(u.uid, u.role === 'admin' ? 'member' : 'admin')} className="text-slate-500 hover:text-blue-500 transition-colors">{u.role === 'admin' ? 'Demote' : 'Promote'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- MAIN APP ---

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, isAdmin: false });
export const useAuth = () => useContext(AuthContext);

function AuthGuard({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <div className="flex items-center justify-center min-h-screen bg-slate-950"><div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Sidebar() {
  const { profile, isAdmin } = useAuth();
  const location = useLocation();
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Users, label: 'Leads', path: '/leads' },
    { icon: CheckSquare, label: 'Tasks', path: '/tasks' },
    { icon: Calendar, label: 'Standups', path: '/standups' },
    ...(isAdmin ? [{ icon: Shield, label: 'Admin', path: '/admin' }] : []),
  ];

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-slate-950 border-r border-slate-800 flex flex-col z-50">
      <div className="p-6"><h1 className="text-2xl font-bold text-white flex items-center gap-2"><div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center"><span className="text-white font-black">E</span></div>Elite Portal</h1></div>
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => (
          <Link key={item.path} to={item.path} className={cn("flex items-center gap-3 px-4 py-3 rounded-xl transition-all", location.pathname === item.path ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20" : "text-slate-400 hover:bg-slate-900 hover:text-white")}>
            <item.icon className="w-5 h-5" /><span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-4 py-3 mb-4">
          <img src={profile?.photoURL || `https://ui-avatars.com/api/?name=${profile?.displayName}`} className="w-10 h-10 rounded-full border-2 border-slate-800" referrerPolicy="no-referrer" />
          <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-white truncate">{profile?.displayName}</p><p className="text-xs text-slate-500 truncate capitalize">{profile?.role}</p></div>
        </div>
        <button onClick={() => logout()} className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:bg-red-950/30 hover:text-red-400 rounded-xl transition-all"><LogOut className="w-5 h-5" /><span className="font-medium">Logout</span></button>
      </div>
    </div>
  );
}

function LoginPage() {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-blue-900/40"><span className="text-white text-4xl font-black">E</span></div>
        <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Elite Portal</h1>
        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl mt-12">
          <button onClick={() => loginWithGoogle()} className="w-full flex items-center justify-center gap-3 bg-white text-slate-950 py-4 rounded-2xl font-bold hover:bg-slate-100 transition-all">
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        } else {
          const newProfile: UserProfile = { uid: firebaseUser.uid, email: firebaseUser.email || '', displayName: firebaseUser.displayName || 'User', photoURL: firebaseUser.photoURL || '', role: firebaseUser.email === 'golamrabbi689201@gmail.com' ? 'admin' : 'member', createdAt: new Date().toISOString() };
          await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
          setProfile(newProfile);
        }
      } else setProfile(null);
      setLoading(false);
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin: profile?.role === 'admin' }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<AuthGuard><div className="min-h-screen bg-slate-950 text-slate-200"><Sidebar /><main className="pl-64 min-h-screen"><div className="p-8 max-w-7xl mx-auto"><Routes><Route path="/" element={<Dashboard />} /><Route path="/leads" element={<Leads />} /><Route path="/tasks" element={<Tasks />} /><Route path="/standups" element={<Standups />} /><Route path="/admin" element={<AuthGuard adminOnly><AdminPanel /></AuthGuard>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></div></main></div></AuthGuard>} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
