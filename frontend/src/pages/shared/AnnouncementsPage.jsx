import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Megaphone, Pencil, Pin, Plus, Trash2, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  SkeletonRows,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const ROLES = ['admin', 'faculty', 'student'];

const ROLE_TONES = { admin: 'bronze', faculty: 'sage', student: 'mist' };

const ROLE_LABELS = { admin: 'Administrators', faculty: 'Faculty', student: 'Students' };

const emptyForm = { title: '', content: '', targetRoles: [...ROLES], isPinned: false };

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editAnn, setEditAnn] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = user?.role === 'admin' || user?.role === 'faculty';
  const canEdit = (a) =>
    canManage && (user?.role === 'admin' || a.author?._id === user?._id);

  const fetchAnnouncements = async () => {
    try {
      const { data } = await api.get('/announcements');
      setAnnouncements(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const openCreate = () => {
    setEditAnn(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditAnn(a);
    setForm({
      title: a.title,
      content: a.content,
      targetRoles: a.targetRoles?.length ? a.targetRoles : [...ROLES],
      isPinned: Boolean(a.isPinned),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editAnn) {
        await api.put(`/announcements/${editAnn._id}`, form);
        toast.success('Announcement updated');
      } else {
        await api.post('/announcements', form);
        toast.success('Announcement posted');
      }
      setModalOpen(false);
      fetchAnnouncements();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/announcements/${pendingDelete._id}`);
      toast.success('Announcement deleted');
      setPendingDelete(null);
      fetchAnnouncements();
    } catch (err) {
      toast.error('Failed to delete announcement');
    } finally {
      setDeleting(false);
    }
  };

  const toggleRole = (role) => {
    setForm((prev) => ({
      ...prev,
      targetRoles: prev.targetRoles.includes(role)
        ? prev.targetRoles.filter((r) => r !== role)
        : [...prev.targetRoles, role],
    }));
  };

  const sorted = [...announcements].sort(
    (a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned))
  );

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Institution-wide notices, bulletins, and updates."
        action={
          canManage && (
            <Button variant="primary" icon={Plus} onClick={openCreate}>
              Post announcement
            </Button>
          )
        }
      />

      {loading ? (
        <div className="surface p-6">
          <SkeletonRows rows={5} />
        </div>
      ) : sorted.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={Megaphone}
            title="No announcements yet"
            description="Notices published to your role will appear here."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((a, i) => (
            <motion.article
              key={a._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.05, 0.3), duration: 0.3 }}
              className={`surface p-6 ${a.isPinned ? 'border-bronze/45' : ''}`}
            >
              <div className="flex items-start justify-between gap-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.isPinned && (
                      <span className="badge-bronze">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                    {(a.targetRoles || []).map((r) => (
                      <Badge key={r} tone={ROLE_TONES[r] || 'neutral'}>
                        {ROLE_LABELS[r] || r}
                      </Badge>
                    ))}
                    <span className="badge-neutral">
                      <Users className="h-3 w-3" />
                      {(a.targetRoles || []).length === 3
                        ? 'Everyone'
                        : `${(a.targetRoles || []).length} audience`}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl leading-snug tracking-tight text-charcoal">
                    {a.title}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone">
                    {a.content}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-4 text-xs text-stone">
                    <span className="font-medium text-charcoal">
                      {a.author?.firstName} {a.author?.lastName}
                    </span>
                    <span className="text-stone/50">·</span>
                    <span>
                      {new Date(a.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                    {a.updatedAt && a.updatedAt !== a.createdAt && (
                      <>
                        <span className="text-stone/50">·</span>
                        <span>
                          Updated{' '}
                          {new Date(a.updatedAt).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {canEdit(a) && (
                  <div className="flex shrink-0 gap-1.5">
                    <IconButton
                      icon={Pencil}
                      label="Edit announcement"
                      size="sm"
                      onClick={() => openEdit(a)}
                    />
                    <IconButton
                      icon={Trash2}
                      label="Delete announcement"
                      size="sm"
                      className="hover:border-terracotta/50 hover:text-terracotta-ink"
                      onClick={() => setPendingDelete(a)}
                    />
                  </div>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editAnn ? 'Edit announcement' : 'Post an announcement'}
        description={
          editAnn
            ? 'Update the notice and who can see it.'
            : 'Compose a notice for the audiences you select.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="bronze" type="submit" form="announcement-form" loading={saving}>
              {editAnn ? 'Save changes' : 'Publish'}
            </Button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={handleSubmit} className="space-y-5">
          <Field label="Title" htmlFor="ann-title" required>
            <Input
              id="ann-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Midterm schedule for the department"
              required
            />
          </Field>

          <Field
            label="Content"
            htmlFor="ann-content"
            hint="Line breaks are preserved exactly as typed."
            required
          >
            <Textarea
              id="ann-content"
              rows={6}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="whitespace-pre-wrap"
              placeholder="Write the notice…"
              required
            />
          </Field>

          <div>
            <span className="field-label">Visible to</span>
            <div className="flex flex-wrap gap-x-6 gap-y-3 rounded-md border border-line bg-limestone/50 px-4 py-3">
              {ROLES.map((role) => (
                <Checkbox
                  key={role}
                  checked={form.targetRoles.includes(role)}
                  onChange={() => toggleRole(role)}
                  label={ROLE_LABELS[role]}
                />
              ))}
            </div>
          </div>

          <div className="rounded-md border border-line bg-limestone/50 px-4 py-3">
            <Checkbox
              checked={form.isPinned}
              onChange={(checked) => setForm({ ...form, isPinned: checked })}
              label="Pin this announcement"
              description="Pinned notices stay at the top of the feed for every audience."
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleDelete}
        title="Delete this announcement?"
        message={
          pendingDelete
            ? `"${pendingDelete.title}" will be removed for all audiences. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
      />
    </>
  );
}
