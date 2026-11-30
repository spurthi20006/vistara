import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { CopyButton } from '../components/CopyButton';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { formatLastUpdated } from '../utils/dateFormat';
import { CAMPUS_BRANCHES, TOTAL_CAMPUS_BRANCHES } from '../data/mockData';
import './ProfileDetailPage.css';

export function MyProfilePage() {
  const { currentUser, updateCurrentUserProfile, alumniPosts, addAlumniPost } = useAppData();
  const { showToast } = useToast();

  const isAlumni = currentUser?.role === 'alumni';

  const [formState, setFormState] = useState(() => ({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    jobRole: currentUser?.jobRole || (isAlumni ? 'Senior Backend Engineer' : ''),
    company: currentUser?.company || (isAlumni ? 'Razorpay' : ''),
    usn:
      currentUser?.usn ||
      (currentUser?.id === 'stu-kabir-sharma'
        ? '1IP22CS042'
        : currentUser?.id === 'alm-aarav-mehta'
        ? '1IP16CS014'
        : ''),
    department: currentUser?.department || '',
    githubUrl: currentUser?.githubUrl || '',
    portfolioUrl: currentUser?.portfolioUrl || '',
    skillsText: currentUser?.skills ? currentUser.skills.join(', ') : '',
    bio: currentUser?.bio || '',
  }));
  const [errors, setErrors] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Student: Certificates & Experience state
  const [certificates, setCertificates] = useState(() => {
    return Array.isArray(currentUser?.certificates) ? currentUser.certificates : [];
  });
  const [showAddCert, setShowAddCert] = useState(false);
  const [newCert, setNewCert] = useState({
    title: '',
    issuer: '',
    url: '',
    issueDate: '',
  });

  const [experiences, setExperiences] = useState(() => {
    return Array.isArray(currentUser?.experiences) ? currentUser.experiences : [];
  });
  const [showAddExp, setShowAddExp] = useState(false);
  const [newExp, setNewExp] = useState({
    role: '',
    company: '',
    duration: '',
    description: '',
  });

  // Alumni: + Post state
  const [isAlumniPostOpen, setIsAlumniPostOpen] = useState(false);
  const [alumniPostForm, setAlumniPostForm] = useState({
    title: '',
    category: 'Mentorship',
    content: '',
    linkUrl: '',
    schedule: '',
  });

  const myAlumniPosts = (alumniPosts || []).filter(
    (p) => p.authorId === currentUser?.id || p.author === currentUser?.name
  );

  const refs = {
    name: useRef(null),
    email: useRef(null),
    jobRole: useRef(null),
    company: useRef(null),
    usn: useRef(null),
    githubUrl: useRef(null),
    portfolioUrl: useRef(null),
    bio: useRef(null),
  };

  if (!currentUser) {
    return (
      <section className="page-section">
        <PageMeta
          title="Sign In Required"
          description="Sign in to view and edit your University Connect member profile."
        />
        <div className="container profile-detail-container">
          <div className="card">
            <h1>Sign in to view your profile</h1>
            <p className="card-muted">
              Sign in with your student or alumni account to update your skills, bio, and portfolio links.
            </p>
            <div className="card-actions-row">
              <Link to="/login" className="btn btn-primary">
                Go to Login
              </Link>
              <Link to="/register" className="btn btn-outline">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const validateProfile = () => {
    const nextErrors = {};

    if (isAlumni) {
      // Mandatory for alumni: Job Role & Company
      if (!formState.jobRole.trim()) {
        nextErrors.jobRole = 'Job role is mandatory for alumni mentors.';
      }
      if (!formState.company.trim()) {
        nextErrors.company = 'Company is mandatory for alumni mentors.';
      }

      // All other fields are optional for alumni:
      if (formState.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
        nextErrors.email = 'Enter a valid email address.';
      }
      if (formState.usn.trim() && !/^[A-Za-z0-9-]{5,20}$/.test(formState.usn.trim())) {
        nextErrors.usn = 'Enter a valid USN (5-20 alphanumeric characters, e.g. 1IP22CS042).';
      }
      if (formState.githubUrl.trim() && !/^https?:\/\/.+/i.test(formState.githubUrl.trim())) {
        nextErrors.githubUrl = 'Enter a valid GitHub URL starting with https:// or http://.';
      }
      if (formState.portfolioUrl.trim() && !/^https?:\/\/.+/i.test(formState.portfolioUrl.trim())) {
        nextErrors.portfolioUrl = 'Enter a valid portfolio URL starting with https:// or http://.';
      }
    } else {
      // Standard validation for students and other campus accounts
      if (formState.name.trim().length < 2) {
        nextErrors.name = 'Enter your full name (at least 2 characters).';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
        nextErrors.email = 'Enter a valid email address.';
      }
      if (!/^[A-Za-z0-9-]{5,20}$/.test(formState.usn.trim())) {
        nextErrors.usn = 'Enter a valid USN (5-20 alphanumeric characters, e.g. 1IP22CS042).';
      }
      if (!/^https?:\/\/.+/i.test(formState.githubUrl.trim())) {
        nextErrors.githubUrl = 'Enter a valid GitHub URL starting with https:// or http://.';
      }
      if (!/^https?:\/\/.+/i.test(formState.portfolioUrl.trim())) {
        nextErrors.portfolioUrl = 'Enter a valid portfolio URL starting with https:// or http://.';
      }
      if (formState.bio.trim().length < 15) {
        nextErrors.bio = 'Write a short bio of at least 15 characters.';
      }
    }

    return nextErrors;
  };

  const handleAddCertificate = (e) => {
    e.preventDefault();
    if (!newCert.title.trim()) {
      showToast({ type: 'error', title: 'Missing title', message: 'Enter certificate title.' });
      return;
    }
    const createdCert = {
      id: `cert-${Date.now()}`,
      title: newCert.title.trim(),
      issuer: newCert.issuer.trim() || 'Verified Authority',
      url: newCert.url.trim(),
      issueDate: newCert.issueDate.trim() || 'Recently Issued',
    };
    const updated = [...certificates, createdCert];
    setCertificates(updated);
    setNewCert({ title: '', issuer: '', url: '', issueDate: '' });
    setShowAddCert(false);
    updateCurrentUserProfile({ certificates: updated });
    showToast({
      type: 'success',
      title: 'Certificate Added',
      message: 'Certificate and verification link have been saved to your profile.',
    });
  };

  const handleRemoveCertificate = (certId) => {
    const updated = certificates.filter((c) => c.id !== certId);
    setCertificates(updated);
    updateCurrentUserProfile({ certificates: updated });
    showToast({
      type: 'info',
      title: 'Certificate Removed',
      message: 'The credential has been removed from your profile.',
    });
  };

  const handleAddExperience = (e) => {
    e.preventDefault();
    if (!newExp.role.trim() || !newExp.company.trim()) {
      showToast({ type: 'error', title: 'Missing fields', message: 'Enter role and company.' });
      return;
    }
    const createdExp = {
      id: `exp-${Date.now()}`,
      role: newExp.role.trim(),
      company: newExp.company.trim(),
      duration: newExp.duration.trim() || 'Present',
      description: newExp.description.trim(),
    };
    const updated = [...experiences, createdExp];
    setExperiences(updated);
    setNewExp({ role: '', company: '', duration: '', description: '' });
    setShowAddExp(false);
    updateCurrentUserProfile({ experiences: updated });
    showToast({
      type: 'success',
      title: 'Experience Added',
      message: 'Experience item saved to your student profile.',
    });
  };

  const handleRemoveExperience = (expId) => {
    const updated = experiences.filter((e) => e.id !== expId);
    setExperiences(updated);
    updateCurrentUserProfile({ experiences: updated });
    showToast({
      type: 'info',
      title: 'Experience Removed',
      message: 'Experience entry removed.',
    });
  };

  const handlePublishAlumniPost = (e) => {
    e.preventDefault();
    if (!alumniPostForm.title.trim() || !alumniPostForm.content.trim()) {
      showToast({
        type: 'error',
        title: 'Incomplete Post',
        message: 'Please provide both title and content for your announcement.',
      });
      return;
    }
    addAlumniPost({
      title: alumniPostForm.title,
      category: alumniPostForm.category,
      content: alumniPostForm.content,
      linkUrl: alumniPostForm.linkUrl,
      schedule: alumniPostForm.schedule,
    });
    showToast({
      type: 'success',
      title: 'Post Published!',
      message: 'Your alumni broadcast post is now live on the Campus Feed.',
    });
    setAlumniPostForm({
      title: '',
      category: 'Mentorship',
      content: '',
      linkUrl: '',
      schedule: '',
    });
    setIsAlumniPostOpen(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateProfile();
    setErrors(validationErrors);

    const keys = Object.keys(validationErrors);
    if (keys.length > 0) {
      const firstKey = keys[0];
      if (refs[firstKey]?.current) {
        refs[firstKey].current.focus();
      }
      showToast({
        type: 'error',
        title: 'Profile not saved',
        message: 'Correct the highlighted fields before saving changes.',
      });
      return;
    }

    updateCurrentUserProfile({
      name: formState.name.trim() || currentUser.name,
      email: formState.email.trim() || currentUser.email,
      jobRole: formState.jobRole.trim(),
      company: formState.company.trim(),
      usn: formState.usn.trim().toUpperCase(),
      department: formState.department.trim(),
      githubUrl: formState.githubUrl.trim(),
      portfolioUrl: formState.portfolioUrl.trim(),
      skills: formState.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      bio: formState.bio.trim(),
      certificates,
      experiences,
    });

    setSavedSuccess(true);
    setErrors({});
    showToast({
      type: 'success',
      title: 'Profile saved',
      message: 'Your University Connect profile details have been updated.',
    });
  };

  const errorEntries = Object.entries(errors);

  return (
    <section className="page-section">
      <PageMeta
        title="My Profile"
        description="Manage your University Connect campus profile, contact details, skills, and verified external links."
      />
      <div className="container profile-detail-container">
        <div className="page-header-row">
          <div className="page-header">
            <h1 className="page-title">My Profile</h1>
            <p className="page-subtitle">
              Signed in as <strong>{currentUser.name}</strong> ({currentUser.roleLabel})
            </p>
          </div>
          {isAlumni && (
            <div className="profile-header-actions">
              <button
                type="button"
                className="btn btn-primary btn-alumni-post"
                onClick={() => setIsAlumniPostOpen(true)}
                aria-label="Create alumni broadcast post"
              >
                + Post
              </button>
            </div>
          )}
        </div>

        <article className="card profile-panel">
          {/* Alumni Mentor Role & Company Highlight */}
          {isAlumni && (
            <div className="alumni-hero-banner">
              <span className="tag">Verified Alumni Mentor</span>
              <h2 className="alumni-role-title">
                {currentUser.jobRole || 'Senior Backend Engineer'}
                <span className="alumni-company-text"> at {currentUser.company || 'Razorpay'}</span>
              </h2>
            </div>
          )}

          {savedSuccess ? (
            <div className="form-success-card" role="status">
              <h2>Profile Saved</h2>
              <p>
                Your updated bio, contact links, and skills are live for students and alumni
                across the platform.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSavedSuccess(false)}
              >
                Continue Editing
              </button>
            </div>
          ) : (
            <form className="form-stack no-print" onSubmit={handleSubmit} noValidate>
              {errorEntries.length > 0 && (
                <div className="error-summary" role="alert">
                  <h3>Please fix {errorEntries.length} error(s):</h3>
                  <ul>
                    {errorEntries.map(([field, msg]) => (
                      <li key={field}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {isAlumni && (
                <div className="two-col-grid">
                  <div className="form-field">
                    <label htmlFor="prof-role" className="form-label">
                      Job Role <span className="field-required">*</span>
                    </label>
                    <input
                      ref={refs.jobRole}
                      id="prof-role"
                      type="text"
                      className={`form-input ${errors.jobRole ? 'input-invalid' : ''}`}
                      value={formState.jobRole}
                      onChange={(e) => setFormState({ ...formState, jobRole: e.target.value })}
                      aria-invalid={Boolean(errors.jobRole)}
                      aria-describedby={errors.jobRole ? 'prof-role-err' : undefined}
                      placeholder="e.g. Senior Backend Engineer"
                      required
                    />
                    {errors.jobRole && (
                      <span id="prof-role-err" className="field-error">
                        {errors.jobRole}
                      </span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="prof-company" className="form-label">
                      Company / Organization <span className="field-required">*</span>
                    </label>
                    <input
                      ref={refs.company}
                      id="prof-company"
                      type="text"
                      className={`form-input ${errors.company ? 'input-invalid' : ''}`}
                      value={formState.company}
                      onChange={(e) => setFormState({ ...formState, company: e.target.value })}
                      aria-invalid={Boolean(errors.company)}
                      aria-describedby={errors.company ? 'prof-company-err' : undefined}
                      placeholder="e.g. Razorpay, Qualcomm, Atlassian"
                      required
                    />
                    {errors.company && (
                      <span id="prof-company-err" className="field-error">
                        {errors.company}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="prof-name" className="form-label">
                    Full Name {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <input
                    ref={refs.name}
                    id="prof-name"
                    type="text"
                    className={`form-input ${errors.name ? 'input-invalid' : ''}`}
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'prof-name-err' : undefined}
                  />
                  {errors.name && (
                    <span id="prof-name-err" className="field-error">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="prof-email" className="form-label">
                    University Email {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <input
                    ref={refs.email}
                    id="prof-email"
                    type="email"
                    className={`form-input ${errors.email ? 'input-invalid' : ''}`}
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'prof-email-err' : undefined}
                  />
                  {errors.email && (
                    <span id="prof-email-err" className="field-error">
                      {errors.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="prof-usn" className="form-label">
                    USN {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <input
                    ref={refs.usn}
                    id="prof-usn"
                    type="text"
                    className={`form-input ${errors.usn ? 'input-invalid' : ''}`}
                    value={formState.usn}
                    onChange={(e) => setFormState({ ...formState, usn: e.target.value })}
                    aria-invalid={Boolean(errors.usn)}
                    aria-describedby={errors.usn ? 'prof-usn-err' : undefined}
                    placeholder="e.g. 1IP22CS042"
                  />
                  {errors.usn && (
                    <span id="prof-usn-err" className="field-error">
                      {errors.usn}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="prof-dept" className="form-label">
                    Branch / Department ({TOTAL_CAMPUS_BRANCHES} Branches) {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <select
                    id="prof-dept"
                    className="form-select"
                    value={formState.department}
                    onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                  >
                    <option value="">Select your branch</option>
                    {CAMPUS_BRANCHES.map((branch) => (
                      <option key={branch.code} value={branch.name}>
                        {branch.label}
                      </option>
                    ))}
                    {formState.department &&
                      !CAMPUS_BRANCHES.some((b) => b.name === formState.department) && (
                        <option value={formState.department}>{formState.department}</option>
                      )}
                  </select>
                </div>
              </div>

              <div className="two-col-grid">
                <div className="form-field">
                  <label htmlFor="prof-github" className="form-label">
                    GitHub URL {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <input
                    ref={refs.githubUrl}
                    id="prof-github"
                    type="url"
                    className={`form-input ${errors.githubUrl ? 'input-invalid' : ''}`}
                    value={formState.githubUrl}
                    onChange={(e) => setFormState({ ...formState, githubUrl: e.target.value })}
                    aria-invalid={Boolean(errors.githubUrl)}
                    aria-describedby={errors.githubUrl ? 'prof-github-err' : undefined}
                  />
                  {errors.githubUrl && (
                    <span id="prof-github-err" className="field-error">
                      {errors.githubUrl}
                    </span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="prof-portfolio" className="form-label">
                    Portfolio URL {isAlumni && <span className="field-optional">(Optional)</span>}
                  </label>
                  <input
                    ref={refs.portfolioUrl}
                    id="prof-portfolio"
                    type="url"
                    className={`form-input ${errors.portfolioUrl ? 'input-invalid' : ''}`}
                    value={formState.portfolioUrl}
                    onChange={(e) => setFormState({ ...formState, portfolioUrl: e.target.value })}
                    aria-invalid={Boolean(errors.portfolioUrl)}
                    aria-describedby={errors.portfolioUrl ? 'prof-port-err' : undefined}
                  />
                  {errors.portfolioUrl && (
                    <span id="prof-port-err" className="field-error">
                      {errors.portfolioUrl}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="prof-skills" className="form-label">
                  Skills (comma-separated) {isAlumni && <span className="field-optional">(Optional)</span>}
                </label>
                <input
                  id="prof-skills"
                  type="text"
                  className="form-input"
                  value={formState.skillsText}
                  onChange={(e) => setFormState({ ...formState, skillsText: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label htmlFor="prof-bio" className="form-label">
                  Bio {isAlumni && <span className="field-optional">(Optional)</span>}
                </label>
                <textarea
                  ref={refs.bio}
                  id="prof-bio"
                  className={`form-textarea ${errors.bio ? 'input-invalid' : ''}`}
                  value={formState.bio}
                  onChange={(e) => setFormState({ ...formState, bio: e.target.value })}
                  aria-invalid={Boolean(errors.bio)}
                  aria-describedby={errors.bio ? 'prof-bio-err' : undefined}
                />
                {errors.bio && (
                  <span id="prof-bio-err" className="field-error">
                    {errors.bio}
                  </span>
                )}
              </div>

              {/* Student Only: Certificates + URL Links Section */}
              {!isAlumni && (
                <div className="profile-edit-subcard" id="certificates-section">
                  <div className="profile-subcard-header">
                    <div>
                      <h3 className="profile-subcard-title">
                        Certificates &amp; Verified Credentials ({certificates.length})
                      </h3>
                      <p className="card-muted">
                        Add certificates from AWS, Coursera, Meta, etc., along with direct verification URLs.
                      </p>
                    </div>
                    {!showAddCert && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowAddCert(true)}
                      >
                        + Add Certificate
                      </button>
                    )}
                  </div>

                  {showAddCert && (
                    <div className="inline-add-box">
                      <h4>Add New Certificate &amp; Link</h4>
                      <div className="form-field">
                        <label htmlFor="cert-new-title" className="form-label">
                          Certificate Title *
                        </label>
                        <input
                          id="cert-new-title"
                          type="text"
                          className="form-input"
                          placeholder="e.g. AWS Certified Solutions Architect"
                          value={newCert.title}
                          onChange={(e) => setNewCert({ ...newCert, title: e.target.value })}
                        />
                      </div>
                      <div className="two-col-grid">
                        <div className="form-field">
                          <label htmlFor="cert-new-issuer" className="form-label">
                            Issuing Organization
                          </label>
                          <input
                            id="cert-new-issuer"
                            type="text"
                            className="form-input"
                            placeholder="e.g. Amazon Web Services, Meta, Coursera"
                            value={newCert.issuer}
                            onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })}
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="cert-new-date" className="form-label">
                            Issue Date
                          </label>
                          <input
                            id="cert-new-date"
                            type="text"
                            className="form-input"
                            placeholder="e.g. October 2026"
                            value={newCert.issueDate}
                            onChange={(e) => setNewCert({ ...newCert, issueDate: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="cert-new-url" className="form-label">
                          Certificate Verification Link (URL) *
                        </label>
                        <input
                          id="cert-new-url"
                          type="url"
                          className="form-input"
                          placeholder="https://coursera.org/verify/... or https://aws.amazon.com/..."
                          value={newCert.url}
                          onChange={(e) => setNewCert({ ...newCert, url: e.target.value })}
                        />
                      </div>
                      <div className="card-actions-row">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setShowAddCert(false);
                            setNewCert({ title: '', issuer: '', url: '', issueDate: '' });
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleAddCertificate}
                        >
                          Save Certificate
                        </button>
                      </div>
                    </div>
                  )}

                  {certificates.length === 0 ? (
                    <p className="empty-subtext">
                      No certificates added yet. Click &quot;+ Add Certificate&quot; to showcase your verified credentials.
                    </p>
                  ) : (
                    <div className="cert-items-grid">
                      {certificates.map((cert) => (
                        <div key={cert.id} className="cert-item-card">
                          <div className="cert-item-top">
                            <div>
                              <h4 className="cert-title">{cert.title}</h4>
                              <p className="cert-meta">
                                {cert.issuer} {cert.issueDate && `· ${cert.issueDate}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn-icon-delete"
                              onClick={() => handleRemoveCertificate(cert.id)}
                              aria-label={`Remove certificate ${cert.title}`}
                              title="Remove certificate"
                            >
                              &times;
                            </button>
                          </div>
                          {cert.url && (
                            <div className="cert-link-row">
                              <a
                                href={cert.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cert-link-text"
                              >
                                🔗 {cert.url}
                              </a>
                              <CopyButton text={cert.url} label="Copy Link" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Student Only: Experience & Internships Section */}
              {!isAlumni && (
                <div className="profile-edit-subcard" id="experience-section">
                  <div className="profile-subcard-header">
                    <div>
                      <h3 className="profile-subcard-title">
                        Experience &amp; Internships ({experiences.length})
                      </h3>
                      <p className="card-muted">
                        Add internships, research labs, or campus technical club roles.
                      </p>
                    </div>
                    {!showAddExp && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowAddExp(true)}
                      >
                        + Add Experience
                      </button>
                    )}
                  </div>

                  {showAddExp && (
                    <div className="inline-add-box">
                      <h4>Add Experience / Internship</h4>
                      <div className="two-col-grid">
                        <div className="form-field">
                          <label htmlFor="exp-new-role" className="form-label">
                            Role / Title *
                          </label>
                          <input
                            id="exp-new-role"
                            type="text"
                            className="form-input"
                            placeholder="e.g. Backend Engineering Intern"
                            value={newExp.role}
                            onChange={(e) => setNewExp({ ...newExp, role: e.target.value })}
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="exp-new-company" className="form-label">
                            Company / Organization *
                          </label>
                          <input
                            id="exp-new-company"
                            type="text"
                            className="form-input"
                            placeholder="e.g. Indraprastha Transit Labs"
                            value={newExp.company}
                            onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="exp-new-dur" className="form-label">
                          Duration / Period
                        </label>
                        <input
                          id="exp-new-dur"
                          type="text"
                          className="form-input"
                          placeholder="e.g. June 2026 - August 2026"
                          value={newExp.duration}
                          onChange={(e) => setNewExp({ ...newExp, duration: e.target.value })}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="exp-new-desc" className="form-label">
                          Description &amp; Key Contributions
                        </label>
                        <textarea
                          id="exp-new-desc"
                          className="form-textarea"
                          rows={3}
                          placeholder="Describe your responsibilities, tech stack, and impact..."
                          value={newExp.description}
                          onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
                        />
                      </div>
                      <div className="card-actions-row">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setShowAddExp(false);
                            setNewExp({ role: '', company: '', duration: '', description: '' });
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleAddExperience}
                        >
                          Save Experience
                        </button>
                      </div>
                    </div>
                  )}

                  {experiences.length === 0 ? (
                    <p className="empty-subtext">
                      No work or internship experience listed yet. Click &quot;+ Add Experience&quot; to showcase your hands-on work.
                    </p>
                  ) : (
                    <div className="exp-items-stack">
                      {experiences.map((exp) => (
                        <div key={exp.id} className="exp-item-card">
                          <div className="exp-item-top">
                            <div>
                              <h4 className="exp-role">{exp.role}</h4>
                              <p className="exp-company">
                                <strong>{exp.company}</strong> · <span>{exp.duration}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn-icon-delete"
                              onClick={() => handleRemoveExperience(exp.id)}
                              aria-label={`Remove experience ${exp.role}`}
                              title="Remove experience"
                            >
                              &times;
                            </button>
                          </div>
                          {exp.description && (
                            <p className="exp-desc">{exp.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Alumni Only: Published Announcements & + Post Section */}
              {isAlumni && (
                <div className="profile-edit-subcard alumni-posts-subcard">
                  <div className="profile-subcard-header">
                    <div>
                      <h3 className="profile-subcard-title">
                        My Published Alumni Posts ({myAlumniPosts.length})
                      </h3>
                      <p className="card-muted">
                        Broadcast session invites, AMA dates, job referrals, or career guidance to students.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm btn-alumni-post"
                      onClick={() => setIsAlumniPostOpen(true)}
                    >
                      + Post
                    </button>
                  </div>

                  {myAlumniPosts.length === 0 ? (
                    <p className="empty-subtext">
                      You haven&apos;t published any alumni posts yet. Click &quot;+ Post&quot; to share guidance or an AMA on the Campus Live Feed.
                    </p>
                  ) : (
                    <div className="alumni-posts-list">
                      {myAlumniPosts.map((post) => (
                        <div key={post.id} className="alumni-profile-post-card">
                          <div className="post-header-line">
                            <span className="tag">{post.category}</span>
                            <span className="card-muted">{post.createdAt}</span>
                          </div>
                          <h4 className="post-title">{post.title}</h4>
                          <p className="post-content">{post.content}</p>
                          {post.schedule && (
                            <div className="post-schedule-badge">
                              🗓️ {post.schedule}
                            </div>
                          )}
                          <div className="post-stats-row">
                            <span>❤️ {post.likesCount || 0} Likes</span>
                            {post.linkUrl && (
                              <a
                                href={post.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline btn-sm"
                              >
                                Open Resource Link ↗
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <button type="submit" className="btn btn-primary">
                  Save Profile Changes
                </button>
              </div>
            </form>
          )}

          <footer className="last-updated">
            Last updated: {formatLastUpdated(currentUser.updatedAt)}
          </footer>
        </article>
      </div>

      {/* Alumni Post Composer Modal */}
      {isAlumni && isAlumniPostOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-prof-post-title"
        >
          <div className="modal-content card">
            <div className="modal-header">
              <h3 id="modal-prof-post-title">Publish Alumni Announcement / Post</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsAlumniPostOpen(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handlePublishAlumniPost} className="modal-form">
              <div className="form-group">
                <label htmlFor="alumni-prof-title" className="form-label">
                  Post Title *
                </label>
                <input
                  id="alumni-prof-title"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. System Design AMA or Intern Referrals"
                  value={alumniPostForm.title}
                  onChange={(e) =>
                    setAlumniPostForm({ ...alumniPostForm, title: e.target.value })
                  }
                />
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="alumni-prof-cat" className="form-label">
                    Category
                  </label>
                  <select
                    id="alumni-prof-cat"
                    className="form-select"
                    value={alumniPostForm.category}
                    onChange={(e) =>
                      setAlumniPostForm({ ...alumniPostForm, category: e.target.value })
                    }
                  >
                    <option value="Mentorship">Mentorship</option>
                    <option value="Hiring & Referrals">Hiring &amp; Referrals</option>
                    <option value="Industry Insights">Industry Insights</option>
                    <option value="Research & Careers">Research &amp; Careers</option>
                    <option value="General Advice">General Advice</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="alumni-prof-time" className="form-label">
                    Session / Date (Optional)
                  </label>
                  <input
                    id="alumni-prof-time"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Saturday · 6:00 PM"
                    value={alumniPostForm.schedule}
                    onChange={(e) =>
                      setAlumniPostForm({ ...alumniPostForm, schedule: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="alumni-prof-link" className="form-label">
                  External URL / Resource Link (Optional)
                </label>
                <input
                  id="alumni-prof-link"
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={alumniPostForm.linkUrl}
                  onChange={(e) =>
                    setAlumniPostForm({ ...alumniPostForm, linkUrl: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="alumni-prof-content" className="form-label">
                  Post Message Content *
                </label>
                <textarea
                  id="alumni-prof-content"
                  className="form-textarea"
                  rows={4}
                  required
                  placeholder="Share details, open roles, advice, or agenda for students..."
                  value={alumniPostForm.content}
                  onChange={(e) =>
                    setAlumniPostForm({ ...alumniPostForm, content: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsAlumniPostOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Publish to Campus Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
