import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { SkeletonCard } from '../components/Skeleton';
import { ConfirmModal } from '../components/ConfirmModal';
import { ProfileCardLinks } from '../components/ProfileCardLinks';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import {
  normalizeHttpUrl,
  validateProfessionalLinkSet,
} from '../utils/professionalLinks';
import { CAMPUS_BRANCHES, TOTAL_CAMPUS_BRANCHES, matchesBranch } from '../data/mockData';
import './DirectoryPages.css';
import './ProfileDetailPage.css';

export function StudentsPage() {
  const {
    students,
    currentUser,
    peers,
    sendPeerRequest,
    acceptConnectionRequest,
    removePeer,
    addStudent,
  } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [yearFilter, setYearFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [pendingRemove, setPendingRemove] = useState(null);

  // Add Student Profile Modal State
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    department: 'Computer Science & Engineering',
    year: '1st Year B.E',
    usn: '',
    skillsText: 'java, spring boot, redis',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
    bio: '',
  });

  const handleCreateStudent = (e) => {
    e.preventDefault();
    if (!newStudentForm.name.trim()) {
      showToast({ type: 'error', title: 'Missing Name', message: 'Please enter student full name.' });
      return;
    }
    const linkErr = validateProfessionalLinkSet(newStudentForm);
    if (linkErr) {
      showToast({ type: 'error', title: linkErr.title, message: linkErr.message });
      return;
    }
    const skills = newStudentForm.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const created = addStudent({
      name: newStudentForm.name.trim(),
      department: newStudentForm.department,
      year: newStudentForm.year,
      usn: newStudentForm.usn.trim(),
      skills: skills.length > 0 ? skills : ['java', 'spring boot', 'redis'],
      linkedinUrl: normalizeHttpUrl(newStudentForm.linkedinUrl),
      githubUrl: normalizeHttpUrl(newStudentForm.githubUrl),
      portfolioUrl: normalizeHttpUrl(newStudentForm.portfolioUrl),
      bio: newStudentForm.bio.trim() || 'Engineering student active in campus technical societies.',
    });

    showToast({
      type: 'success',
      title: 'Student Profile Added!',
      message: `${created.name} is now listed in the student directory.`,
    });

    setNewStudentForm({
      name: '',
      department: 'Computer Science & Engineering',
      year: '1st Year B.E',
      usn: '',
      skillsText: 'java, spring boot, redis',
      linkedinUrl: '',
      githubUrl: '',
      portfolioUrl: '',
      bio: '',
    });
    setIsAddStudentOpen(false);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 380);
    return () => window.clearTimeout(timer);
  }, []);

  const years = useMemo(() => {
    return ['All', '1st Year B.E', '2nd Year B.E', '3rd Year B.E', '4th Year B.E'];
  }, []);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((student) => {
      if (currentUser?.id && student.id === currentUser.id) return false;
      const studentYearNorm = (student.year || '').replace('B.Tech', 'B.E').replace('B.Des', 'B.E');
      const matchesYear = yearFilter === 'All' || student.year === yearFilter || studentYearNorm === yearFilter;
      const matchesDept = matchesBranch(student.department, departmentFilter);
      const matchesQuery =
        !q ||
        `${student.name} ${student.department} ${student.skills.join(' ')} ${student.interests.join(' ')}`
          .toLowerCase()
          .includes(q);
      return matchesYear && matchesDept && matchesQuery;
    });
  }, [students, yearFilter, departmentFilter, searchTerm, currentUser?.id]);

  const handlePeerClick = (student) => {
    if (!currentUser) {
      showToast({
        type: 'info',
        title: 'Sign in required',
        message: 'Please sign in to connect with campus members.',
      });
      navigate('/login');
      return;
    }

    const peerStatus = peers[student.id];
    if (peerStatus === 'connected') {
      setPendingRemove(student);
      return;
    }

    if (peerStatus === 'pending') {
      return;
    }

    if (peerStatus === 'incoming') {
      acceptConnectionRequest(student.id);
      showToast({
        type: 'success',
        title: 'Connection accepted',
        message: `You are now connected with ${student.name}.`,
      });
      return;
    }

    sendPeerRequest(student.id);
    showToast({
      type: 'success',
      title: 'Connection request sent',
      message: `Connection request sent to ${student.name}.`,
    });
  };

  const handleCancelRequest = (student) => {
    removePeer(student.id);
    showToast({
      type: 'info',
      title: 'Request cancelled',
      message: `Connection request to ${student.name} was cancelled.`,
    });
  };

  const handleConfirmRemove = () => {
    if (!pendingRemove) return;
    removePeer(pendingRemove.id);
    showToast({
      type: 'info',
      title: 'Connection removed',
      message: `${pendingRemove.name} was removed from your connections.`,
    });
    setPendingRemove(null);
  };

  return (
    <section className="page-section">
      <PageMeta
        title="Student Profiles"
        description="Meet active Vistara students collaborating across software engineering, AI research, embedded hardware, and product design."
      />
      <div className="container">
        <h1 className="sr-only">Student Profiles</h1>

        <div className="filter-bar">
          <div className="filter-control">
            <label htmlFor="students-filter-search" className="form-label">
              Filter by name, skill, or interest
            </label>
            <input
              id="students-filter-search"
              type="search"
              className="form-input"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-control">
            <label htmlFor="students-filter-dept" className="form-label">
              Branch / Department ({TOTAL_CAMPUS_BRANCHES} Branches)
            </label>
            <select
              id="students-filter-dept"
              className="form-select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="All">All Branches ({TOTAL_CAMPUS_BRANCHES} Total Branches)</option>
              {CAMPUS_BRANCHES.map((branch) => (
                <option key={branch.code} value={branch.code}>
                  {branch.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-control">
            <label htmlFor="students-filter-year" className="form-label">
              Academic Year
            </label>
            <select
              id="students-filter-year"
              className="form-select"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm btn-add-profile filter-bar-action"
            onClick={() => setIsAddStudentOpen(true)}
            aria-label="Add new student profile"
          >
            + Add Student Profile
          </button>
        </div>

        {isLoading ? (
          <div className="card-grid" role="status" aria-label="Loading student profiles">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="card">
            <h2>No matching students found</h2>
            <p className="card-muted">Adjust your search query or academic year filter.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setYearFilter('All');
                setDepartmentFilter('All');
                setSearchTerm('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="card-grid">
            {filteredStudents.map((student) => {
              const peerStatus = peers[student.id];
              const isPending = peerStatus === 'pending';
              const isConnected = peerStatus === 'connected';
              const isIncoming = peerStatus === 'incoming';

              return (
                <article key={student.id} className="card card-interactive">
                  <div className="profile-card-head">
                    <img
                      src={student.avatar}
                      alt={`${student.name} portrait`}
                      width="64"
                      height="64"
                      loading="lazy"
                      className="avatar-thumb"
                    />
                    <div className="profile-card-meta">
                      <h2 className="card-heading">
                        <Link to={`/students/${student.id}`}>{student.name}</Link>
                      </h2>
                      <p className="profile-role">{student.year}</p>
                      <p className="profile-batch">{student.department}</p>
                    </div>
                  </div>
                  <p className="card-muted">{student.bio}</p>
                  <div className="tag-list skill-pills-display">
                    {student.skills.map((skill) => (
                      <span key={skill} className="skill-dark-pill">
                        <span className="skill-pill-text">{skill}</span>
                      </span>
                    ))}
                  </div>
                  <ProfileCardLinks person={student} />
                  <div className="card-actions-row">
                    <Link to={`/students/${student.id}`} className="btn btn-primary btn-sm">
                      Open Student Profile
                    </Link>
                    {student.id !== currentUser?.id && (
                      <Link to={`/messages?to=${student.id}`} className="btn btn-outline btn-sm">
                        Message
                      </Link>
                    )}
                    {student.id !== currentUser?.id && (
                      <>
                        {isIncoming ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => {
                              acceptConnectionRequest(student.id);
                              showToast({
                                type: 'success',
                                title: 'Connection accepted',
                                message: `You are now connected with ${student.name}.`,
                              });
                            }}
                          >
                            Accept
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${isConnected
                                ? 'btn-peer-connected'
                                : isPending
                                  ? 'btn-secondary btn-peer-requested'
                                  : 'btn-primary'
                              }`}
                            disabled={isPending}
                            onClick={() => handlePeerClick(student)}
                            aria-label={
                              isConnected
                                ? `Connected with ${student.name}, click to remove`
                                : isPending
                                  ? `Connection request sent to ${student.name}`
                                  : currentUser?.role === 'student'
                                    ? `Add ${student.name} as peer`
                                    : `Connect with ${student.name}`
                            }
                          >
                            {isConnected
                              ? 'Connected'
                              : isPending
                                ? 'Requested'
                                : currentUser?.role === 'student'
                                  ? 'Add Peer'
                                  : 'Connect'}
                          </button>
                        )}
                        {isPending && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleCancelRequest(student)}
                            aria-label={`Cancel request to ${student.name}`}
                          >
                            Cancel
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(pendingRemove)}
        title="Remove connection?"
        message={
          pendingRemove
            ? `Are you sure you want to remove ${pendingRemove.name} from your connections?`
            : ''
        }
        confirmLabel="Remove Connection"
        cancelLabel="Keep Connection"
        variant="danger"
        onConfirm={handleConfirmRemove}
        onCancel={() => setPendingRemove(null)}
      />

      {/* Add Student Profile Modal */}
      {isAddStudentOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-student-title"
        >
          <div className="modal-content card">
            <div className="modal-header">
              <h3 id="modal-add-student-title">Add Student Profile</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsAddStudentOpen(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="modal-form">
              <div className="form-group">
                <label htmlFor="new-student-name" className="form-label">
                  Full Name *
                </label>
                <input
                  id="new-student-name"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Tanvi Deshmukh"
                  value={newStudentForm.name}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, name: e.target.value })
                  }
                />
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="new-student-usn" className="form-label">
                    USN
                  </label>
                  <input
                    id="new-student-usn"
                    type="text"
                    className="form-input"
                    placeholder="e.g. 1IP25CS088"
                    value={newStudentForm.usn}
                    onChange={(e) =>
                      setNewStudentForm({ ...newStudentForm, usn: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-student-year" className="form-label">
                    Academic Year
                  </label>
                  <select
                    id="new-student-year"
                    className="form-select"
                    value={newStudentForm.year}
                    onChange={(e) =>
                      setNewStudentForm({ ...newStudentForm, year: e.target.value })
                    }
                  >
                    <option value="1st Year B.E">1st Year B.E</option>
                    <option value="2nd Year B.E">2nd Year B.E</option>
                    <option value="3rd Year B.E">3rd Year B.E</option>
                    <option value="4th Year B.E">4th Year B.E</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="new-student-dept" className="form-label">
                  Branch / Department ({TOTAL_CAMPUS_BRANCHES} Branches)
                </label>
                <select
                  id="new-student-dept"
                  className="form-select"
                  value={newStudentForm.department}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, department: e.target.value })
                  }
                >
                  {CAMPUS_BRANCHES.map((b) => (
                    <option key={b.code} value={b.name}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="new-student-skills" className="form-label">
                  Skills (comma-separated)
                </label>
                <input
                  id="new-student-skills"
                  type="text"
                  className="form-input"
                  placeholder="e.g. java, spring boot, redis, react"
                  value={newStudentForm.skillsText}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, skillsText: e.target.value })
                  }
                />
              </div>

              <div className="modal-form-row">
                <div className="form-group">
                  <label htmlFor="new-student-linkedin" className="form-label">
                    LinkedIn URL (Optional)
                  </label>
                  <input
                    id="new-student-linkedin"
                    type="text"
                    inputMode="url"
                    className="form-input"
                    placeholder="https://www.linkedin.com/in/username"
                    value={newStudentForm.linkedinUrl}
                    onChange={(e) =>
                      setNewStudentForm({ ...newStudentForm, linkedinUrl: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="new-student-github" className="form-label">
                    GitHub URL (Optional)
                  </label>
                  <input
                    id="new-student-github"
                    type="text"
                    inputMode="url"
                    className="form-input"
                    placeholder="https://github.com/username"
                    value={newStudentForm.githubUrl}
                    onChange={(e) =>
                      setNewStudentForm({ ...newStudentForm, githubUrl: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="new-student-portfolio" className="form-label">
                  Portfolio URL (Optional)
                </label>
                <input
                  id="new-student-portfolio"
                  type="text"
                  inputMode="url"
                  className="form-input"
                  placeholder="https://yourportfolio.dev"
                  value={newStudentForm.portfolioUrl}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, portfolioUrl: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-student-bio" className="form-label">
                  Short Bio
                </label>
                <textarea
                  id="new-student-bio"
                  className="form-textarea"
                  rows={3}
                  placeholder="Tell campus members about your current interests or projects..."
                  value={newStudentForm.bio}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, bio: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsAddStudentOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Student Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
