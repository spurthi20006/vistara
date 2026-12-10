import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { ConfirmModal } from '../components/ConfirmModal';
import { CopyButton } from '../components/CopyButton';
import { VisibilitySelector } from '../components/VisibilitySelector';
import {
  useAppData,
  isApplicationOwner,
  canViewScopedPost,
  getVisibilityBadgeLabel,
} from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { formatLastUpdated } from '../utils/dateFormat';
import './HackathonsPage.css';

export function HackathonsPage() {
  const {
    hackathons,
    applications,
    submitHackathonApplication,
    updateApplicationStatus,
    deleteHackathonApplication,
    currentUser,
    peers,
    students,
  } = useAppData();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const paramHackathonId = searchParams.get('hackathon');
  const paramHackathon = hackathons.find((h) => h.id === paramHackathonId);

  const [hackathonTitle, setHackathonTitle] = useState(
    paramHackathon ? paramHackathon.title : ''
  );
  const [hackathonUrl, setHackathonUrl] = useState('');
  const [teamFinderDeadline, setTeamFinderDeadline] = useState('');
  const [otherInfo, setOtherInfo] = useState('');
  const [teamName, setTeamName] = useState('');
  const [leadName, setLeadName] = useState(currentUser ? currentUser.name : '');
  const [leadEmail, setLeadEmail] = useState(currentUser ? currentUser.email : '');
  const [domain, setDomain] = useState('');
  const [projectType, setProjectType] = useState('');
  const [memberCount, setMemberCount] = useState('3');
  const [pitch, setPitch] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [targetDepartments, setTargetDepartments] = useState(() =>
    currentUser?.department ? [currentUser.department] : []
  );
  const [errors, setErrors] = useState({});
  const [submittedApp, setSubmittedApp] = useState(null);
  const [pendingRejectApp, setPendingRejectApp] = useState(null);
  const [pendingDeleteApp, setPendingDeleteApp] = useState(null);

  const refs = {
    hackathonTitle: useRef(null),
    hackathonUrl: useRef(null),
    teamFinderDeadline: useRef(null),
    teamName: useRef(null),
    domain: useRef(null),
    projectType: useRef(null),
    leadName: useRef(null),
    leadEmail: useRef(null),
    memberCount: useRef(null),
    pitch: useRef(null),
  };

  const validateApplication = () => {
    const nextErrors = {};
    if (hackathonTitle.trim().length < 2) {
      nextErrors.hackathonTitle = 'Enter the hackathon event name (at least 2 characters).';
    }
    if (hackathonUrl.trim() && !/^https?:\/\/.+/i.test(hackathonUrl.trim())) {
      nextErrors.hackathonUrl = 'Enter a valid hackathon URL starting with https:// or http://.';
    }
    if (!teamFinderDeadline) {
      nextErrors.teamFinderDeadline = 'Select the deadline date.';
    }
    if (teamName.trim().length < 2) {
      nextErrors.teamName = 'Enter a team name (at least 2 characters).';
    }
    if (domain.trim().length < 2) {
      nextErrors.domain = 'Enter your project domain (at least 2 characters).';
    }
    if (projectType.trim().length < 2) {
      nextErrors.projectType = 'Specify whether this project is Software or Hardware.';
    }
    if (leadName.trim().length < 2) {
      nextErrors.leadName = 'Enter the team lead full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail.trim())) {
      nextErrors.leadEmail = 'Enter a valid university or team contact email address.';
    }
    const countNum = Number(memberCount);
    if (Number.isNaN(countNum) || countNum < 2 || countNum > 4) {
      nextErrors.memberCount = 'Teams must have between 2 and 4 members.';
    }
    if (pitch.trim().length < 20) {
      nextErrors.pitch = 'Describe your idea pitch in at least 20 characters.';
    }
    if (
      visibility === 'department' &&
      (!Array.isArray(targetDepartments) || targetDepartments.length === 0)
    ) {
      nextErrors.visibility = 'Select at least one department for department-specific visibility.';
    }
    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateApplication();
    setErrors(validationErrors);

    const keys = Object.keys(validationErrors);
    if (keys.length > 0) {
      const firstKey = keys[0];
      if (refs[firstKey]?.current) {
        refs[firstKey].current.focus();
      }
      showToast({
        type: 'error',
        title: 'Application needs corrections',
        message: 'Fix the highlighted fields to submit your hackathon team.',
      });
      return;
    }

    const created = submitHackathonApplication({
      hackathonId: paramHackathon?.id || `hack-${Date.now()}`,
      hackathonTitle,
      hackathonUrl,
      teamFinderDeadline,
      otherInfo,
      teamName,
      leadName,
      leadEmail,
      domain,
      projectType,
      memberCount,
      pitch,
      visibility,
      targetDepartments,
    });

    setSubmittedApp(created);
    setHackathonTitle('');
    setHackathonUrl('');
    setTeamFinderDeadline('');
    setOtherInfo('');
    setTeamName('');
    setDomain('');
    setProjectType('');
    setPitch('');
    setVisibility('public');
    setTargetDepartments(currentUser?.department ? [currentUser.department] : []);
    setErrors({});
    showToast({
      type: 'success',
      title: 'Team application sent',
      message: `${created.teamName} applied for ${created.hackathonTitle}.`,
    });
  };

  const handleAccept = (app) => {
    updateApplicationStatus(app.id, 'Accepted');
    showToast({
      type: 'success',
      title: 'Application accepted',
      message: `Team "${app.teamName}" is confirmed for ${app.hackathonTitle}.`,
    });
  };

  const handleConfirmReject = () => {
    if (!pendingRejectApp) return;
    updateApplicationStatus(pendingRejectApp.id, 'Rejected');
    showToast({
      type: 'info',
      title: 'Application rejected',
      message: `Application from "${pendingRejectApp.teamName}" was marked as rejected.`,
    });
    setPendingRejectApp(null);
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteApp) return;
    if (!isApplicationOwner(pendingDeleteApp, currentUser)) {
      showToast({
        type: 'error',
        title: 'Action not allowed',
        message: 'Only the student who submitted this application can delete it.',
      });
      setPendingDeleteApp(null);
      return;
    }
    deleteHackathonApplication(pendingDeleteApp.id);
    if (submittedApp?.id === pendingDeleteApp.id) {
      setSubmittedApp(null);
    }
    showToast({
      type: 'info',
      title: 'Application deleted',
      message: `Application from "${pendingDeleteApp.teamName}" was removed.`,
    });
    setPendingDeleteApp(null);
  };

  const isStudent = currentUser?.role === 'student';
  const isCoordinator = currentUser?.role === 'coordinator';
  const errorEntries = Object.entries(errors);

  const visibleApplications = applications.filter((app) =>
    canViewScopedPost({
      visibility: app.visibility,
      targetDepartments: app.targetDepartments,
      ownerId: app.submittedById,
      leadEmail: app.leadEmail,
      leadName: app.leadName,
      currentUser,
      peers,
      students,
    })
  );

  return (
    <section className="page-section">
      <PageMeta
        title="Campus Hackathons"
        description="Apply with your student team to upcoming Vistara hackathons and review coordinator application statuses."
      />
      <div className="container hackathons-layout">
        <h1 className="sr-only">Campus Hackathons</h1>

        {isStudent && (
        <section className="card hackathon-form-card" aria-labelledby="apply-hackathon-heading">
          <h2 id="apply-hackathon-heading">
            Hackathon Team Application{hackathonTitle.trim() ? `: ${hackathonTitle.trim()}` : ''}
          </h2>
          {submittedApp ? (
            <div className="form-success-card" role="status">
              <h3>Team Application Received</h3>
              <p>
                Team <strong>{submittedApp.teamName}</strong> ({submittedApp.memberCount} members)
                has been registered under domain{' '}
                <strong>{submittedApp.domain || submittedApp.track}</strong>
                {submittedApp.projectType ? ` (${submittedApp.projectType})` : ''}.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSubmittedApp(null)}
              >
                Submit Another Team
              </button>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              {errorEntries.length > 0 && (
                <div className="error-summary" role="alert">
                  <h3>Fix {errorEntries.length} validation error(s) before submitting:</h3>
                  <ul>
                    {errorEntries.map(([field, msg]) => (
                      <li key={field}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="hack-event" className="form-label">
                    Hackathon Event Name
                  </label>
                  <input
                    ref={refs.hackathonTitle}
                    id="hack-event"
                    type="text"
                    className={`form-input ${errors.hackathonTitle ? 'input-invalid' : ''}`}
                    value={hackathonTitle}
                    onChange={(e) => setHackathonTitle(e.target.value)}
                    aria-invalid={Boolean(errors.hackathonTitle)}
                    aria-describedby={errors.hackathonTitle ? 'hack-event-err' : undefined}
                    placeholder="e.g. BIET Civic Buildathon or Smart India Hackathon"
                  />
                  {errors.hackathonTitle && (
                    <span id="hack-event-err" className="field-error">
                      {errors.hackathonTitle}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="hack-url" className="form-label">
                    Hackathon URL / Link <span className="field-optional">(Optional)</span>
                  </label>
                  <input
                    ref={refs.hackathonUrl}
                    id="hack-url"
                    type="url"
                    className={`form-input ${errors.hackathonUrl ? 'input-invalid' : ''}`}
                    value={hackathonUrl}
                    onChange={(e) => setHackathonUrl(e.target.value)}
                    aria-invalid={Boolean(errors.hackathonUrl)}
                    aria-describedby={errors.hackathonUrl ? 'hack-url-err' : undefined}
                    placeholder="https://hackathon-portal.example.com"
                  />
                  {errors.hackathonUrl && (
                    <span id="hack-url-err" className="field-error">
                      {errors.hackathonUrl}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="hack-team-deadline" className="form-label">
                  Deadline
                </label>
                <input
                  ref={refs.teamFinderDeadline}
                  id="hack-team-deadline"
                  type="date"
                  className={`form-input ${errors.teamFinderDeadline ? 'input-invalid' : ''}`}
                  value={teamFinderDeadline}
                  onChange={(e) => setTeamFinderDeadline(e.target.value)}
                  aria-invalid={Boolean(errors.teamFinderDeadline)}
                  aria-describedby={
                    errors.teamFinderDeadline ? 'hack-team-deadline-err' : undefined
                  }
                />
                {errors.teamFinderDeadline && (
                  <span id="hack-team-deadline-err" className="field-error">
                    {errors.teamFinderDeadline}
                  </span>
                )}
              </div>

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="hack-team-name" className="form-label">
                    Team Name
                  </label>
                  <input
                    ref={refs.teamName}
                    id="hack-team-name"
                    type="text"
                    className={`form-input ${errors.teamName ? 'input-invalid' : ''}`}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    aria-invalid={Boolean(errors.teamName)}
                    aria-describedby={errors.teamName ? 'hack-team-err' : undefined}
                    placeholder="Indigo Builders"
                  />
                  {errors.teamName && (
                    <span id="hack-team-err" className="field-error">
                      {errors.teamName}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="hack-domain" className="form-label">
                    Domain
                  </label>
                  <input
                    ref={refs.domain}
                    id="hack-domain"
                    type="text"
                    className={`form-input ${errors.domain ? 'input-invalid' : ''}`}
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    aria-invalid={Boolean(errors.domain)}
                    aria-describedby={errors.domain ? 'hack-domain-err' : undefined}
                    placeholder="e.g. Campus Sustainability, Healthcare, EdTech"
                  />
                  {errors.domain && (
                    <span id="hack-domain-err" className="field-error">
                      {errors.domain}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="hack-project-type" className="form-label">
                  Software / Hardware
                </label>
                <input
                  ref={refs.projectType}
                  id="hack-project-type"
                  type="text"
                  className={`form-input ${errors.projectType ? 'input-invalid' : ''}`}
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  aria-invalid={Boolean(errors.projectType)}
                  aria-describedby={errors.projectType ? 'hack-type-err' : undefined}
                  placeholder="Software or Hardware"
                />
                {errors.projectType && (
                  <span id="hack-type-err" className="field-error">
                    {errors.projectType}
                  </span>
                )}
              </div>

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="hack-lead-name" className="form-label">
                    Team Lead Full Name
                  </label>
                  <input
                    ref={refs.leadName}
                    id="hack-lead-name"
                    type="text"
                    className={`form-input ${errors.leadName ? 'input-invalid' : ''}`}
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    aria-invalid={Boolean(errors.leadName)}
                    aria-describedby={errors.leadName ? 'hack-lead-err' : undefined}
                    placeholder="Kabir Sharma"
                  />
                  {errors.leadName && (
                    <span id="hack-lead-err" className="field-error">
                      {errors.leadName}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="hack-lead-email" className="form-label">
                    Team Lead Email
                  </label>
                  <input
                    ref={refs.leadEmail}
                    id="hack-lead-email"
                    type="email"
                    className={`form-input ${errors.leadEmail ? 'input-invalid' : ''}`}
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    aria-invalid={Boolean(errors.leadEmail)}
                    aria-describedby={errors.leadEmail ? 'hack-email-err' : undefined}
                    placeholder="kabir.sharma@vistara.edu.in"
                  />
                  {errors.leadEmail && (
                    <span id="hack-email-err" className="field-error">
                      {errors.leadEmail}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="hack-members" className="form-label">
                  Team Size (2 to 4 members)
                </label>
                <input
                  ref={refs.memberCount}
                  id="hack-members"
                  type="number"
                  min="2"
                  max="4"
                  className={`form-input ${errors.memberCount ? 'input-invalid' : ''}`}
                  value={memberCount}
                  onChange={(e) => setMemberCount(e.target.value)}
                  aria-invalid={Boolean(errors.memberCount)}
                  aria-describedby={errors.memberCount ? 'hack-count-err' : undefined}
                />
                {errors.memberCount && (
                  <span id="hack-count-err" className="field-error">
                    {errors.memberCount}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="hack-pitch" className="form-label">
                  Project Pitch
                </label>
                <textarea
                  ref={refs.pitch}
                  id="hack-pitch"
                  className={`form-textarea ${errors.pitch ? 'input-invalid' : ''}`}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  aria-invalid={Boolean(errors.pitch)}
                  aria-describedby={errors.pitch ? 'hack-pitch-err' : undefined}
                  placeholder="Outline the campus problem, technical approach, and expected impact..."
                />
                {errors.pitch && (
                  <span id="hack-pitch-err" className="field-error">
                    {errors.pitch}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="hack-other-info" className="form-label">
                  Other Information <span className="field-optional">(Optional)</span>
                </label>
                <textarea
                  id="hack-other-info"
                  className="form-textarea"
                  rows={2}
                  value={otherInfo}
                  onChange={(e) => setOtherInfo(e.target.value)}
                  placeholder="Add venue, mode (online/offline), eligibility notes, or extra links if required..."
                />
              </div>

              <VisibilitySelector
                idPrefix="hack-app-vis"
                label="Post Visibility (Who can see this application / teammate search)"
                visibility={visibility}
                onVisibilityChange={(val) => {
                  setVisibility(val);
                  if (errors.visibility) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.visibility;
                      return next;
                    });
                  }
                }}
                targetDepartments={targetDepartments}
                onDepartmentsChange={(depts) => {
                  setTargetDepartments(depts);
                  if (errors.visibility && depts.length > 0) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.visibility;
                      return next;
                    });
                  }
                }}
                defaultDepartment={currentUser?.department || ''}
                error={errors.visibility}
              />

              <div>
                <button type="submit" className="btn btn-primary">
                  Submit Team Application
                </button>
              </div>
            </form>
          )}
        </section>
        )}

        <section className="applications-section" aria-labelledby="applications-review-heading">
          <div className="page-header-row">
            <div>
              <h2 id="applications-review-heading">Submitted Hackathon Applications</h2>
              <p className="page-subtitle">
                {isCoordinator
                  ? 'Coordinator review controls enabled: approve or reject pending team submissions.'
                  : 'Track submission status below.'}
              </p>
            </div>
          </div>

          {visibleApplications.length === 0 ? (
            <div className="card">
              <p className="card-muted">
                No visible hackathon applications match your current connections or department.
              </p>
            </div>
          ) : (
          <div className="card-grid">
            {visibleApplications.map((app) => {
              const canDeleteApp = isStudent && isApplicationOwner(app, currentUser);
              return (
              <article key={app.id} className="card">
                <div className="community-card-top">
                  <div className="tag-list">
                    <span className="tag">{app.domain || app.track}</span>
                    {app.projectType && <span className="tag">{app.projectType}</span>}
                    <span className="tag">
                      {getVisibilityBadgeLabel(app.visibility, app.targetDepartments)}
                    </span>
                  </div>
                  <span
                    className={`tag ${
                      app.status === 'Accepted'
                        ? 'badge-success'
                        : app.status === 'Rejected'
                        ? 'badge-error'
                        : 'badge-warning'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
                <h3 className="card-heading">{app.teamName}</h3>
                <p className="profile-batch">{app.hackathonTitle}</p>
                <p className="card-muted">{app.pitch}</p>
                {app.otherInfo && (
                  <p className="card-muted">
                    <strong>Other Info:</strong> {app.otherInfo}
                  </p>
                )}
                {app.teamFinderDeadline && (
                  <p className="card-muted">
                    <strong>Deadline:</strong>{' '}
                    {formatLastUpdated(app.teamFinderDeadline)}
                  </p>
                )}
                {app.hackathonUrl && (
                  <div className="link-row">
                    <a href={app.hackathonUrl} target="_blank" rel="noopener noreferrer">
                      Hackathon Link ↗
                    </a>
                    <CopyButton text={app.hackathonUrl} label="Copy hackathon URL" />
                  </div>
                )}
                <p className="application-lead">
                  Lead: {app.leadName} ({app.memberCount} members)
                  <br />
                  <a href={`mailto:${app.leadEmail}`}>{app.leadEmail}</a>
                </p>
                {(isCoordinator || canDeleteApp) && (
                  <div className="card-actions-row">
                    {isCoordinator && app.status !== 'Accepted' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAccept(app)}
                      >
                        Accept
                      </button>
                    )}
                    {isCoordinator && app.status !== 'Rejected' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setPendingRejectApp(app)}
                      >
                        Reject Application
                      </button>
                    )}
                    {canDeleteApp && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setPendingDeleteApp(app)}
                      >
                        Delete Application
                      </button>
                    )}
                  </div>
                )}
              </article>
              );
            })}
          </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(pendingRejectApp)}
        title="Reject hackathon application?"
        message={
          pendingRejectApp
            ? `Reject team "${pendingRejectApp.teamName}" from ${pendingRejectApp.hackathonTitle}? The team lead will see the Rejected status.`
            : ''
        }
        confirmLabel="Reject Application"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmReject}
        onCancel={() => setPendingRejectApp(null)}
      />

      <ConfirmModal
        isOpen={Boolean(pendingDeleteApp)}
        title="Delete hackathon application?"
        message={
          pendingDeleteApp
            ? `Are you sure you want to permanently delete the application for team "${pendingDeleteApp.teamName}"?`
            : ''
        }
        confirmLabel="Delete Application"
        cancelLabel="Keep Application"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteApp(null)}
      />
    </section>
  );
}
