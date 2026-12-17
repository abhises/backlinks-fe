'use client';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import { Loader2, User, Edit2, Trash2, Check, X, AlertTriangle, Search, Gift } from 'lucide-react';

type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  language?: string;
  createdAt: string;
  teamMemberships: {
    workspace: {
      domain: string;
      websiteName: string;
    }
  }[];
  rejectedIn?: number;
  rejectedOut?: number;
  subscriptionStatus?: string;
  trialEndsAt?: string | null;
  stripeSubscriptionId?: string | null;
  freeAccess?: boolean;
  freeAccessUntil?: string | null;
  freeAccessNote?: string | null;
};

const isFreeNow = (u: UserData) =>
  !!u.freeAccess && (!u.freeAccessUntil || new Date(u.freeAccessUntil) > new Date());

// What the user has right now, for the Plan column.
const planOf = (u: UserData): 'free' | 'pro' | 'trial' | 'nocard' | 'none' => {
  if (isFreeNow(u)) return 'free';
  if (u.subscriptionStatus === 'ACTIVE') return 'pro';
  if (u.subscriptionStatus === 'TRIALING' && u.trialEndsAt && new Date(u.trialEndsAt) > new Date()) return 'trial';
  if (u.subscriptionStatus === 'TRIALING' && !u.trialEndsAt && !u.stripeSubscriptionId) return 'nocard';
  return 'none';
};

const PLAN_STYLES: Record<string, { bg: string; color: string }> = {
  free: { bg: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' },
  pro: { bg: 'rgba(16, 185, 129, 0.1)', color: 'var(--green)' },
  trial: { bg: 'rgba(59, 130, 246, 0.1)', color: 'var(--blue)' },
  nocard: { bg: 'rgba(245, 158, 11, 0.1)', color: '#d97706' },
  none: { bg: 'var(--bg-hover)', color: 'var(--text-muted)' },
};

export default function AdminUsers() {
  const { t } = useLanguage();
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: '', language: 'en' });
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // Modal and Toast state
  const [deleteModalId, setDeleteModalId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Free Pro access dialog
  const [freeUser, setFreeUser] = useState<UserData | null>(null);
  const [freeForm, setFreeForm] = useState({ enabled: true, hasEnd: false, until: '', note: '', minDate: '' });
  const [savingFree, setSavingFree] = useState(false);

  const openFreeAccess = (u: UserData) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setFreeUser(u);
    setFreeForm({
      enabled: u.freeAccess ?? false,
      hasEnd: !!u.freeAccessUntil,
      until: u.freeAccessUntil ? u.freeAccessUntil.slice(0, 10) : '',
      note: u.freeAccessNote || '',
      // Earliest end date allowed: tomorrow.
      minDate: tomorrow.toISOString().slice(0, 10),
    });
  };

  const saveFreeAccess = async () => {
    if (!freeUser) return;
    setSavingFree(true);
    try {
      const res = await api.put(`/api/admin/users/${freeUser.id}/free-access`, {
        enabled: freeForm.enabled,
        until: freeForm.enabled && freeForm.hasEnd ? freeForm.until : null,
        note: freeForm.note,
      });
      setUsers(prev => prev.map(u => u.id === freeUser.id ? { ...u, ...res.data.user } : u));
      setToastMessage({ type: 'success', text: freeForm.enabled ? t('adminUsers.freeGranted') : t('adminUsers.freeRemoved') });
      setFreeUser(null);
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err?.response?.data?.error || t('adminUsers.failedUpdate') });
    } finally {
      setSavingFree(false);
    }
  };

  const planLabel = (u: UserData) => {
    const p = planOf(u);
    if (p === 'free') {
      return u.freeAccessUntil
        ? t('adminUsers.planFreeUntil').replace('{d}', new Date(u.freeAccessUntil).toLocaleDateString())
        : t('adminUsers.planFree');
    }
    return t(`adminUsers.plan_${p}`);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/api/admin/users');
      setUsers(res.data.users);
    } catch (err: any) {
      setError(err?.response?.data?.error || t('adminUsers.failedLoad'));
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user: UserData) => {
    setEditingId(user.id);
    setEditForm({ name: user.name, email: user.email, role: user.role, language: user.language || 'en' });
  };

  const handleSave = async (id: string) => {
    setSaving(true);
    try {
      const res = await api.put(`/api/admin/users/${id}`, editForm);
      setUsers(users.map(u => u.id === id ? { ...u, ...res.data.user } : u));
      setEditingId(null);
      setToastMessage({ type: 'success', text: t('adminUsers.userUpdated') });
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err?.response?.data?.error || t('adminUsers.failedUpdate') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteModalId) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/users/${deleteModalId}`);
      setUsers(users.filter(u => u.id !== deleteModalId));
      setToastMessage({ type: 'success', text: t('adminUsers.userDeleted') });
      setDeleteModalId(null);
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err?.response?.data?.error || t('adminUsers.failedDelete') });
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = users.filter(u => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.teamMemberships.some(t => t.workspace.domain.toLowerCase().includes(q) || t.workspace.websiteName.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-base)', position: 'relative' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: 80,
          right: 40,
          zIndex: 9999,
          background: toastMessage.type === 'success' ? '#1a1a1a' : 'var(--red)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.875rem',
          fontWeight: 600,
          animation: 'slideIn 0.3s ease-out forwards'
        }}>
          {toastMessage.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
          {toastMessage.text}
        </div>
      )}

      {/* Free Pro access modal */}
      {freeUser && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: 440, maxWidth: 'calc(100vw - 32px)', padding: 28, background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <div style={{ background: 'rgba(168, 85, 247, 0.12)', padding: 10, borderRadius: '50%' }}>
                <Gift color="#a855f7" size={20} />
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{t('adminUsers.freeTitle')}</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 20 }}>
              {freeUser.name} · {freeUser.email}
            </p>

            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 16, cursor: 'pointer' }}>
              <input type="checkbox" checked={freeForm.enabled} onChange={e => setFreeForm({ ...freeForm, enabled: e.target.checked })} style={{ width: 18, height: 18, marginTop: 2, accentColor: '#a855f7' }} />
              <span>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t('adminUsers.freeToggle')}</span>
                <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>{t('adminUsers.freeToggleDesc')}</span>
              </span>
            </label>

            {freeForm.enabled && (
              <>
                <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: '0.875rem' }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="radio" checked={!freeForm.hasEnd} onChange={() => setFreeForm({ ...freeForm, hasEnd: false })} /> {t('adminUsers.freeNoEnd')}
                  </label>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                    <input type="radio" checked={freeForm.hasEnd} onChange={() => setFreeForm({ ...freeForm, hasEnd: true })} /> {t('adminUsers.freeUntil')}
                  </label>
                </div>
                {freeForm.hasEnd && (
                  <input
                    type="date"
                    className="input-field"
                    value={freeForm.until}
                    min={freeForm.minDate}
                    onChange={e => setFreeForm({ ...freeForm, until: e.target.value })}
                    style={{ marginBottom: 12, height: 36 }}
                  />
                )}
                <input
                  className="input-field"
                  placeholder={t('adminUsers.freeNotePlaceholder')}
                  value={freeForm.note}
                  maxLength={255}
                  onChange={e => setFreeForm({ ...freeForm, note: e.target.value })}
                  style={{ marginBottom: 12, height: 36 }}
                />
                {freeUser.subscriptionStatus === 'ACTIVE' && freeUser.stripeSubscriptionId && (
                  <p style={{ fontSize: '0.78rem', color: '#d97706', background: 'rgba(245,158,11,0.08)', borderRadius: 6, padding: '8px 10px', marginBottom: 12 }}>
                    {t('adminUsers.freeStillPaying')}
                  </p>
                )}
              </>
            )}

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-secondary" onClick={() => setFreeUser(null)} disabled={savingFree}>{t('app.cancel')}</button>
              <button
                className="btn btn-primary"
                onClick={saveFreeAccess}
                disabled={savingFree || (freeForm.enabled && freeForm.hasEnd && !freeForm.until)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {savingFree ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {t('app.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalId && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="card" style={{ width: 400, padding: 32, background: 'var(--bg-surface)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: 12, borderRadius: '50%' }}>
                <AlertTriangle color="var(--red)" size={24} />
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{t('adminUsers.confirmDeleteTitle')}</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.5 }}>
              {t('adminUsers.confirmDeleteDesc')}
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setDeleteModalId(null)}
                disabled={deleting}
              >
                {t('app.cancel')}
              </button>
              <button 
                className="btn btn-primary" 
                style={{ background: 'var(--red)', color: 'white', border: 'none' }}
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {deleting ? t('adminUsers.deleting') : t('adminUsers.deleteUser')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: '28px 32px 0 32px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontFamily: '"Lora", "Georgia", serif', fontSize: '2rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>{t('adminUsers.title')}</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '6px 0 0 0' }}>{t('adminUsers.sub')}</p>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder={t('adminUsers.search')}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="input-field"
            style={{ paddingLeft: 40, width: 300, background: 'var(--bg-surface)' }}
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 32px 40px 32px' }}>
        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 8, padding: '12px 16px', marginBottom: 24, fontSize: '0.875rem', color: 'var(--red)' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Loader2 className="animate-spin" size={24} color="var(--text-muted)" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 0', border: 'none', background: 'transparent', flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <div className="empty-state-icon" style={{ background: 'var(--bg-hover)', display: 'inline-flex', padding: 20, borderRadius: '50%', marginBottom: 16 }}><User color="var(--text-muted)" size={48} /></div>
              <h3>{searchQuery ? t('adminUsers.noMatch') : t('adminUsers.noUsers')}</h3>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, overflow: 'auto' }}>
            <table style={{ width: '100%', minWidth: '900px', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[t('adminUsers.hName'), t('adminUsers.hEmail'), t('adminUsers.hRole'), t('adminUsers.hPlan'), t('adminUsers.hLanguage') || 'LANG', t('adminUsers.hWorkspace'), t('adminUsers.hRejected'), t('adminUsers.hJoined'), t('adminUsers.hActions')].map((h, idx) => (
                    <th key={idx} style={{
                      padding: '12px 16px',
                      textAlign: idx === 8 ? 'right' : 'left',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: 'var(--text-muted)',
                      background: 'var(--bg-base)',
                      borderBottom: '1px solid var(--border)',
                      whiteSpace: 'nowrap'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map(u => {
                  const isEditing = editingId === u.id;
                  const isAdmin = u.role === 'ADMIN';

                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '16px', fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {isEditing ? (
                          <input className="input-field" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} style={{ padding: '6px 10px', height: 32 }} />
                        ) : u.name}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        {isEditing ? (
                          <input className="input-field" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} style={{ padding: '6px 10px', height: 32 }} />
                        ) : u.email}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem' }}>
                        {isEditing ? (
                          <select className="input-field" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})} style={{ padding: '6px 10px', height: 32 }}>
                            <option value="CLIENT">{t('adminUsers.clientRole')}</option>
                            <option value="ADMIN">{t('adminUsers.adminRole')}</option>
                          </select>
                        ) : (
                          <span style={{ 
                            padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600,
                            background: isAdmin ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                            color: isAdmin ? 'var(--red)' : 'var(--blue)'
                          }}>
                            {u.role === 'ADMIN' ? t('adminUsers.adminRole') : t('adminUsers.clientRole')}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem' }}>
                        {isAdmin ? (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        ) : (
                          <span
                            title={u.freeAccessNote || undefined}
                            style={{ padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', background: PLAN_STYLES[planOf(u)].bg, color: PLAN_STYLES[planOf(u)].color }}
                          >
                            {planLabel(u)}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem' }}>
                        {isEditing ? (
                          <select className="input-field" value={editForm.language} onChange={e => setEditForm({...editForm, language: e.target.value})} style={{ padding: '6px 10px', height: 32 }}>
                            <option value="en">EN</option>
                            <option value="nl">NL</option>
                            <option value="fi">FI</option>
                          </select>
                        ) : (
                          <span style={{ 
                            padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase',
                            background: 'rgba(16, 185, 129, 0.1)', color: 'var(--green)'
                          }}>
                            {u.language || 'en'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        {u.teamMemberships.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{u.teamMemberships[0].workspace.domain}</span>
                            <span style={{ fontSize: '0.75rem' }}>{u.teamMemberships[0].workspace.websiteName}</span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>{t('adminUsers.noWorkspace')}</span>
                        )}
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span style={{ color: 'var(--red)', fontWeight: 600, fontSize: '0.8rem' }} title="Rejected Incoming Requests">↓ {u.rejectedIn || 0}</span>
                          <span style={{ color: 'var(--text-muted)' }}>/</span>
                          <span style={{ color: 'var(--red)', fontWeight: 600, fontSize: '0.8rem' }} title="Rejected Outgoing Requests">↑ {u.rejectedOut || 0}</span>
                        </div>
                      </td>
                      <td style={{ padding: '16px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          {isEditing ? (
                            <>
                              <button onClick={() => handleSave(u.id)} disabled={saving} style={{ width: 32, height: 32, padding: 0, background: '#1a1a1a', color: 'white', border: 'none', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} title={t('app.save')}>
                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                              </button>
                              <button onClick={() => setEditingId(null)} className="btn btn-secondary btn-icon" style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={t('app.cancel')}>
                                <X size={14} />
                              </button>
                            </>
                          ) : (
                            <>
                              {!isAdmin && (
                                <button
                                  onClick={() => openFreeAccess(u)}
                                  className="btn btn-secondary btn-icon"
                                  style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: isFreeNow(u) ? '#a855f7' : undefined }}
                                  title={t('adminUsers.freeTitle')}
                                >
                                  <Gift size={14} />
                                </button>
                              )}
                              <button 
                                onClick={() => handleEditClick(u)} 
                                className="btn btn-secondary btn-icon" 
                                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} 
                                title={t('app.edit')}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => !isAdmin && setDeleteModalId(u.id)}
                                className="btn btn-ghost btn-icon"
                                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--red)', opacity: isAdmin ? 0.3 : 1, cursor: isAdmin ? 'not-allowed' : 'pointer' }}
                                disabled={isAdmin}
                                title={isAdmin ? t('adminUsers.cannotDeleteAdmin') : t('app.delete')}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && filteredUsers.length > 0 && (
          <div style={{ padding: '24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              {t('inbox.showing')} {(currentPage - 1) * rowsPerPage + 1} - {Math.min(currentPage * rowsPerPage, filteredUsers.length)} / {filteredUsers.length}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary btn-sm"
              >
                {t('app.previous')}
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="btn btn-secondary btn-sm"
              >
                {t('app.next')}
              </button>
            </div>
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}} />
    </div>
  );
}
