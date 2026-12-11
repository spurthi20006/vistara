import { useState, useMemo } from 'react';
import { useToast } from '../../hooks/useToast';

export function AnnouncementsSection({
  announcements = [],
  communityUser,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onBroadcastCommunityUpdate,
}) {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    audience: 'All Members',
    status: 'Published',
    scheduledFor: '',
    pinned: false,
  });

  const filtered = useMemo(() => {
    const base =
      statusFilter === 'All'
        ? announcements
        : announcements.filter((a) => a.status === statusFilter);
    return [...base].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [announcements, statusFilter]);

  const resetForm = () => {
    setForm({
      title: '',
      content: '',
      audience: 'All Members',
      status: 'Published',
      scheduledFor: '',
      pinned: false,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.title.trim().length < 3 || form.content.trim().length < 10) {
      showToast({
        type: 'error',
        title: 'Announcement incomplete',
        message: 'Enter a title and announcement message (at least 10 characters).',
      });
      return;
    }
    if (form.status === 'Scheduled' && !form.scheduledFor.trim()) {
      showToast({
        type: 'error',
        title: 'Schedule date required',
        message: 'Select a scheduled date and time before saving.',
      });
      return;
    }

    onSaveAnnouncement(form, editingId);
    if (!editingId && form.status === 'Published' && onBroadcastCommunityUpdate) {
      onBroadcastCommunityUpdate({
        communityId: communityUser?.id,
        communityName: communityUser?.name,
        category: communityUser?.category || 'Engineering',
        title: form.title.trim(),
        content: form.content.trim(),
        schedule: form.scheduledFor || 'Published Notice',
      });
    }

    showToast({
      type: 'success',
      title: editingId ? 'Announcement updated' : `Announcement ${form.status.toLowerCase()}`,
      message: `"${form.title.trim()}" has been saved.`,
    });
    resetForm();
  };

  return (
    <div className="cdash-main">
      <div className="cdash-section-head">
        <div>
          <h2>Announcements</h2>
          <p className="cdash-section-desc">
            Create, edit, schedule, pin, and manage community-wide announcements.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            if (showForm && !editingId) {
              resetForm();
            } else {
              setEditingId(null);
              setShowForm(true);
            }
          }}
        >
          {showForm && !editingId ? 'Close Form' : '+ New Announcement'}
        </button>
      </div>

      {showForm && (
        <form className="cdash-form-card" onSubmit={handleSubmit}>
          <h3>{editingId ? 'Edit Announcement' : 'Create Community Announcement'}</h3>
          <div className="form-field">
            <label htmlFor="ann-title" className="form-label">Announcement Title *</label>
            <input
              id="ann-title"
              type="text"
              className="form-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Lab 3 Extended Hours for Final Build Week"
              required
            />
          </div>
          <div className="cdash-form-grid">
            <div className="form-field">
              <label htmlFor="ann-audience" className="form-label">Target Audience</label>
              <select
                id="ann-audience"
                className="form-select"
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              >
                <option value="All Members">All Members</option>
                <option value="Active Members">Active Members</option>
                <option value="Core Team & Builders">Core Team &amp; Builders</option>
                <option value="First-Year Cohort">First-Year Cohort</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="ann-status" className="form-label">Publishing Status</label>
              <select
                id="ann-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Published">Publish Now</option>
                <option value="Scheduled">Schedule for Later</option>
                <option value="Draft">Save as Draft</option>
              </select>
            </div>
          </div>
          {form.status === 'Scheduled' && (
            <div className="form-field">
              <label htmlFor="ann-schedule" className="form-label">Scheduled Date &amp; Time *</label>
              <input
                id="ann-schedule"
                type="datetime-local"
                className="form-input"
                value={form.scheduledFor}
                onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
              />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="ann-content" className="form-label">Message *</label>
            <textarea
              id="ann-content"
              className="form-textarea"
              rows={3}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write the announcement details, instructions, or links..."
              required
            />
          </div>
          <label className="cdash-actions-row">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            <span>Pin announcement to top</span>
          </label>
          <div className="cdash-actions-row">
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Save Changes' : 'Save Announcement'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card cdash-panel">
        <div className="cdash-toolbar">
          {['All', 'Published', 'Scheduled', 'Draft'].map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="card-muted">No announcements in this category.</p>
        ) : (
          <div className="cdash-list">
            {filtered.map((ann) => (
              <article key={ann.id} className="cdash-item-card">
                <div className="cdash-item-top">
                  <div className="cdash-actions-row">
                    <h3 className="cdash-item-title">{ann.title}</h3>
                    {ann.pinned && <span className="tag">Pinned</span>}
                  </div>
                  <span
                    className={`tag ${
                      ann.status === 'Published'
                        ? 'badge-success'
                        : ann.status === 'Scheduled'
                        ? 'badge-warning'
                        : ''
                    }`}
                  >
                    {ann.status}
                  </span>
                </div>
                <p className="cdash-item-body">{ann.content}</p>
                <div className="cdash-item-top">
                  <div className="cdash-item-meta">
                    <span>Audience: {ann.audience}</span>
                    <span>Created: {ann.createdAt}</span>
                    {ann.scheduledFor && <span>Scheduled: {ann.scheduledFor.replace('T', ' ')}</span>}
                  </div>
                  <div className="cdash-actions-row">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setForm({
                          title: ann.title,
                          content: ann.content,
                          audience: ann.audience,
                          status: ann.status,
                          scheduledFor: ann.scheduledFor || '',
                          pinned: Boolean(ann.pinned),
                        });
                        setEditingId(ann.id);
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        onDeleteAnnouncement(ann);
                        showToast({
                          type: 'info',
                          title: 'Announcement deleted',
                          message: `Removed "${ann.title}".`,
                        });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DiscussionsSection({ discussions = [], onAddDiscussion, onUpdateDiscussion }) {
  const { showToast } = useToast();
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    author: '',
    authorRole: 'Community Member',
    type: 'Query',
    subject: '',
    message: '',
  });

  const filtered = useMemo(() => {
    return discussions.filter((d) => {
      if (typeFilter !== 'All' && d.type !== typeFilter) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      return true;
    });
  }, [discussions, typeFilter, statusFilter]);

  const handleLogDiscussion = (e) => {
    e.preventDefault();
    if (form.subject.trim().length < 3 || form.message.trim().length < 5) {
      showToast({
        type: 'error',
        title: 'Entry incomplete',
        message: 'Enter a subject and message.',
      });
      return;
    }
    onAddDiscussion(form);
    setForm({ author: '', authorRole: 'Community Member', type: 'Query', subject: '', message: '' });
    setShowForm(false);
    showToast({
      type: 'success',
      title: 'Entry added',
      message: 'Discussion / feedback item recorded.',
    });
  };

  return (
    <div className="cdash-main">
      <div className="cdash-section-head">
        <div>
          <h2>Discussions &amp; Feedback</h2>
          <p className="cdash-section-desc">
            Review member queries, suggestions, and workshop feedback, and post official responses.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close Form' : '+ Log Query / Feedback'}
        </button>
      </div>

      {showForm && (
        <form className="cdash-form-card" onSubmit={handleLogDiscussion}>
          <h3>Log Community Query or Feedback</h3>
          <div className="cdash-form-grid">
            <div className="form-field">
              <label htmlFor="disc-author" className="form-label">Submitted By</label>
              <input
                id="disc-author"
                type="text"
                className="form-input"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="Member name"
              />
            </div>
            <div className="form-field">
              <label htmlFor="disc-type" className="form-label">Category</label>
              <select
                id="disc-type"
                className="form-select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="Query">Query</option>
                <option value="Suggestion">Suggestion</option>
                <option value="Feedback">Feedback</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="disc-subject" className="form-label">Subject *</label>
            <input
              id="disc-subject"
              type="text"
              className="form-input"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="disc-message" className="form-label">Message *</label>
            <textarea
              id="disc-message"
              className="form-textarea"
              rows={2}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
          </div>
          <div className="cdash-actions-row">
            <button type="submit" className="btn btn-primary btn-sm">Save Entry</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card cdash-panel">
        <div className="cdash-toolbar">
          <div className="cdash-actions-row">
            {['All', 'Query', 'Suggestion', 'Feedback'].map((tp) => (
              <button
                key={tp}
                type="button"
                className={`btn btn-sm ${typeFilter === tp ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setTypeFilter(tp)}
              >
                {tp}
              </button>
            ))}
          </div>
          <select
            className="form-select cdash-inline-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter discussions by resolution status"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Review">In Review</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="card-muted">No discussions or feedback match the selected filter.</p>
        ) : (
          <div className="cdash-list">
            {filtered.map((item) => (
              <article key={item.id} className="cdash-item-card">
                <div className="cdash-item-top">
                  <div className="cdash-actions-row">
                    <span className="tag">{item.type}</span>
                    <h3 className="cdash-item-title">{item.subject}</h3>
                  </div>
                  <select
                    className="form-select cdash-inline-select"
                    value={item.status}
                    aria-label={`Status for ${item.subject}`}
                    onChange={(e) => {
                      onUpdateDiscussion(item, { status: e.target.value });
                      showToast({
                        type: 'success',
                        title: 'Status updated',
                        message: `Marked "${item.subject}" as ${e.target.value}.`,
                      });
                    }}
                  >
                    <option value="Open">Open</option>
                    <option value="In Review">In Review</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <div className="cdash-item-meta">
                  <span>{item.author} ({item.authorRole})</span>
                  <span>{item.createdAt}</span>
                </div>
                <p className="cdash-item-body">{item.message}</p>
                {item.reply && (
                  <div className="cdash-quote-box">
                    <strong>Official Response:</strong> {item.reply}
                  </div>
                )}
                <div className="cdash-toolbar">
                  <input
                    type="text"
                    className="form-input cdash-search-input"
                    placeholder="Write or update community response..."
                    value={replyDrafts[item.id] ?? item.reply ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    aria-label={`Reply to ${item.subject}`}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const text = (replyDrafts[item.id] ?? item.reply ?? '').trim();
                      if (!text) return;
                      onUpdateDiscussion(item, { reply: text, status: 'Resolved' });
                      showToast({
                        type: 'success',
                        title: 'Response posted',
                        message: `Replied and marked "${item.subject}" as Resolved.`,
                      });
                    }}
                  >
                    Send Reply &amp; Resolve
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
