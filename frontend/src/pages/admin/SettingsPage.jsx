import { useEffect, useState } from 'react';
import { AlertCircle, Hash, LockKeyhole, Pencil, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  ConfirmDialog,
  Definition,
  Field,
  Input,
  PageHeader,
  SectionHeader,
  SkeletonRows,
} from '../../components/ui';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const isSuperAdmin = Boolean(user?.isSuperAdmin);

  const [settings, setSettings] = useState(null);
  const [prefixInput, setPrefixInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/settings')
      .then(({ data }) => {
        if (!active) return;
        setSettings(data);
        setPrefixInput(data.studentIdPrefix || '');
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to load settings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const counter = Number(settings?.studentIdCounter) || 0;
  const currentPrefix = settings?.studentIdPrefix || '';
  const nextPrefix = prefixInput.trim().toUpperCase();
  const prefixValid = nextPrefix.length > 0 && nextPrefix.length <= 6;
  const exampleId = `${currentPrefix || 'UC'}-${String(counter + 1).padStart(4, '0')}`;

  const roleLabel = isSuperAdmin
    ? 'Super Admin'
    : user?.role === 'admin'
      ? 'Sub-Admin'
      : user?.role
        ? `${user.role.charAt(0).toUpperCase()}${user.role.slice(1)}`
        : '—';

  const handleCancel = () => {
    setPrefixInput(currentPrefix);
    setEditing(false);
  };

  const handleSave = async () => {
    if (!isSuperAdmin || !prefixValid) return;
    setSaving(true);
    try {
      const { data } = await api.put('/settings', { studentIdPrefix: nextPrefix });
      setSettings(data);
      setPrefixInput(data.studentIdPrefix || nextPrefix);
      setEditing(false);
      setConfirmOpen(false);
      toast.success('Student ID prefix updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update prefix');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Institution Settings"
        description="Student identifier format and the account context for this workspace."
      />

      {loading ? (
        <div className="surface p-6"><SkeletonRows rows={5} /></div>
      ) : (
        <div className="space-y-7">
          <section className="space-y-4">
            <SectionHeader
              title="Student identifiers"
              description="Every new student account receives an ID in this format."
            />
            <div className="surface p-6">
              <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <Field
                    label="Prefix"
                    htmlFor="student-id-prefix"
                    hint="Up to 6 characters, stored in uppercase."
                    error={editing && !prefixValid ? 'Enter a prefix of 1 to 6 characters.' : undefined}
                  >
                    <Input
                      id="student-id-prefix"
                      value={prefixInput}
                      onChange={(e) => setPrefixInput(e.target.value.toUpperCase())}
                      maxLength={6}
                      disabled={!isSuperAdmin || !editing}
                      placeholder="UC"
                      className="font-mono uppercase tracking-[0.12em]"
                    />
                  </Field>
                  <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-stone">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bronze-dark" />
                    Student IDs already issued are not affected by a prefix change.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {isSuperAdmin ? (
                      editing ? (
                        <>
                          <Button
                            variant="bronze"
                            onClick={() => setConfirmOpen(true)}
                            disabled={!prefixValid || nextPrefix === currentPrefix}
                          >
                            Save prefix
                          </Button>
                          <Button variant="ghost" onClick={handleCancel}>Cancel</Button>
                        </>
                      ) : (
                        <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit prefix</Button>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-2 text-xs text-stone">
                        <LockKeyhole className="h-3.5 w-3.5" />
                        Only the super admin can change this value.
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-limestone/50 p-5">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-bronze-dark" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-stone">
                      Next generated ID
                    </span>
                  </div>
                  <p className="mt-4 font-mono text-2xl font-semibold tracking-[0.08em] text-bronze-dark">{exampleId}</p>
                  <p className="mt-3 text-xs leading-relaxed text-stone">
                    The format is {currentPrefix || 'UC'}-####, where #### is a zero-padded sequence.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Current configuration"
              description="Read-only values stored in the institution record."
            />
            <div className="surface">
              <dl className="grid gap-x-8 gap-y-6 p-6 sm:grid-cols-3">
                <Definition label="Student ID prefix" value={currentPrefix || '—'} />
                <Definition label="IDs generated" value={String(counter)} />
                <Definition label="ID format" value={currentPrefix ? `${currentPrefix}-####` : '—'} />
              </dl>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeader
              title="Account context"
              description="The account currently viewing these settings."
            />
            <div className="surface">
              <dl className="grid gap-x-8 gap-y-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
                <Definition label="Name" value={user ? `${user.firstName} ${user.lastName}` : '—'} />
                <Definition label="Email" value={user?.email || '—'} />
                <Definition
                  label="Role"
                  value={isSuperAdmin ? <Badge tone="bronze" icon={ShieldCheck}>Super Admin</Badge> : roleLabel}
                />
                <Definition label="Department" value={user?.department || '—'} />
              </dl>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSave}
        title="Apply new prefix?"
        message={`New student IDs will use ${nextPrefix || '—'}-####. Student IDs already issued will not change.`}
        confirmLabel="Save prefix"
        loading={saving}
      />
    </>
  );
}
