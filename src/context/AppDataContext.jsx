import { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  createNotificationRecord,
  buildInitialNotificationsForUser,
} from '../utils/notifications';
import {
  normalizeHttpUrl,
  validateLinkedInUrl,
  validateGitHubUrl,
  validatePortfolioUrl,
  validateResumeUrl,
  validateResumeFile,
} from '../utils/professionalLinks';
import {
  CAMPUS_BRANCHES,
  matchesBranch,
  INITIAL_ALUMNI,
  INITIAL_STUDENTS,
  INITIAL_COMMUNITIES,
  INITIAL_COMMUNITY_UPDATES,
  INITIAL_ALUMNI_POSTS,
  INITIAL_PROJECTS,
  INITIAL_QUESTIONS,
  INITIAL_HACKATHONS,
  INITIAL_HACKATHON_APPLICATIONS,
} from '../data/mockData';

export function canViewScopedPost({
  visibility = 'public',
  targetDepartments = [],
  ownerId = '',
  leadEmail = '',
  leadName = '',
  currentUser,
  peers = {},
  students = [],
}) {
  if (!visibility || visibility === 'public') return true;
  if (!currentUser) return false;
  if (currentUser.role === 'coordinator') return true;

  let resolvedOwnerId = ownerId;
  if (!resolvedOwnerId && (leadEmail || leadName)) {
    const matched = (students || []).find(
      (s) =>
        (leadEmail && s.email && s.email.toLowerCase() === leadEmail.toLowerCase()) ||
        (leadName && s.name && s.name.toLowerCase() === leadName.toLowerCase())
    );
    resolvedOwnerId = matched?.id || '';
  }

  if (resolvedOwnerId && currentUser.id === resolvedOwnerId) return true;
  if (
    (leadEmail &&
      currentUser.email &&
      leadEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
    (leadName &&
      currentUser.name &&
      leadName.toLowerCase() === currentUser.name.toLowerCase())
  ) {
    return true;
  }

  if (visibility === 'connections') {
    return Boolean(resolvedOwnerId && peers[resolvedOwnerId] === 'connected');
  }

  if (visibility === 'department') {
    if (!Array.isArray(targetDepartments) || targetDepartments.length === 0) {
      return true;
    }
    return targetDepartments.some((dept) => {
      const branchObj = CAMPUS_BRANCHES.find(
        (b) => b.name === dept || b.code === dept
      );
      return matchesBranch(currentUser.department, branchObj ? branchObj.code : dept);
    });
  }

  return true;
}

export function getVisibilityBadgeLabel(visibility = 'public', targetDepartments = []) {
  if (visibility === 'connections') return '🔒 Connections Only';
  if (visibility === 'department') {
    const shortCodes = (targetDepartments || []).map((dept) => {
      const found = CAMPUS_BRANCHES.find((b) => b.name === dept || b.code === dept);
      return found ? found.code : dept;
    });
    return shortCodes.length > 0
      ? `🏫 Dept: ${shortCodes.join(', ')}`
      : '🏫 Department Specific';
  }
  return '🌐 Public (All Users)';
}

export function isApplicationOwner(app, user) {
  if (!app || !user) return false;
  if (app.submittedById) {
    return app.submittedById === user.id;
  }
  return (
    (Boolean(app.leadEmail) &&
      Boolean(user.email) &&
      app.leadEmail.toLowerCase() === user.email.toLowerCase()) ||
    (Boolean(app.leadName) &&
      Boolean(user.name) &&
      app.leadName.toLowerCase() === user.name.toLowerCase())
  );
}

const AppDataContext = createContext(null);

const INITIAL_PEERS_BY_USER = {
  'stu-kabir-sharma': {
    'stu-devansh-verma': 'connected',
    'alm-aarav-mehta': 'connected',
  },
  'alm-aarav-mehta': {
    'stu-kabir-sharma': 'connected',
  },
  'coord-dr-kavita-rao': {
    'stu-kabir-sharma': 'connected',
  },
};

const INITIAL_MESSAGES_BY_THREAD = {
  'alm-aarav-mehta__stu-kabir-sharma': [
    {
      id: 'msg-101',
      senderId: 'stu-kabir-sharma',
      senderName: 'Kabir Sharma',
      senderRole: 'student',
      text: 'Hi Aarav! I am working on our campus transit API and wanted your advice on structuring WebSocket updates cleanly.',
      createdAt: '2026-11-26 17:40',
    },
    {
      id: 'msg-102',
      senderId: 'alm-aarav-mehta',
      senderName: 'Aarav Mehta',
      senderRole: 'alumni',
      text: 'Hey Kabir! Happy to help. Keep your WebSocket fan-out decoupled from DB writes using a lightweight pub/sub channel—let me know when you want a quick architecture review.',
      createdAt: '2026-11-26 18:05',
    },
  ],
};

const DEFAULT_MEMBER_PROFILES = {
  student: {
    id: 'stu-kabir-sharma',
    name: 'Kabir Sharma',
    email: 'kabir.sharma@vistara.edu.in',
    role: 'student',
    roleLabel: 'Student',
    usn: '1IP22CS042',
    department: 'Computer Science & Engineering',
    yearOrBatch: '4th Year B.E',
    githubUrl: 'https://github.com/kabir-sharma-dev',
    linkedinUrl: 'https://www.linkedin.com/in/kabir-sharma-biet',
    resumeUrl: '',
    resumeName: '',
    resumeSize: 0,
    portfolioUrl: 'https://kabirsharma.dev',
    skills: ['React', 'Node.js', 'WebSockets', 'Docker'],
    interests: ['Developer Tooling', 'Campus Transit Systems', 'Hackathons'],
    lookingForTeam: true,
    preferredTrack: 'Campus Sustainability',
    teammateDeadline: '2026-12-31',
    teammateNote: 'Looking for a frontend/UI or embedded hardware teammate for upcoming campus buildathons.',
    teammateVisibility: 'public',
    teammateDepartments: [],
    bio: 'Building real-time campus shuttle telemetry and organizing weekly peer code reviews for first-year students.',
    certificates: [
      {
        id: 'cert-1',
        title: 'AWS Certified Solutions Architect - Associate',
        issuer: 'Amazon Web Services',
        url: 'https://aws.amazon.com/verification/1IP22CS042-AWS',
        issueDate: 'October 2026',
      },
      {
        id: 'cert-2',
        title: 'Meta Frontend Developer Professional Certificate',
        issuer: 'Coursera / Meta',
        url: 'https://coursera.org/verify/META-KABIR-2026',
        issueDate: 'July 2026',
      },
    ],
    experiences: [
      {
        id: 'exp-1',
        role: 'Backend Engineering Intern',
        company: 'BIET Transit Labs',
        duration: 'June 2026 - August 2026',
        description: 'Engineered real-time GPS ingest service for 20+ campus electric shuttles using Node.js and Redis, cutting dispatch delay by 40%.',
      },
      {
        id: 'exp-2',
        role: 'Technical Lead & Open Source Mentor',
        company: 'Campus Systems & Cloud Guild',
        duration: 'August 2025 - Present',
        description: 'Conduct weekly peer code reviews and mentor 40+ first-year students on containerization, WebSockets, and Git workflows.',
      },
    ],
    updatedAt: '2026-11-18',
  },
  alumni: {
    id: 'alm-aarav-mehta',
    name: 'Aarav Mehta',
    email: 'aarav.mehta@vistara.edu.in',
    role: 'alumni',
    roleLabel: 'Alumni Mentor',
    jobRole: 'Senior Backend Engineer',
    company: 'Razorpay',
    location: 'Bengaluru, Karnataka',
    avatar: '/images/avatar-1.webp',
    usn: '1IP16CS014',
    department: 'Computer Science & Engineering',
    yearOrBatch: 'Class of 2020',
    graduationYear: '2020',
    linkedinUrl: 'https://www.linkedin.com/in/aarav-mehta-vistara',
    githubUrl: 'https://github.com/aarav-mehta-vistara',
    portfolioUrl: 'https://aaravmehta.dev',
    skills: ['Distributed Systems', 'Go', 'PostgreSQL', 'Kubernetes'],
    mentorshipTopics: ['System Design Reviews', 'Backend Internships', 'Open Source Maintainer Prep'],
    bio: 'Designs high-throughput payment settlement pipelines and mentors final-year undergraduates on system design interviews.',
    updatedAt: '2026-11-18',
  },
};

export function AppDataProvider({ children }) {
  const [currentUser, setCurrentUser] = useLocalStorage('vistara-current-user', null);
  const [alumni, setAlumni] = useLocalStorage('vistara-alumni-v1', INITIAL_ALUMNI);
  const [students, setStudents] = useLocalStorage('vistara-students-v1', INITIAL_STUDENTS);
  const [communities, setCommunities] = useState(INITIAL_COMMUNITIES);
  const [communityUpdates, setCommunityUpdates] = useState(INITIAL_COMMUNITY_UPDATES);
  const [alumniPosts, setAlumniPosts] = useLocalStorage('vistara-alumni-posts', INITIAL_ALUMNI_POSTS);
  const [projects, setProjects] = useLocalStorage('vistara-projects-v1', INITIAL_PROJECTS);
  const [questions, setQuestions] = useState(INITIAL_QUESTIONS);
  const [hackathons] = useState(INITIAL_HACKATHONS);
  const [applications, setApplications] = useState(INITIAL_HACKATHON_APPLICATIONS);
  const [peersByUser, setPeersByUser] = useLocalStorage('vistara-peers-by-user', INITIAL_PEERS_BY_USER);
  const [messagesByThread, setMessagesByThread] = useLocalStorage(
    'vistara-messages-by-thread',
    INITIAL_MESSAGES_BY_THREAD
  );
  const [notificationsByUser, setNotificationsByUser] = useLocalStorage(
    'vistara-notifications-by-user-v1',
    {}
  );

  const communitiesRef = useRef(communities);
  communitiesRef.current = communities;
  const communityUpdatesRef = useRef(communityUpdates);
  communityUpdatesRef.current = communityUpdates;
  const hackathonsRef = useRef(hackathons);
  hackathonsRef.current = hackathons;
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const alumniRef = useRef(alumni);
  alumniRef.current = alumni;
  const projectsRef = useRef(projects);
  projectsRef.current = projects;
  const alumniPostsRef = useRef(alumniPosts);
  alumniPostsRef.current = alumniPosts;
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const peersByUserRef = useRef(peersByUser);
  peersByUserRef.current = peersByUser;
  const messagesByThreadRef = useRef(messagesByThread);
  messagesByThreadRef.current = messagesByThread;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const findMemberProfile = useCallback((memberId, memberName = '') => {
    const all = [...(alumniRef.current || []), ...(studentsRef.current || [])];
    return all.find(
      (m) =>
        (memberId && m.id === memberId) ||
        (memberName && m.name && m.name.toLowerCase() === memberName.toLowerCase())
    );
  }, []);

  const ensureUserNotificationList = useCallback((map, userId) => {
    if (!userId) return [];
    if (Array.isArray(map?.[userId])) return map[userId];
    const member = findMemberProfile(userId);
    if (!member) return [];
    const roleHint = member.graduationYear !== undefined || member.company !== undefined ? 'alumni' : 'student';
    return buildInitialNotificationsForUser(
      { ...member, role: member.role === 'student' || member.role === 'alumni' ? member.role : roleHint },
      {
        alumni: alumniRef.current || [],
        students: studentsRef.current || [],
        alumniPosts: alumniPostsRef.current || [],
        projects: projectsRef.current || [],
        hackathons: hackathonsRef.current || [],
        communityUpdates: communityUpdatesRef.current || [],
        peersByUser: peersByUserRef.current || {},
        messagesByThread: messagesByThreadRef.current || {},
      }
    );
  }, [findMemberProfile]);

  useEffect(() => {
    if (!currentUser?.id) return;
    setNotificationsByUser((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {};
      if (Array.isArray(safePrev[currentUser.id])) return prev;
      return {
        ...safePrev,
        [currentUser.id]: buildInitialNotificationsForUser(currentUser, {
          alumni: alumniRef.current || [],
          students: studentsRef.current || [],
          alumniPosts: alumniPostsRef.current || [],
          projects: projectsRef.current || [],
          hackathons: hackathonsRef.current || [],
          communityUpdates: communityUpdatesRef.current || [],
          peersByUser: peersByUserRef.current || {},
          messagesByThread: messagesByThreadRef.current || {},
        }),
      };
    });
  }, [currentUser, setNotificationsByUser]);

  const appendNotifications = useCallback(
    (recipientIds, payload) => {
      const ids = Array.from(
        new Set((Array.isArray(recipientIds) ? recipientIds : [recipientIds]).filter(Boolean))
      ).filter((id) => id !== 'guest' && id !== currentUserRef.current?.id);
      if (ids.length === 0) return;

      const actor = currentUserRef.current;
      const record = createNotificationRecord({
        actorId: actor?.id || '',
        actorName: actor?.name || payload.actorName || 'Vistara Member',
        actorRole: actor?.roleLabel || payload.actorRole || '',
        actorAvatar: actor?.avatar || payload.actorAvatar || '',
        ...payload,
        read: false,
      });

      setNotificationsByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? { ...prev } : {};
        ids.forEach((uid) => {
          const existing = ensureUserNotificationList(safePrev, uid);
          safePrev[uid] = [record, ...existing];
        });
        return safePrev;
      });
    },
    [ensureUserNotificationList, setNotificationsByUser]
  );

  const loginAsRole = useCallback(
    (roleKey, customEmail) => {
      const safeRole = roleKey === 'alumni' ? 'alumni' : 'student';
      const preset = DEFAULT_MEMBER_PROFILES[safeRole] || DEFAULT_MEMBER_PROFILES.student;
      const persistedRecord =
        safeRole === 'student'
          ? (studentsRef.current || []).find((s) => s.id === preset.id)
          : (alumniRef.current || []).find((a) => a.id === preset.id);

      const merged = {
        ...preset,
        ...(persistedRecord || {}),
        role: preset.role,
        roleLabel: preset.roleLabel,
        jobRole:
          safeRole === 'alumni'
            ? persistedRecord?.jobRole || persistedRecord?.role || preset.jobRole
            : '',
        yearOrBatch:
          persistedRecord?.yearOrBatch ||
          persistedRecord?.year ||
          (persistedRecord?.graduationYear
            ? `Class of ${persistedRecord.graduationYear}`
            : preset.yearOrBatch),
        email: customEmail
          ? customEmail.trim()
          : persistedRecord?.email || preset.email,
      };
      setCurrentUser(merged);
      return merged;
    },
    [setCurrentUser]
  );

  const registerUser = useCallback(
    (payload) => {
      const roleKey = payload.role === 'alumni' ? 'alumni' : 'student';
      const newUser = {
        id: `usr-${Date.now()}`,
        name: payload.name.trim(),
        email: payload.email.trim(),
        role: roleKey,
        roleLabel: roleKey === 'alumni' ? 'Alumni Mentor' : 'Student',
        jobRole: roleKey === 'alumni' ? 'Alumni Mentor' : '',
        company: roleKey === 'alumni' ? 'Alumni Network' : '',
        location: roleKey === 'alumni' ? 'India' : '',
        usn: payload.usn ? payload.usn.trim().toUpperCase() : '',
        department: payload.department,
        yearOrBatch: payload.graduationYear,
        year: payload.graduationYear || '1st Year B.E',
        graduationYear: payload.graduationYear || '2024',
        avatar: roleKey === 'alumni' ? '/images/avatar-1.webp' : '/images/avatar-5.webp',
        githubUrl: 'https://github.com/vistara',
        linkedinUrl: '',
        resumeUrl: '',
        resumeName: '',
        resumeSize: 0,
        portfolioUrl: '',
        skills: ['Campus Member'],
        interests: roleKey === 'student' ? ['Software Engineering'] : [],
        mentorshipTopics: roleKey === 'alumni' ? ['Career Guidance'] : [],
        lookingForTeam: roleKey === 'student',
        preferredTrack: 'Campus Sustainability',
        teammateDeadline: roleKey === 'student' ? '2026-12-31' : '',
        teammateNote: '',
        teammateVisibility: 'public',
        teammateDepartments: [],
        bio: 'New Vistara community member.',
        utm: payload.utm,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setCurrentUser(newUser);
      if (roleKey === 'student') {
        setStudents((prev) => [newUser, ...prev]);
      } else {
        setAlumni((prev) => [
          {
            ...newUser,
            role: newUser.jobRole,
          },
          ...prev,
        ]);
      }
      return newUser;
    },
    [setCurrentUser, setStudents, setAlumni]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, [setCurrentUser]);

  const updateCurrentUserProfile = useCallback(
    (updates) => {
      const prev = currentUserRef.current;
      if (!prev) return null;

      const normalizedUpdates = {
        ...updates,
        ...(updates.linkedinUrl !== undefined
          ? { linkedinUrl: normalizeHttpUrl(updates.linkedinUrl) }
          : {}),
        ...(updates.githubUrl !== undefined
          ? { githubUrl: normalizeHttpUrl(updates.githubUrl) }
          : {}),
        ...(updates.portfolioUrl !== undefined
          ? { portfolioUrl: normalizeHttpUrl(updates.portfolioUrl) }
          : {}),
      };

      const updated = {
        ...prev,
        ...normalizedUpdates,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      setCurrentUser(updated);

      if (prev.role === 'student') {
        setStudents((sList) =>
          sList.map((s) =>
            s.id === prev.id
              ? {
                  ...s,
                  ...updated,
                  year: updated.yearOrBatch || updated.year || s.year,
                }
              : s
          )
        );
      }

      if (prev.role === 'alumni') {
        setAlumni((aList) =>
          aList.map((a) =>
            a.id === prev.id
              ? {
                  ...a,
                  ...updated,
                  role: updates.jobRole || a.role,
                  company: updates.company || a.company,
                  graduationYear: updates.graduationYear || a.graduationYear,
                }
              : a
          )
        );
      }

      return updated;
    },
    [setCurrentUser, setStudents, setAlumni]
  );

  const uploadStudentResume = useCallback((studentId, file, onProgress) => {
    return new Promise((resolve, reject) => {
      const activeUser = currentUserRef.current;
      if (!activeUser || activeUser.role === 'alumni' || activeUser.id !== studentId) {
        reject(new Error('Unauthorized: only the logged-in student owner can upload a resume.'));
        return;
      }

      const fileError = validateResumeFile(file);
      if (fileError) {
        reject(new Error(fileError));
        return;
      }

      if (onProgress) onProgress(10);

      const reader = new FileReader();
      let progressTimer = null;

      reader.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.min(85, Math.max(15, Math.round((event.loaded / event.total) * 85)));
          onProgress(pct);
        }
      };

      reader.onerror = () => {
        if (progressTimer) window.clearInterval(progressTimer);
        reject(new Error('Resume upload failed while reading the file. Please try again.'));
      };

      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== 'string' || !result.startsWith('data:')) {
          reject(new Error('Resume upload failed: invalid file encoding.'));
          return;
        }
        let step = 85;
        if (onProgress) onProgress(step);
        progressTimer = window.setInterval(() => {
          step = Math.min(100, step + 15);
          if (onProgress) onProgress(step);
          if (step >= 100) {
            window.clearInterval(progressTimer);
            resolve({
              resumeUrl: result,
              resumeName: file.name,
              resumeSize: file.size,
            });
          }
        }, 120);
      };

      reader.readAsDataURL(file);
    });
  }, []);

  const updateStudentProfessionalLinks = useCallback(
    (memberId, payload) => {
      return new Promise((resolve, reject) => {
        window.setTimeout(() => {
          const activeUser = currentUserRef.current;
          if (!activeUser) {
            reject(new Error('Sign in required to update Professional Links.'));
            return;
          }
          if (activeUser.id !== memberId) {
            reject(
              new Error('Forbidden: only the logged-in profile owner can modify Professional Links.')
            );
            return;
          }

          const isAlumniAccount = activeUser.role === 'alumni';
          const nextLinkedin = normalizeHttpUrl(payload?.linkedinUrl);
          const nextGithub =
            payload?.githubUrl !== undefined
              ? normalizeHttpUrl(payload.githubUrl)
              : normalizeHttpUrl(activeUser.githubUrl);
          const nextPortfolio = normalizeHttpUrl(payload?.portfolioUrl);
          const rawResumeUrl = (payload?.resumeUrl || '').trim();
          const nextResumeUrl = isAlumniAccount
            ? (activeUser.resumeUrl || '').trim()
            : rawResumeUrl && !rawResumeUrl.startsWith('data:') && !rawResumeUrl.startsWith('blob:')
            ? normalizeHttpUrl(rawResumeUrl)
            : rawResumeUrl;
          const nextResumeName = isAlumniAccount
            ? activeUser.resumeName || ''
            : nextResumeUrl
            ? (payload?.resumeName || 'Resume').trim()
            : '';
          const nextResumeSize = isAlumniAccount
            ? Number(activeUser.resumeSize || 0)
            : nextResumeUrl
            ? Number(payload?.resumeSize || 0)
            : 0;

          const linkedinError = validateLinkedInUrl(nextLinkedin);
          if (linkedinError) {
            reject(new Error(linkedinError));
            return;
          }

          const githubError = validateGitHubUrl(nextGithub);
          if (githubError) {
            reject(new Error(githubError));
            return;
          }

          const portfolioError = validatePortfolioUrl(nextPortfolio);
          if (portfolioError) {
            reject(new Error(portfolioError));
            return;
          }

          if (
            !isAlumniAccount &&
            nextResumeUrl &&
            !/^(https?:\/\/|data:application\/|blob:)/i.test(nextResumeUrl)
          ) {
            reject(new Error('Invalid resume file or URL format.'));
            return;
          }

          if (!isAlumniAccount && nextResumeUrl && /^https?:\/\//i.test(nextResumeUrl)) {
            const resumeUrlError = validateResumeUrl(nextResumeUrl);
            if (resumeUrlError) {
              reject(new Error(resumeUrlError));
              return;
            }
          }

          const updatedFields = {
            linkedinUrl: nextLinkedin,
            githubUrl: nextGithub,
            portfolioUrl: nextPortfolio,
            ...(isAlumniAccount
              ? {}
              : {
                  resumeUrl: nextResumeUrl,
                  resumeName: nextResumeName,
                  resumeSize: nextResumeSize,
                }),
            updatedAt: new Date().toISOString().slice(0, 10),
          };

          const nextCurrentUser = { ...activeUser, ...updatedFields };

          if (isAlumniAccount) {
            const nextAlumni = (alumniRef.current || []).map((a) =>
              a.id === memberId ? { ...a, ...updatedFields } : a
            );
            try {
              window.localStorage.setItem('vistara-current-user', JSON.stringify(nextCurrentUser));
              window.localStorage.setItem('vistara-alumni-v1', JSON.stringify(nextAlumni));
            } catch {
              reject(
                new Error(
                  'Failed to save changes: browser storage quota exceeded.'
                )
              );
              return;
            }
            setCurrentUser(nextCurrentUser);
            setAlumni(nextAlumni);
            resolve(updatedFields);
            return;
          }

          const nextStudents = (studentsRef.current || []).map((s) =>
            s.id === memberId ? { ...s, ...updatedFields } : s
          );

          try {
            window.localStorage.setItem('vistara-current-user', JSON.stringify(nextCurrentUser));
            window.localStorage.setItem('vistara-students-v1', JSON.stringify(nextStudents));
          } catch {
            reject(
              new Error(
                'Failed to save changes: browser storage quota exceeded. Please try a smaller resume file.'
              )
            );
            return;
          }

          setCurrentUser(nextCurrentUser);
          setStudents(nextStudents);
          resolve(updatedFields);
        }, 220);
      });
    },
    [setCurrentUser, setStudents, setAlumni]
  );

  const toggleTeammateStatus = useCallback((studentId) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, lookingForTeam: !s.lookingForTeam } : s
      )
    );
    setCurrentUser((prev) => {
      if (prev && prev.id === studentId) {
        return { ...prev, lookingForTeam: !prev.lookingForTeam };
      }
      return prev;
    });
  }, [setCurrentUser, setStudents]);

  const joinCommunity = useCallback((communityId) => {
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === communityId && !c.joined
          ? { ...c, joined: true, membersCount: c.membersCount + 1 }
          : c
      )
    );
  }, []);

  const leaveCommunity = useCallback((communityId) => {
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === communityId && c.joined
          ? { ...c, joined: false, membersCount: Math.max(0, c.membersCount - 1) }
          : c
      )
    );
  }, []);

  const fetchRecordById = useCallback((listRef, id, delayMs = 280) => {
    return new Promise((resolve, reject) => {
      window.setTimeout(() => {
        try {
          if (!id || typeof id !== 'string') {
            resolve(null);
            return;
          }
          const match = (listRef.current || []).find((item) => item.id === id) || null;
          resolve(match);
        } catch (err) {
          reject(err);
        }
      }, delayMs);
    });
  }, []);

  const fetchCommunityById = useCallback(
    (communityId) => fetchRecordById(communitiesRef, communityId),
    [fetchRecordById]
  );

  const fetchHackathonById = useCallback(
    (hackathonId) => fetchRecordById(hackathonsRef, hackathonId),
    [fetchRecordById]
  );

  const addCommunityUpdate = useCallback(
    (updateInput) => {
      const newUpdate = {
        id: `cupd-${Date.now()}`,
        communityId: updateInput.communityId || 'general',
        communityName: updateInput.communityName || 'Campus Community',
        category: updateInput.category || 'General',
        author: currentUser ? currentUser.name : 'Campus Member',
        authorRole: currentUser ? currentUser.roleLabel : 'Student',
        title: updateInput.title.trim(),
        content: updateInput.content.trim(),
        schedule: updateInput.schedule || 'Upcoming',
        createdAt: new Date().toISOString().slice(0, 10),
        likesCount: 0,
        commentsCount: 0,
      };
      setCommunityUpdates((prev) => [newUpdate, ...prev]);
      const studentTargets = (studentsRef.current || []).map((s) => s.id);
      appendNotifications(studentTargets, {
        type: 'announcement',
        title: `${newUpdate.communityName}: ${newUpdate.title}`,
        description: newUpdate.content,
        targetUrl: `/communities/${newUpdate.communityId}`,
      });
      return newUpdate;
    },
    [currentUser, appendNotifications]
  );

  const likeCommunityUpdate = useCallback((updateId) => {
    setCommunityUpdates((prev) =>
      prev.map((item) =>
        item.id === updateId ? { ...item, likesCount: item.likesCount + 1 } : item
      )
    );
  }, []);

  const addStudent = useCallback((studentInput) => {
    const newStudent = {
      id: `stu-${Date.now()}`,
      name: studentInput.name.trim(),
      email: studentInput.email ? studentInput.email.trim() : `${studentInput.name.toLowerCase().replace(/\s+/g, '.')}@vistara.edu.in`,
      role: 'student',
      roleLabel: 'Student',
      year: studentInput.year || '1st Year B.E',
      department: studentInput.department || 'Computer Science & Engineering',
      usn: studentInput.usn ? studentInput.usn.trim().toUpperCase() : `1IP26CS${Math.floor(100 + Math.random() * 900)}`,
      avatar: studentInput.avatar || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80`,
      skills: Array.isArray(studentInput.skills) ? studentInput.skills : (studentInput.skillsText ? studentInput.skillsText.split(',').map((s) => s.trim()).filter(Boolean) : ['Java', 'Spring Boot']),
      interests: studentInput.interests || ['Software Engineering', 'Open Source'],
      linkedinUrl: normalizeHttpUrl(studentInput.linkedinUrl),
      githubUrl: normalizeHttpUrl(studentInput.githubUrl),
      portfolioUrl: normalizeHttpUrl(studentInput.portfolioUrl),
      lookingForTeam: studentInput.lookingForTeam ?? true,
      preferredTrack: studentInput.preferredTrack || 'Campus Sustainability',
      teammateDeadline: studentInput.teammateDeadline || '2026-12-31',
      teammateNote: studentInput.teammateNote || '',
      teammateVisibility: studentInput.teammateVisibility || 'public',
      teammateDepartments: Array.isArray(studentInput.teammateDepartments)
        ? studentInput.teammateDepartments
        : [],
      bio: studentInput.bio ? studentInput.bio.trim() : 'Enthusiastic engineering student eager to collaborate on projects.',
      certificates: studentInput.certificates || [],
      experiences: studentInput.experiences || [],
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setStudents((prev) => [newStudent, ...prev]);
    return newStudent;
  }, []);

  const addAlumni = useCallback((alumniInput) => {
    const newAlumni = {
      id: `alm-${Date.now()}`,
      name: alumniInput.name.trim(),
      email: alumniInput.email ? alumniInput.email.trim() : `${alumniInput.name.toLowerCase().replace(/\s+/g, '.')}@alumni.vistara.edu.in`,
      role: alumniInput.jobRole || alumniInput.role || 'Senior Software Engineer',
      company: alumniInput.company || 'Tech Systems',
      graduationYear: alumniInput.graduationYear || '2023',
      department: alumniInput.department || 'Computer Science & Engineering',
      location: alumniInput.location || 'Bengaluru, India',
      avatar: alumniInput.avatar || `https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80`,
      skills: Array.isArray(alumniInput.skills) ? alumniInput.skills : (alumniInput.skillsText ? alumniInput.skillsText.split(',').map((s) => s.trim()).filter(Boolean) : ['Java', 'Spring Boot', 'Redis']),
      mentorshipTopics: alumniInput.mentorshipTopics || ['System Design', 'Interview Preparation', 'Career Guidance'],
      linkedinUrl: normalizeHttpUrl(alumniInput.linkedinUrl),
      githubUrl: normalizeHttpUrl(alumniInput.githubUrl),
      portfolioUrl: normalizeHttpUrl(alumniInput.portfolioUrl),
      bio: alumniInput.bio ? alumniInput.bio.trim() : 'Alumni mentor happy to guide students with career planning and interview prep.',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setAlumni((prev) => [newAlumni, ...prev]);
    return newAlumni;
  }, []);

  const addAlumniPost = useCallback(
    (postInput) => {
      const newPost = {
        id: `apost-${Date.now()}`,
        authorId: currentUser ? currentUser.id : 'alm-aarav-mehta',
        author: currentUser ? currentUser.name : 'Aarav Mehta',
        authorRole: currentUser?.jobRole
          ? `${currentUser.jobRole} at ${currentUser.company || 'Alumni Network'}`
          : 'Alumni Mentor',
        authorAvatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
        title: postInput.title.trim(),
        content: postInput.content.trim(),
        category: postInput.category || 'Mentorship',
        tags: Array.isArray(postInput.tags)
          ? Array.from(new Set(postInput.tags.map((t) => String(t).trim()).filter(Boolean)))
          : String(postInput.tags || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
        linkUrl: postInput.linkUrl ? postInput.linkUrl.trim() : '',
        schedule: postInput.schedule ? postInput.schedule.trim() : '',
        photoUrl: postInput.photoUrl ? postInput.photoUrl.trim() : '',
        videoUrl: postInput.videoUrl ? postInput.videoUrl.trim() : '',
        fileAttachment: postInput.fileAttachment || null,
        mediaAttachments: postInput.mediaAttachments || [],
        createdAt: new Date().toISOString().slice(0, 10),
        likesCount: 0,
        likedBy: [],
        commentsCount: 0,
        comments: [],
      };
      setAlumniPosts((prev) => [newPost, ...prev]);
      const tagsLower = (newPost.tags || []).map((t) => t.toLowerCase());
      const isOpportunity =
        tagsLower.some((t) => t.includes('intern') || t.includes('job') || t.includes('referral')) ||
        (newPost.category || '').toLowerCase().includes('hiring');
      const studentTargets = (studentsRef.current || []).map((s) => s.id);
      appendNotifications(studentTargets, {
        type: isOpportunity ? 'opportunity' : 'announcement',
        title: isOpportunity ? `New Opportunity: ${newPost.title}` : `Announcement: ${newPost.title}`,
        description: `${newPost.author} shared: ${newPost.content}`,
        targetUrl: '/',
      });
      return newPost;
    },
    [currentUser, setAlumniPosts, appendNotifications]
  );

  const toggleItemLike = (item, actorId) => {
    const likedBy = Array.isArray(item.likedBy) ? item.likedBy : [];
    const alreadyLiked = likedBy.includes(actorId);
    const nextLikedBy = alreadyLiked
      ? likedBy.filter((id) => id !== actorId)
      : [...likedBy, actorId];
    const baseCount = Number(item.likesCount || 0);
    const nextCount = alreadyLiked ? Math.max(0, baseCount - 1) : baseCount + 1;
    return {
      ...item,
      likedBy: nextLikedBy,
      likesCount: nextCount,
    };
  };

  const likeAlumniPost = useCallback(
    (postId) => {
      const actorId = currentUser?.id || 'guest';
      const targetPost = (alumniPostsRef.current || []).find((p) => p.id === postId);
      const wasLiked = Boolean(
        targetPost && Array.isArray(targetPost.likedBy) && targetPost.likedBy.includes(actorId)
      );
      setAlumniPosts((prev) =>
        prev.map((post) => (post.id === postId ? toggleItemLike(post, actorId) : post))
      );
      if (!wasLiked && targetPost?.authorId && targetPost.authorId !== actorId) {
        appendNotifications(targetPost.authorId, {
          type: 'engagement',
          title: 'New like on your post',
          description: `${currentUser?.name || 'A campus member'} liked "${targetPost.title}".`,
          targetUrl: '/',
        });
      }
    },
    [currentUser?.id, currentUser?.name, setAlumniPosts, appendNotifications]
  );

  const addAlumniPostComment = useCallback(
    (postId, commentText) => {
      const trimmed = String(commentText || '').trim();
      if (!postId || !trimmed) return null;
      const targetPost = (alumniPostsRef.current || []).find((p) => p.id === postId);
      const newComment = {
        id: `acmt-${Date.now()}`,
        authorId: currentUser?.id || 'guest',
        author: currentUser?.name || 'Campus Member',
        authorRole: currentUser?.roleLabel || 'Student',
        authorAvatar: currentUser?.avatar || '/images/avatar-5.webp',
        text: trimmed,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setAlumniPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const existingComments = Array.isArray(post.comments) ? post.comments : [];
          const nextComments = [...existingComments, newComment];
          return {
            ...post,
            comments: nextComments,
            commentsCount: nextComments.length,
          };
        })
      );
      if (targetPost?.authorId && targetPost.authorId !== currentUser?.id) {
        appendNotifications(targetPost.authorId, {
          type: 'engagement',
          title: `New comment on "${targetPost.title}"`,
          description: `${newComment.author}: ${trimmed}`,
          targetUrl: '/',
        });
      }
      return newComment;
    },
    [currentUser, setAlumniPosts, appendNotifications]
  );

  const deleteAlumniPostComment = useCallback(
    (postId, commentId) => {
      if (!postId || !commentId) return;
      setAlumniPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          const existingComments = Array.isArray(post.comments) ? post.comments : [];
          const target = existingComments.find((c) => c.id === commentId);
          if (
            target &&
            currentUser &&
            target.authorId !== currentUser.id &&
            post.authorId !== currentUser.id
          ) {
            return post;
          }
          const nextComments = existingComments.filter((c) => c.id !== commentId);
          return {
            ...post,
            comments: nextComments,
            commentsCount: nextComments.length,
          };
        })
      );
    },
    [currentUser, setAlumniPosts]
  );

  const addProject = useCallback(
    (projectInput) => {
      const newProject = {
        id: `proj-${Date.now()}`,
        title: projectInput.title.trim(),
        domain: projectInput.domain.trim(),
        thumbnail: projectInput.thumbnail || null,
        videoUrl: projectInput.videoUrl ? String(projectInput.videoUrl).trim() : '',
        summary: projectInput.summary.trim(),
        description: projectInput.description.trim(),
        techStack: projectInput.techStack
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        team: [currentUser ? currentUser.name : 'Campus Contributor'],
        githubUrl: projectInput.githubUrl.trim(),
        deploymentUrl: projectInput.deploymentUrl.trim(),
        ownerId: currentUser ? currentUser.id : 'guest',
        likesCount: 0,
        likedBy: [],
        alumniSupport: Array.isArray(projectInput.alumniSupport)
          ? projectInput.alumniSupport
          : [],
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setProjects((prev) => [newProject, ...prev]);
      const creditedAlumniIds = (newProject.alumniSupport || [])
        .map((s) => s.id)
        .filter(Boolean);
      if (creditedAlumniIds.length > 0) {
        appendNotifications(creditedAlumniIds, {
          type: 'project_interaction',
          title: `Credited on "${newProject.title}"`,
          description: `${currentUser?.name || 'A student'} published "${newProject.title}" with your alumni support attribution.`,
          targetUrl: `/projects/${newProject.id}`,
        });
      }
      return newProject;
    },
    [currentUser, appendNotifications]
  );

  const likeProject = useCallback(
    (projectId) => {
      const actorId = currentUser?.id || 'guest';
      const targetProj = (projectsRef.current || []).find((p) => p.id === projectId);
      const wasLiked = Boolean(
        targetProj && Array.isArray(targetProj.likedBy) && targetProj.likedBy.includes(actorId)
      );
      setProjects((prev) =>
        prev.map((project) => (project.id === projectId ? toggleItemLike(project, actorId) : project))
      );
      if (!wasLiked && targetProj?.ownerId && targetProj.ownerId !== actorId) {
        appendNotifications(targetProj.ownerId, {
          type: 'engagement',
          title: `New like on "${targetProj.title}"`,
          description: `${currentUser?.name || 'A campus member'} liked your project.`,
          targetUrl: `/projects/${targetProj.id}`,
        });
      }
    },
    [currentUser?.id, currentUser?.name, setProjects, appendNotifications]
  );

  const joinProjectAsAlumni = useCallback(
    (projectId, roleType = 'Mentored by') => {
      const activeUser = currentUserRef.current;
      if (!activeUser || activeUser.role !== 'alumni' || !projectId) return null;
      const targetProj = (projectsRef.current || []).find((p) => p.id === projectId);
      const allowedRoles = ['Mentored by', 'Guided by', 'Funded by'];
      const safeRole = allowedRoles.includes(roleType) ? roleType : 'Mentored by';
      const entry = {
        id: activeUser.id,
        name: activeUser.name,
        roleType: safeRole,
        company: activeUser.company || '',
        jobRole: activeUser.jobRole || '',
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          const existing = Array.isArray(project.alumniSupport) ? project.alumniSupport : [];
          const filtered = existing.filter((item) => item.id !== activeUser.id);
          return {
            ...project,
            alumniSupport: [...filtered, entry],
          };
        })
      );
      if (targetProj?.ownerId && targetProj.ownerId !== activeUser.id) {
        appendNotifications(targetProj.ownerId, {
          type: 'project_interaction',
          title: `${safeRole} ${activeUser.name}`,
          description: `${activeUser.name} joined your project "${targetProj.title}" (${safeRole}).`,
          targetUrl: `/projects/${targetProj.id}`,
        });
      }
      return entry;
    },
    [setProjects, appendNotifications]
  );

  const leaveProjectAsAlumni = useCallback(
    (projectId) => {
      const activeUser = currentUserRef.current;
      if (!activeUser || activeUser.role !== 'alumni' || !projectId) return;
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          const existing = Array.isArray(project.alumniSupport) ? project.alumniSupport : [];
          return {
            ...project,
            alumniSupport: existing.filter((item) => item.id !== activeUser.id),
          };
        })
      );
    },
    [setProjects]
  );

  const updateProject = useCallback(
    (projectId, projectInput) => {
      const activeUser = currentUserRef.current;
      let updatedProject = null;
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          if (project.ownerId && (!activeUser || project.ownerId !== activeUser.id)) {
            return project;
          }
          const techList = Array.isArray(projectInput.techStack)
            ? projectInput.techStack
            : String(projectInput.techStack || '')
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean);
          updatedProject = {
            ...project,
            title: String(projectInput.title || '').trim(),
            domain: String(projectInput.domain || '').trim(),
            thumbnail: projectInput.thumbnail || null,
            videoUrl: projectInput.videoUrl ? String(projectInput.videoUrl).trim() : '',
            summary: String(projectInput.summary || '').trim(),
            description: String(projectInput.description || '').trim(),
            techStack: techList,
            githubUrl: String(projectInput.githubUrl || '').trim(),
            deploymentUrl: String(projectInput.deploymentUrl || '').trim(),
            alumniSupport: Array.isArray(projectInput.alumniSupport)
              ? projectInput.alumniSupport
              : Array.isArray(project.alumniSupport)
              ? project.alumniSupport
              : [],
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          return updatedProject;
        })
      );
      return updatedProject;
    },
    [setProjects]
  );

  const deleteProject = useCallback(
    (projectId) => {
      setProjects((prev) => {
        const target = prev.find((p) => p.id === projectId);
        if (target && target.ownerId && currentUser && target.ownerId !== currentUser.id) {
          return prev;
        }
        return prev.filter((p) => p.id !== projectId);
      });
    },
    [currentUser]
  );

  const addQuestion = useCallback(
    (questionInput) => {
      if (currentUser?.role === 'alumni') {
        return null;
      }
      const newQuestion = {
        id: `q-${Date.now()}`,
        title: questionInput.title.trim(),
        body: questionInput.body.trim(),
        tag: questionInput.tag,
        author: currentUser ? currentUser.name : 'Campus Visitor',
        authorRole: currentUser ? currentUser.roleLabel : 'Guest',
        createdAt: new Date().toISOString().slice(0, 10),
        upvotes: 1,
        answers: [],
      };
      setQuestions((prev) => [newQuestion, ...prev]);
      const alumniIds = (alumniRef.current || []).map((a) => a.id);
      appendNotifications(alumniIds, {
        type: 'engagement',
        title: `New Q&A Question (${newQuestion.tag})`,
        description: `${newQuestion.author} asked: ${newQuestion.title}`,
        targetUrl: '/questions',
      });
      return newQuestion;
    },
    [currentUser, appendNotifications]
  );

  const upvoteQuestion = useCallback((questionId) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, upvotes: q.upvotes + 1 } : q))
    );
  }, []);

  const addAnswer = useCallback(
    (questionId, answerText) => {
      const targetQuestion = (questionsRef.current || []).find((q) => q.id === questionId);
      const newAnswer = {
        id: `ans-${Date.now()}`,
        author: currentUser ? currentUser.name : 'Campus Member',
        authorRole: currentUser ? currentUser.roleLabel : 'Student',
        body: answerText.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === questionId ? { ...q, answers: [...q.answers, newAnswer] } : q
        )
      );
      if (targetQuestion?.author) {
        const questionAuthor = findMemberProfile('', targetQuestion.author);
        if (questionAuthor?.id && questionAuthor.id !== currentUser?.id) {
          appendNotifications(questionAuthor.id, {
            type: 'engagement',
            title: `New answer on your question`,
            description: `${newAnswer.author} answered "${targetQuestion.title}"`,
            targetUrl: '/questions',
          });
        }
      }
      return newAnswer;
    },
    [currentUser, findMemberProfile, appendNotifications]
  );

  const submitHackathonApplication = useCallback((appInput) => {
    const chosenDomain = (appInput.domain || appInput.track || '').trim();
    const newApp = {
      id: `app-${Date.now()}`,
      hackathonId: appInput.hackathonId || `custom-${Date.now()}`,
      hackathonTitle: appInput.hackathonTitle.trim(),
      hackathonUrl: (appInput.hackathonUrl || '').trim(),
      teamFinderDeadline: appInput.teamFinderDeadline || '',
      otherInfo: (appInput.otherInfo || '').trim(),
      teamName: appInput.teamName.trim(),
      leadName: appInput.leadName.trim(),
      leadEmail: appInput.leadEmail.trim(),
      track: chosenDomain,
      domain: chosenDomain,
      projectType: (appInput.projectType || '').trim(),
      memberCount: Number(appInput.memberCount),
      pitch: appInput.pitch.trim(),
      status: 'Pending',
      visibility: appInput.visibility || 'public',
      targetDepartments:
        appInput.visibility === 'department' && Array.isArray(appInput.targetDepartments)
          ? appInput.targetDepartments
          : [],
      submittedById: currentUser?.id || '',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setApplications((prev) => [newApp, ...prev]);
    const studentTargets = (studentsRef.current || []).map((s) => s.id);
    appendNotifications(studentTargets, {
      type: 'hackathon_event',
      title: `Hackathon Team Search: ${newApp.hackathonTitle}`,
      description: `${newApp.leadName} (${newApp.teamName}) is looking for teammates in ${newApp.domain || 'Hackathon'}.`,
      targetUrl: '/hackathons',
    });
    return newApp;
  }, [currentUser, appendNotifications]);

  const updateApplicationStatus = useCallback((applicationId, nextStatus) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === applicationId ? { ...app, status: nextStatus } : app))
    );
  }, []);

  const deleteHackathonApplication = useCallback(
    (applicationId) => {
      setApplications((prev) => {
        const target = prev.find((app) => app.id === applicationId);
        if (target && !isApplicationOwner(target, currentUser)) {
          return prev;
        }
        return prev.filter((app) => app.id !== applicationId);
      });
    },
    [currentUser]
  );

  const peers = useMemo(() => {
    if (!currentUser?.id || !peersByUser || typeof peersByUser !== 'object') {
      return {};
    }
    return peersByUser[currentUser.id] || {};
  }, [peersByUser, currentUser]);

  const sendPeerRequest = useCallback(
    (targetId) => {
      if (!currentUser?.id || !targetId || currentUser.id === targetId) return false;
      let sent = false;
      setPeersByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? { ...prev } : {};
        const userPeers = safePrev[currentUser.id] ? { ...safePrev[currentUser.id] } : {};
        if (userPeers[targetId]) return safePrev;

        userPeers[targetId] = 'pending';
        safePrev[currentUser.id] = userPeers;

        const targetPeers = safePrev[targetId] ? { ...safePrev[targetId] } : {};
        targetPeers[currentUser.id] = 'incoming';
        safePrev[targetId] = targetPeers;

        sent = true;
        return safePrev;
      });
      if (sent) {
        appendNotifications(targetId, {
          type: 'connection_request',
          title: 'New connection request',
          description: `${currentUser.name} sent you a connection request.`,
          targetUrl:
            currentUser.role === 'alumni'
              ? `/alumni/${currentUser.id}`
              : `/students/${currentUser.id}`,
        });
      }
      return sent;
    },
    [currentUser, setPeersByUser, appendNotifications]
  );

  const acceptConnectionRequest = useCallback(
    (targetId) => {
      if (!currentUser?.id || !targetId) return;
      setPeersByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? { ...prev } : {};
        const userPeers = safePrev[currentUser.id] ? { ...safePrev[currentUser.id] } : {};
        const targetPeers = safePrev[targetId] ? { ...safePrev[targetId] } : {};

        userPeers[targetId] = 'connected';
        targetPeers[currentUser.id] = 'connected';

        safePrev[currentUser.id] = userPeers;
        safePrev[targetId] = targetPeers;
        return safePrev;
      });
      appendNotifications(targetId, {
        type: 'connection_accepted',
        title: 'Connection request accepted',
        description: `${currentUser.name} accepted your connection request.`,
        targetUrl:
          currentUser.role === 'alumni'
            ? `/alumni/${currentUser.id}`
            : `/students/${currentUser.id}`,
      });
    },
    [currentUser, setPeersByUser, appendNotifications]
  );

  const removePeer = useCallback(
    (targetId) => {
      if (!currentUser?.id || !targetId) return;
      setPeersByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? { ...prev } : {};
        const userPeers = safePrev[currentUser.id] ? { ...safePrev[currentUser.id] } : {};
        const targetPeers = safePrev[targetId] ? { ...safePrev[targetId] } : {};

        delete userPeers[targetId];
        delete targetPeers[currentUser.id];

        safePrev[currentUser.id] = userPeers;
        safePrev[targetId] = targetPeers;
        return safePrev;
      });
    },
    [currentUser, setPeersByUser]
  );

  const sendMessage = useCallback(
    ({ recipientId, studentId, alumniId, text }) => {
      const targetId = recipientId || (currentUser?.id === studentId ? alumniId : studentId);
      if (!currentUser?.id || !targetId) return null;
      const trimmed = text.trim();
      if (!trimmed) return null;

      const threadKey = [currentUser.id, targetId].sort().join('__');
      const now = new Date();
      const timestamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
      const newMessage = {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        text: trimmed,
        createdAt: timestamp,
      };

      setMessagesByThread((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        const existing = Array.isArray(safePrev[threadKey]) ? safePrev[threadKey] : [];
        return {
          ...safePrev,
          [threadKey]: [...existing, newMessage],
        };
      });

      appendNotifications(targetId, {
        type: 'message',
        title: `New message from ${currentUser.name}`,
        description: trimmed,
        timestamp,
        targetUrl: `/messages?to=${currentUser.id}`,
      });

      return newMessage;
    },
    [currentUser, setMessagesByThread, appendNotifications]
  );

  const deleteMessage = useCallback(
    (recipientId, messageId) => {
      if (!currentUser?.id || !recipientId || !messageId) return;
      const threadKey = [currentUser.id, recipientId].sort().join('__');
      setMessagesByThread((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        const existing = Array.isArray(safePrev[threadKey]) ? safePrev[threadKey] : [];
        const nextThread = existing.filter((m) => m.id !== messageId);
        return {
          ...safePrev,
          [threadKey]: nextThread,
        };
      });
    },
    [currentUser, setMessagesByThread]
  );

  const clearThreadHistory = useCallback(
    (recipientId) => {
      if (!currentUser?.id || !recipientId) return;
      const threadKey = [currentUser.id, recipientId].sort().join('__');
      setMessagesByThread((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        if (!safePrev[threadKey]) return safePrev;
        const next = { ...safePrev };
        delete next[threadKey];
        return next;
      });
    },
    [currentUser, setMessagesByThread]
  );

  const notifications = useMemo(() => {
    if (!currentUser?.id || !notificationsByUser || typeof notificationsByUser !== 'object') {
      return [];
    }
    const rawList = Array.isArray(notificationsByUser[currentUser.id])
      ? notificationsByUser[currentUser.id]
      : [];
    if (currentUser.role === 'alumni') {
      return rawList.filter(
        (item) =>
          item.type !== 'hackathon_event' &&
          !String(item.targetUrl || '').startsWith('/hackathons') &&
          !String(item.targetUrl || '').startsWith('/communities')
      );
    }
    return rawList;
  }, [currentUser, notificationsByUser]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const markNotificationAsRead = useCallback(
    (notificationId) => {
      if (!currentUser?.id || !notificationId) return;
      setNotificationsByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        const existing = Array.isArray(safePrev[currentUser.id]) ? safePrev[currentUser.id] : [];
        return {
          ...safePrev,
          [currentUser.id]: existing.map((item) =>
            item.id === notificationId ? { ...item, read: true } : item
          ),
        };
      });
    },
    [currentUser?.id, setNotificationsByUser]
  );

  const toggleNotificationRead = useCallback(
    (notificationId) => {
      if (!currentUser?.id || !notificationId) return;
      setNotificationsByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        const existing = Array.isArray(safePrev[currentUser.id]) ? safePrev[currentUser.id] : [];
        return {
          ...safePrev,
          [currentUser.id]: existing.map((item) =>
            item.id === notificationId ? { ...item, read: !item.read } : item
          ),
        };
      });
    },
    [currentUser?.id, setNotificationsByUser]
  );

  const markAllNotificationsAsRead = useCallback(() => {
    if (!currentUser?.id) return;
    setNotificationsByUser((prev) => {
      const safePrev = prev && typeof prev === 'object' ? prev : {};
      const existing = Array.isArray(safePrev[currentUser.id]) ? safePrev[currentUser.id] : [];
      return {
        ...safePrev,
        [currentUser.id]: existing.map((item) => ({ ...item, read: true })),
      };
    });
  }, [currentUser?.id, setNotificationsByUser]);

  const deleteNotification = useCallback(
    (notificationId) => {
      if (!currentUser?.id || !notificationId) return;
      setNotificationsByUser((prev) => {
        const safePrev = prev && typeof prev === 'object' ? prev : {};
        const existing = Array.isArray(safePrev[currentUser.id]) ? safePrev[currentUser.id] : [];
        return {
          ...safePrev,
          [currentUser.id]: existing.filter((item) => item.id !== notificationId),
        };
      });
    },
    [currentUser?.id, setNotificationsByUser]
  );

  const value = useMemo(
    () => ({
      currentUser,
      loginAsRole,
      registerUser,
      logout,
      updateCurrentUserProfile,
      uploadStudentResume,
      updateStudentProfessionalLinks,
      updateProfessionalLinks: updateStudentProfessionalLinks,
      alumni,
      students,
      addStudent,
      addAlumni,
      communities,
      joinCommunity,
      leaveCommunity,
      fetchCommunityById,
      communityUpdates,
      addCommunityUpdate,
      likeCommunityUpdate,
      alumniPosts,
      addAlumniPost,
      likeAlumniPost,
      addAlumniPostComment,
      deleteAlumniPostComment,
      projects,
      addProject,
      updateProject,
      likeProject,
      joinProjectAsAlumni,
      leaveProjectAsAlumni,
      deleteProject,
      questions,
      addQuestion,
      upvoteQuestion,
      addAnswer,
      hackathons,
      fetchHackathonById,
      applications,
      submitHackathonApplication,
      updateApplicationStatus,
      deleteHackathonApplication,
      toggleTeammateStatus,
      peers,
      sendPeerRequest,
      sendConnectionRequest: sendPeerRequest,
      acceptConnectionRequest,
      rejectConnectionRequest: removePeer,
      cancelConnectionRequest: removePeer,
      removePeer,
      messagesByThread,
      sendMessage,
      deleteMessage,
      clearThreadHistory,
      notifications,
      unreadNotificationsCount,
      markNotificationAsRead,
      toggleNotificationRead,
      markAllNotificationsAsRead,
      deleteNotification,
    }),
    [
      currentUser,
      loginAsRole,
      registerUser,
      logout,
      updateCurrentUserProfile,
      uploadStudentResume,
      updateStudentProfessionalLinks,
      alumni,
      students,
      addStudent,
      addAlumni,
      communities,
      joinCommunity,
      leaveCommunity,
      fetchCommunityById,
      communityUpdates,
      addCommunityUpdate,
      likeCommunityUpdate,
      alumniPosts,
      addAlumniPost,
      likeAlumniPost,
      addAlumniPostComment,
      deleteAlumniPostComment,
      projects,
      addProject,
      updateProject,
      likeProject,
      joinProjectAsAlumni,
      leaveProjectAsAlumni,
      deleteProject,
      questions,
      addQuestion,
      upvoteQuestion,
      addAnswer,
      hackathons,
      fetchHackathonById,
      applications,
      submitHackathonApplication,
      updateApplicationStatus,
      deleteHackathonApplication,
      toggleTeammateStatus,
      peers,
      sendPeerRequest,
      acceptConnectionRequest,
      removePeer,
      messagesByThread,
      sendMessage,
      deleteMessage,
      clearThreadHistory,
      notifications,
      unreadNotificationsCount,
      markNotificationAsRead,
      toggleNotificationRead,
      markAllNotificationsAsRead,
      deleteNotification,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return ctx;
}
