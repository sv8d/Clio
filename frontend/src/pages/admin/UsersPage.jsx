import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  GraduationCap,
  Info,
  LockKeyhole,
  Pencil,
  Plus,
  SearchX,
  Settings2,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Definition,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  SkeletonRows,
  Table,
  TableEmpty,
  TableShell,
  Td,
  Th,
  Tr,
} from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const ALL_PERMISSIONS = [
  { key: 'users', label: 'User Management' },
  { key: 'courses', label: 'Courses' },
  { key: 'schedules', label: 'Schedules' },
  { key: 'lab-schedules', label: 'Lab Schedules' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'announcements', label: 'Announcements' },
];

const YEAR_LABELS = { 1: '1st Year', 2: '2nd Year', 3: '3rd Year', 4: '4th Year' };

const emptyForm = {
  firstName: '', lastName: '', email: '', password: '',
  role: 'student', department: '', yearLevel: '', phone: '',
  isActive: true, permissions: [],
};

function roleBadge(user) {
  if (user.isSuperAdmin) return <Badge tone="bronze" icon={ShieldCheck}>Super Admin</Badge>;
  if (user.role === 'admin') return <Badge tone="mist" icon={Shield}>Sub-Admin</Badge>;
  if (user.role === 'faculty') return <Badge tone="sage">Faculty</Badge>;
  return <Badge tone="neutral" icon={GraduationCap}>Student</Badge>;
}

export default function UsersPage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isSuperAdmin = Boolean(currentUser?.isSuperAdmin);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailUser, setDetailUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [prefix, setPrefix] = useState('UC');

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    api.get('/settings')
      .then(({ data }) => setPrefix(data.studentIdPrefix))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    let result = users;
    if (search) {
      result = result.filter((u) =>
        `${u.firstName} ${u.lastName} ${u.email} ${u.studentId || ''}`.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (roleFilter === 'subadmin') result = result.filter((u) => u.role === 'admin' && !u.isSuperAdmin);
    else if (roleFilter === 'superadmin') result = result.filter((u) => u.isSuperAdmin);
    else if (roleFilter) result = result.filter((u) => u.role === roleFilter);
    return result;
  }, [search, roleFilter, users]);

  const counts = useMemo(() => ({
    all: users.length,
    student: users.filter((u) => u.role === 'student').length,
    faculty: users.filter((u) => u.role === 'faculty').length,
    subadmin: users.filter((u) => u.role === 'admin' && !u.isSuperAdmin).length,
    superadmin: users.filter((u) => u.isSuperAdmin).length,
  }), [users]);

  const tabs = [
    { key: '', label: 'All', count: counts.all },
    { key: 'student', label: 'Students', count: counts.student },
    { key: 'faculty', label: 'Faculty', count: counts.faculty },
    { key: 'subadmin', label: 'Sub-Admin', count: counts.subadmin },
    ...(isSuperAdmin ? [{ key: 'superadmin', label: 'Super Admin', count: counts.superadmin }] : []),
  ];

  const canEdit = (u) => !u.isSuperAdmin || isSuperAdmin;
  const canDelete = (u) => !u.isSuperAdmin && (isSuperAdmin || u.role !== 'admin');

  const openCreate = () => { setEditUser(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (u) => {
    setEditUser(u);
    setForm({ ...u, password: '', yearLevel: u.yearLevel ?? '', phone: u.phone ?? '', permissions: u.permissions || [] });
    setDetailUser(null);
    setModalOpen(true);
  };

  const togglePermission = (key) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (form.role !== 'admin') delete payload.permissions;

      if (editUser) {
        await api.put(`/users/${editUser._id}`, payload);
        toast.success('User updated');
      } else {
        await api.post('/users', payload);
        toast.success('User created');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`);
      toast.success('User deleted');
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => { setSearch(''); setRoleFilter(''); };

  return (
    <>
      <PageHeader
        title="User Directory"
        description="People, roles and access across the institution."
        action={
          <>
            {isSuperAdmin && (
              <Button variant="secondary" icon={Settings2} onClick={() => navigate('/admin/settings')}>
                <span>ID format</span>
                <span className="font-mono text-xs text-bronze-dark">{prefix}-####</span>
              </Button>
            )}
            <Button variant="bronze" icon={Plus} onClick={openCreate}>Add user</Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
          {tabs.map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                  active ? 'bg-charcoal text-white' : 'text-stone hover:bg-limestone hover:text-charcoal'
                }`}
              >
                {tab.label}
                <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? 'bg-white/15 text-white' : 'bg-sand text-stone'
                }`}>{tab.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-stone sm:inline">{filtered.length} {filtered.length === 1 ? 'person' : 'people'}</span>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, email or ID"
            className="w-full sm:w-72"
          />
        </div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
        <TableShell>
          {loading ? (
            <div className="p-6"><SkeletonRows rows={6} /></div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="The directory is empty"
              description="Add the first account to start building the institutional directory."
              action={<Button variant="secondary" icon={Plus} onClick={openCreate}>Add user</Button>}
            />
          ) : (
            <Table>
              <thead>
                <Tr className="hover:bg-transparent">
                  <Th>Person</Th>
                  <Th>Role</Th>
                  <Th>Department</Th>
                  <Th>Year</Th>
                  <Th>Student ID</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </Tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <TableEmpty colSpan={7} message="No people match the current search or role filter." />
                ) : filtered.map((u) => (
                  <Tr key={u._id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar firstName={u.firstName} lastName={u.lastName} size={36} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-charcoal">{u.firstName} {u.lastName}</p>
                          <p className="truncate text-xs text-stone">{u.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>{roleBadge(u)}</Td>
                    <Td className="text-sm text-stone">{u.department || '—'}</Td>
                    <Td className="text-sm text-stone">{u.yearLevel ? YEAR_LABELS[u.yearLevel] : '—'}</Td>
                    <Td className="font-mono text-xs text-stone">{u.studentId || '—'}</Td>
                    <Td>
                      <Badge tone={u.isActive ? 'sage' : 'terracotta'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <IconButton icon={Eye} label="View details" size="sm" onClick={() => setDetailUser(u)} />
                        {canEdit(u) && (
                          <IconButton icon={Pencil} label="Edit user" size="sm" onClick={() => openEdit(u)} />
                        )}
                        {canDelete(u) && (
                          <IconButton icon={Trash2} label="Delete user" size="sm" onClick={() => setDeleteTarget(u)} />
                        )}
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </TableShell>
        {!loading && users.length > 0 && filtered.length === 0 && (
          <div className="mt-4 flex justify-center">
            <Button variant="ghost" icon={SearchX} onClick={clearFilters}>Clear filters</Button>
          </div>
        )}
      </motion.div>

      <Modal
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title="Account details"
        description="A read-only view of this directory record."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDetailUser(null)}>Close</Button>
            {detailUser && canEdit(detailUser) && (
              <Button variant="secondary" icon={Pencil} onClick={() => openEdit(detailUser)}>Edit</Button>
            )}
            {detailUser && canDelete(detailUser) && (
              <Button variant="danger" icon={Trash2} onClick={() => { setDeleteTarget(detailUser); setDetailUser(null); }}>Delete</Button>
            )}
          </>
        }
      >
        {detailUser && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar firstName={detailUser.firstName} lastName={detailUser.lastName} size={48} />
              <div className="min-w-0">
                <p className="font-display text-xl leading-tight text-charcoal">{detailUser.firstName} {detailUser.lastName}</p>
                <p className="truncate text-sm text-stone">{detailUser.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {roleBadge(detailUser)}
              <Badge tone={detailUser.isActive ? 'sage' : 'terracotta'}>{detailUser.isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5">
              <Definition label="Department" value={detailUser.department || '—'} />
              <Definition label="Year level" value={detailUser.yearLevel ? YEAR_LABELS[detailUser.yearLevel] : '—'} />
              <Definition label="Student ID" value={detailUser.studentId || '—'} />
              <Definition label="Phone" value={detailUser.phone || '—'} />
            </dl>
            {detailUser.role === 'admin' && (
              <div className="border-t border-line pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-stone">Permissions</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {detailUser.permissions?.length ? detailUser.permissions.map((key) => (
                    <Badge key={key} tone="mist">{ALL_PERMISSIONS.find((p) => p.key === key)?.label || key}</Badge>
                  )) : <span className="text-sm text-stone">Dashboard access only</span>}
                </div>
              </div>
            )}
            {!canEdit(detailUser) && (
              <p className="flex items-center gap-2 text-xs text-stone">
                <LockKeyhole className="h-3.5 w-3.5" /> This account is protected by the institution.
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editUser ? 'Edit account' : 'Add a person'}
        description={editUser ? 'Update the details for this account.' : 'Create a new account in the directory.'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="bronze" type="submit" form="user-form" icon={editUser ? undefined : Plus}>
              {editUser ? 'Save changes' : 'Create account'}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="firstName" required>
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </Field>
            <Field label="Last name" htmlFor="lastName" required>
              <Input
                id="lastName"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                required
              />
            </Field>
          </div>

          <Field label="Email address" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </Field>

          <Field
            label={editUser ? 'New password' : 'Password'}
            htmlFor="password"
            required={!editUser}
            hint={editUser ? 'Leave blank to keep the current password.' : 'At least 6 characters.'}
          >
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!editUser}
              minLength={6}
              autoComplete="new-password"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role" htmlFor="role" required>
              <Select
                id="role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value, permissions: [] })}
                disabled={editUser?.isSuperAdmin}
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                {isSuperAdmin && <option value="admin">Sub-Admin</option>}
              </Select>
            </Field>
            <Field label="Department" htmlFor="department">
              <Input
                id="department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </Field>
          </div>

          {form.role === 'student' && (
            <>
              {!editUser ? (
                <p className="flex items-center gap-2 rounded-md border border-line bg-limestone/60 px-3 py-2.5 text-xs text-stone">
                  <Info className="h-4 w-4 shrink-0 text-bronze-dark" />
                  Student ID will be auto-generated as <span className="font-mono font-semibold text-charcoal">{prefix}-####</span>
                </p>
              ) : (
                <Field label="Student ID" htmlFor="studentId" hint="Assigned identifiers cannot be changed.">
                  <Input id="studentId" value={form.studentId || ''} readOnly className="font-mono text-stone" />
                </Field>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Year level" htmlFor="yearLevel">
                  <Select
                    id="yearLevel"
                    value={form.yearLevel}
                    onChange={(e) => setForm({ ...form, yearLevel: e.target.value })}
                  >
                    <option value="">Select year</option>
                    {Object.entries(YEAR_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Phone number" htmlFor="phone">
                  <Input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+63 9XX XXX XXXX"
                  />
                </Field>
              </div>
            </>
          )}

          {form.role === 'faculty' && (
            <Field label="Phone number" htmlFor="phone">
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+63 9XX XXX XXXX"
              />
            </Field>
          )}

          {form.role === 'admin' && isSuperAdmin && !editUser?.isSuperAdmin && (
            <div className="rounded-lg border border-line bg-limestone/50 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-bronze-dark" />
                <h3 className="text-sm font-semibold text-charcoal">Sub-admin permissions</h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone">
                Choose the sections this sub-admin can access. Unselected sections are hidden from their sidebar.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {ALL_PERMISSIONS.map(({ key, label }) => (
                  <div key={key} className="rounded-md border border-line bg-white px-3 py-2.5">
                    <Checkbox
                      checked={form.permissions.includes(key)}
                      onChange={() => togglePermission(key)}
                      label={label}
                    />
                  </div>
                ))}
              </div>
              {form.permissions.length === 0 && (
                <p className="mt-3 flex items-center gap-2 text-xs text-ochre-ink">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  No permissions selected — this sub-admin will only see the dashboard.
                </p>
              )}
            </div>
          )}

          {editUser && (
            <div className="border-t border-line pt-4">
              <Checkbox
                checked={form.isActive}
                onChange={(checked) => setForm({ ...form, isActive: checked })}
                label="Active account"
                description="Inactive accounts cannot sign in."
              />
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete user"
        message={deleteTarget
          ? `Remove ${deleteTarget.firstName} ${deleteTarget.lastName} from the directory? This action cannot be undone.`
          : ''}
        confirmLabel="Delete user"
        loading={deleting}
      />
    </>
  );
}
