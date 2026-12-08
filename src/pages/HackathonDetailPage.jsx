import { useState, useRef, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { SkeletonDetail } from '../components/Skeleton';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { useDetailFetch, hasText, hasItems } from '../hooks/useDetailFetch';
import './DetailPages.css';

export function HackathonDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const {
    hackathons,
    fetchHackathonById,
    applications,
    submitHackathonApplication,
    currentUser,
  } = useAppData();
  const { showToast } = useToast();

  const { status, errorMessage, retry } = useDetailFetch(id, fetchHackathonById);
  const hackathon = hackathons.find((item) => item.id === id);
  const backTarget = location.state?.from || '/hackathons';

  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [leadName, setLeadName] = useState(currentUser ? currentUser.name : '');
  const [leadEmail, setLeadEmail] = useState(currentUser ? currentUser.email : '');
  const [track, setTrack] = useState('');
  const [memberCount, setMemberCount] = useState('3');
  const [pitch, setPitch] = useState('');
  const [errors, setErrors] = useState({});
  const [submittedApp, setSubmittedApp] = useState(null);

  const registerSectionRef = useRef(null);
  const fieldRefs = {
    teamName: useRef(null),
    leadName: useRef(null),
    leadEmail: useRef(null),
    memberCount: useRef(null),
    pitch: useRef(null),
  };

  useEffect(() => {
    setShowRegisterForm(false);
    setSubmittedApp(null);
    setErrors({});
    setTeamName('');
    setPitch('');
    if (hackathon && hasItems(hackathon.tracks)) {
      setTrack(hackathon.tracks[0]);
    } else {
      setTrack('General');
    }
  }, [id, hackathon]);

  if (status === 'loading') {
    return (
      <section className="page-section">
        <PageMeta
          title="Loading Hackathon"
          description="Loading campus hackathon details."
        />
        <div className="container detail-page-container">
          <div className="page-header-row">
            <Link to={backTarget} className="btn btn-outline btn-sm">
              &larr; Back to Hackathons
            </Link>
          </div>
          <SkeletonDetail label="Loading hackathon details" />
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="page-section">
        <PageMeta
          title="Unable to Load Hackathon"
          description="An error occurred while loading this hackathon."
        />
        <div className="container detail-page-container">
          <div className="card detail-state-card" role="alert">
            <h1>Something went wrong</h1>
            <p className="card-muted">
              {errorMessage || 'We could not load this hackathon right now. Please try again.'}
            </p>
            <div className="card-actions-row">
              <button type="button" className="btn btn-primary" onClick={retry}>
                Try Again
              </button>
              <Link to={backTarget} className="btn btn-outline">
                Back to Hackathons
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'not-found' || !hackathon) {
    return (
      <section className="page-section">
        <PageMeta
          title="Hackathon Not Found"
          description="The requested University Connect hackathon could not be found."
        />
        <div className="container detail-page-container">
          <div className="card detail-state-card">
            <h1>Hackathon not found</h1>
            <p className="card-muted">
              This hackathon may have ended or the address may be incorrect.
            </p>
            <div>
              <Link to={backTarget} className="btn btn-primary">
                Back to Hackathons
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const hackathonName = hackathon.title || hackathon.name;
  const hackathonDates = hackathon.date || hackathon.dates;
  const hackathonLocation = hackathon.location || hackathon.mode;
  const hasDistinctMode =
    hasText(hackathon.mode) &&
    hasText(hackathon.location) &&
    hackathon.mode.trim() !== hackathon.location.trim();

  const existingUserApp = applications.find(
    (app) =>
      app.hackathonId === hackathon.id &&
      currentUser &&
      (app.leadEmail === currentUser.email || app.leadName === currentUser.name)
  );

  const handleOpenRegister = () => {
    setShowRegisterForm(true);
    window.requestAnimationFrame(() => {
      registerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    if (teamName.trim().length < 2) {
      nextErrors.teamName = 'Enter a team name (at least 2 characters).';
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
    return nextErrors;
  };

  const handleRegisterSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateForm();
    setErrors(validationErrors);

    const keys = Object.keys(validationErrors);
    if (keys.length > 0) {
      fieldRefs[keys[0]]?.current?.focus();
      showToast({
        type: 'error',
        title: 'Registration needs corrections',
        message: 'Fix the highlighted fields to complete your team registration.',
      });
      return;
    }

    const created = submitHackathonApplication({
      hackathonId: hackathon.id,
      hackathonTitle: hackathonName,
      teamName,
      leadName,
      leadEmail,
      track: track || (hasItems(hackathon.tracks) ? hackathon.tracks[0] : 'General'),
      memberCount,
      pitch,
    });

    setSubmittedApp(created);
    setTeamName('');
    setPitch('');
    setErrors({});
    showToast({
      type: 'success',
      title: 'Registration submitted',
      message: `${created.teamName} registered for ${hackathonName}.`,
    });
  };

  const errorEntries = Object.entries(errors);
  const hasOverviewGrid =
    hasText(hackathonDates) ||
    hasText(hackathonLocation) ||
    hasText(hackathon.prizePool) ||
    hasText(hackathon.registrationDeadline);

  return (
    <section className="page-section">
      <PageMeta
        title={hackathonName}
        description={
          hasText(hackathon.description)
            ? hackathon.description
            : `${hackathonName} details and registration.`
        }
      />
      <div className="container detail-page-container">
        <div className="page-header-row no-print">
          <Link to={backTarget} className="btn btn-outline btn-sm">
            &larr; Back to Hackathons
          </Link>
        </div>

        <article className="card detail-panel">
          {hasText(hackathon.banner) && (
            <div className="detail-banner-wrap">
              <img
                src={hackathon.banner}
                alt={`${hackathonName} banner`}
                className="detail-banner-img"
              />
            </div>
          )}

          <header className="detail-hero">
            <div className="detail-hero-text">
              {(hasText(hackathonDates) || hasText(hackathon.mode) || existingUserApp) && (
                <div className="detail-badges-row">
                  {hasText(hackathonDates) && <span className="tag">{hackathonDates}</span>}
                  {hasText(hackathon.mode) && <span className="tag">{hackathon.mode}</span>}
                  {existingUserApp && (
                    <span
                      className={`tag ${
                        existingUserApp.status === 'Accepted'
                          ? 'badge-success'
                          : existingUserApp.status === 'Rejected'
                          ? 'badge-error'
                          : 'badge-warning'
                      }`}
                    >
                      Team {existingUserApp.teamName}: {existingUserApp.status}
                    </span>
                  )}
                </div>
              )}
              <h1 className="detail-title">{hackathonName}</h1>
            </div>

            <div className="detail-hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenRegister}
              >
                {existingUserApp ? 'Register Another Team' : 'Register'}
              </button>
            </div>
          </header>

          {hasText(hackathon.description) && (
            <section className="detail-section" aria-labelledby="hack-about-heading">
              <h2 id="hack-about-heading" className="detail-section-heading">
                Overview
              </h2>
              <p className="card-muted">{hackathon.description}</p>
            </section>
          )}

          {hasOverviewGrid && (
            <section className="detail-section" aria-labelledby="hack-logistics-heading">
              <h2 id="hack-logistics-heading" className="detail-section-heading">
                Key Details
              </h2>
              <div className="detail-meta-grid">
                {hasText(hackathonDates) && (
                  <div className="detail-meta-item">
                    <span className="detail-meta-label">Dates</span>
                    <span className="detail-meta-value">{hackathonDates}</span>
                  </div>
                )}
                {hasText(hackathonLocation) && (
                  <div className="detail-meta-item">
                    <span className="detail-meta-label">Location / Format</span>
                    <span className="detail-meta-value">
                      {hackathonLocation}
                      {hasDistinctMode ? ` (${hackathon.mode})` : ''}
                    </span>
                  </div>
                )}
                {hasText(hackathon.prizePool) && (
                  <div className="detail-meta-item">
                    <span className="detail-meta-label">Prize Pool</span>
                    <span className="detail-meta-value">{hackathon.prizePool}</span>
                  </div>
                )}
                {hasText(hackathon.registrationDeadline) && (
                  <div className="detail-meta-item">
                    <span className="detail-meta-label">Registration Deadline</span>
                    <span className="detail-meta-value">{hackathon.registrationDeadline}</span>
                  </div>
                )}
              </div>
            </section>
          )}

          {hasItems(hackathon.tracks) && (
            <section className="detail-section" aria-labelledby="hack-tracks-heading">
              <h2 id="hack-tracks-heading" className="detail-section-heading">
                Tracks
              </h2>
              <div className="tag-list">
                {hackathon.tracks.map((item) => (
                  <span key={item} className="tag">
                    {item}
                  </span>
                ))}
              </div>
            </section>
          )}

          {hasText(hackathon.eligibility) && (
            <section className="detail-section" aria-labelledby="hack-eligibility-heading">
              <h2 id="hack-eligibility-heading" className="detail-section-heading">
                Eligibility
              </h2>
              <p className="card-muted">{hackathon.eligibility}</p>
            </section>
          )}

          {hasItems(hackathon.schedule) && (
            <section className="detail-section" aria-labelledby="hack-schedule-heading">
              <h2 id="hack-schedule-heading" className="detail-section-heading">
                Schedule
              </h2>
              <div className="detail-timeline">
                {hackathon.schedule.map((slot) => (
                  <div key={`${slot.time}-${slot.title}`} className="detail-timeline-item">
                    <div className="detail-timeline-head">
                      <h3 className="detail-subcard-title">{slot.title}</h3>
                      {hasText(slot.time) && <span className="tag">{slot.time}</span>}
                    </div>
                    {hasText(slot.detail) && (
                      <p className="detail-subcard-desc">{slot.detail}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasItems(hackathon.sponsors) && (
            <section className="detail-section" aria-labelledby="hack-sponsors-heading">
              <h2 id="hack-sponsors-heading" className="detail-section-heading">
                Sponsors &amp; Partners
              </h2>
              <div className="detail-cards-grid">
                {hackathon.sponsors.map((sponsor) => {
                  const sponsorName = typeof sponsor === 'string' ? sponsor : sponsor.name;
                  const sponsorTier = typeof sponsor === 'string' ? '' : sponsor.tier;
                  if (!hasText(sponsorName)) return null;
                  return (
                    <div key={sponsorName} className="detail-sponsor-card">
                      <span className="detail-subcard-title">{sponsorName}</span>
                      {hasText(sponsorTier) && (
                        <span className="detail-subcard-meta">{sponsorTier}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {showRegisterForm && (
            <section
              ref={registerSectionRef}
              className="detail-register-panel"
              aria-labelledby="hack-register-heading"
            >
              <div className="page-header-row">
                <h2 id="hack-register-heading" className="detail-section-heading">
                  Register Team for {hackathonName}
                </h2>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowRegisterForm(false)}
                >
                  Close Form
                </button>
              </div>

              {submittedApp ? (
                <div className="form-success-card" role="status">
                  <h3>Team Registration Received</h3>
                  <p>
                    Team <strong>{submittedApp.teamName}</strong> ({submittedApp.memberCount}{' '}
                    members) has been registered under track <strong>{submittedApp.track}</strong>.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setSubmittedApp(null)}
                  >
                    Register Another Team
                  </button>
                </div>
              ) : (
                <form className="form-stack" onSubmit={handleRegisterSubmit} noValidate>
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
                      <label htmlFor="detail-hack-team-name" className="form-label">
                        Team Name
                      </label>
                      <input
                        ref={fieldRefs.teamName}
                        id="detail-hack-team-name"
                        type="text"
                        className={`form-input ${errors.teamName ? 'input-invalid' : ''}`}
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        aria-invalid={Boolean(errors.teamName)}
                        aria-describedby={errors.teamName ? 'detail-hack-team-err' : undefined}
                        placeholder="Indigo Builders"
                      />
                      {errors.teamName && (
                        <span id="detail-hack-team-err" className="field-error">
                          {errors.teamName}
                        </span>
                      )}
                    </div>

                    {hasItems(hackathon.tracks) && (
                      <div className="form-field">
                        <label htmlFor="detail-hack-track" className="form-label">
                          Selected Track
                        </label>
                        <select
                          id="detail-hack-track"
                          className="form-select"
                          value={track}
                          onChange={(e) => setTrack(e.target.value)}
                        >
                          {hackathon.tracks.map((tr) => (
                            <option key={tr} value={tr}>
                              {tr}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="two-col-grid">
                    <div className="form-field">
                      <label htmlFor="detail-hack-lead-name" className="form-label">
                        Team Lead Full Name
                      </label>
                      <input
                        ref={fieldRefs.leadName}
                        id="detail-hack-lead-name"
                        type="text"
                        className={`form-input ${errors.leadName ? 'input-invalid' : ''}`}
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        aria-invalid={Boolean(errors.leadName)}
                        aria-describedby={errors.leadName ? 'detail-hack-lead-err' : undefined}
                        placeholder="Kabir Sharma"
                      />
                      {errors.leadName && (
                        <span id="detail-hack-lead-err" className="field-error">
                          {errors.leadName}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="detail-hack-lead-email" className="form-label">
                        Team Lead Email
                      </label>
                      <input
                        ref={fieldRefs.leadEmail}
                        id="detail-hack-lead-email"
                        type="email"
                        className={`form-input ${errors.leadEmail ? 'input-invalid' : ''}`}
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        aria-invalid={Boolean(errors.leadEmail)}
                        aria-describedby={errors.leadEmail ? 'detail-hack-email-err' : undefined}
                        placeholder="kabir.sharma@universityconnect.edu.in"
                      />
                      {errors.leadEmail && (
                        <span id="detail-hack-email-err" className="field-error">
                          {errors.leadEmail}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="detail-hack-members" className="form-label">
                      Team Size (2 to 4 members)
                    </label>
                    <input
                      ref={fieldRefs.memberCount}
                      id="detail-hack-members"
                      type="number"
                      min="2"
                      max="4"
                      className={`form-input ${errors.memberCount ? 'input-invalid' : ''}`}
                      value={memberCount}
                      onChange={(e) => setMemberCount(e.target.value)}
                      aria-invalid={Boolean(errors.memberCount)}
                      aria-describedby={errors.memberCount ? 'detail-hack-count-err' : undefined}
                    />
                    {errors.memberCount && (
                      <span id="detail-hack-count-err" className="field-error">
                        {errors.memberCount}
                      </span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="detail-hack-pitch" className="form-label">
                      Project Pitch
                    </label>
                    <textarea
                      ref={fieldRefs.pitch}
                      id="detail-hack-pitch"
                      className={`form-textarea ${errors.pitch ? 'input-invalid' : ''}`}
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      aria-invalid={Boolean(errors.pitch)}
                      aria-describedby={errors.pitch ? 'detail-hack-pitch-err' : undefined}
                      placeholder="Outline the campus problem, technical approach, and expected impact..."
                    />
                    {errors.pitch && (
                      <span id="detail-hack-pitch-err" className="field-error">
                        {errors.pitch}
                      </span>
                    )}
                  </div>

                  <div>
                    <button type="submit" className="btn btn-primary">
                      Submit Team Registration
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
        </article>
      </div>
    </section>
  );
}
