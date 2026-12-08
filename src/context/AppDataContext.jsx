import { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  validateLinkedInUrl,
  validateGitHubUrl,
  validatePortfolioUrl,
  validateResumeUrl,
  validateResumeFile,
} from '../utils/professionalLinks';
import {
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
    linkedinUrl: '',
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
        company: 'Indraprastha Transit Labs',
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
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [questions, setQuestions] = useState(INITIAL_QUESTIONS);
  const [hackathons] = useState(INITIAL_HACKATHONS);
  const [applications, setApplications] = useState(INITIAL_HACKATHON_APPLICATIONS);
  const [peersByUser, setPeersByUser] = useLocalStorage('vistara-peers-by-user', INITIAL_PEERS_BY_USER);
  const [messagesByThread, setMessagesByThread] = useLocalStorage(
    'vistara-messages-by-thread',
    INITIAL_MESSAGES_BY_THREAD
  );

  const communitiesRef = useRef(communities);
  communitiesRef.current = communities;
  const hackathonsRef = useRef(hackathons);
  hackathonsRef.current = hackathons;
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const alumniRef = useRef(alumni);
  alumniRef.current = alumni;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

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

      const updated = {
        ...prev,
        ...updates,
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
    (studentId, payload) => {
      return new Promise((resolve, reject) => {
        window.setTimeout(() => {
          const activeUser = currentUserRef.current;
          if (!activeUser) {
            reject(new Error('Sign in required to update Professional Links.'));
            return;
          }
          if (activeUser.role === 'alumni' || activeUser.id !== studentId) {
            reject(
              new Error('Forbidden: only the logged-in student owner can modify Professional Links.')
            );
            return;
          }

          const nextLinkedin = (payload?.linkedinUrl || '').trim();
          const nextGithub =
            payload?.githubUrl !== undefined
              ? (payload.githubUrl || '').trim()
              : (activeUser.githubUrl || '').trim();
          const nextPortfolio = (payload?.portfolioUrl || '').trim();
          const nextResumeUrl = (payload?.resumeUrl || '').trim();
          const nextResumeName = nextResumeUrl ? (payload?.resumeName || 'Resume').trim() : '';
          const nextResumeSize = nextResumeUrl ? Number(payload?.resumeSize || 0) : 0;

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
            nextResumeUrl &&
            !/^(https?:\/\/|data:application\/|blob:)/i.test(nextResumeUrl)
          ) {
            reject(new Error('Invalid resume file or URL format.'));
            return;
          }

          if (nextResumeUrl && /^https?:\/\//i.test(nextResumeUrl)) {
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
            resumeUrl: nextResumeUrl,
            resumeName: nextResumeName,
            resumeSize: nextResumeSize,
            updatedAt: new Date().toISOString().slice(0, 10),
          };

          const nextCurrentUser = { ...activeUser, ...updatedFields };
          const nextStudents = (studentsRef.current || []).map((s) =>
            s.id === studentId ? { ...s, ...updatedFields } : s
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
    [setCurrentUser, setStudents]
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
      return newUpdate;
    },
    [currentUser]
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
      githubUrl: studentInput.githubUrl || 'https://github.com',
      portfolioUrl: studentInput.portfolioUrl || 'https://vistara.edu.in',
      lookingForTeam: studentInput.lookingForTeam ?? true,
      preferredTrack: studentInput.preferredTrack || 'Campus Sustainability',
      teammateDeadline: studentInput.teammateDeadline || '2026-12-31',
      teammateNote: studentInput.teammateNote || '',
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
      githubUrl: alumniInput.githubUrl || 'https://github.com',
      portfolioUrl: alumniInput.portfolioUrl || 'https://vistara.edu.in',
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
        linkUrl: postInput.linkUrl ? postInput.linkUrl.trim() : '',
        schedule: postInput.schedule ? postInput.schedule.trim() : '',
        photoUrl: postInput.photoUrl ? postInput.photoUrl.trim() : '',
        videoUrl: postInput.videoUrl ? postInput.videoUrl.trim() : '',
        fileAttachment: postInput.fileAttachment || null,
        mediaAttachments: postInput.mediaAttachments || [],
        createdAt: new Date().toISOString().slice(0, 10),
        likesCount: 0,
        commentsCount: 0,
      };
      setAlumniPosts((prev) => [newPost, ...prev]);
      return newPost;
    },
    [currentUser, setAlumniPosts]
  );

  const likeAlumniPost = useCallback(
    (postId) => {
      setAlumniPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, likesCount: post.likesCount + 1 } : post
        )
      );
    },
    [setAlumniPosts]
  );

  const addProject = useCallback(
    (projectInput) => {
      const newProject = {
        id: `proj-${Date.now()}`,
        title: projectInput.title.trim(),
        domain: projectInput.domain.trim(),
        thumbnail: projectInput.thumbnail || null,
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
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    },
    [currentUser]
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
      return newQuestion;
    },
    [currentUser]
  );

  const upvoteQuestion = useCallback((questionId) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, upvotes: q.upvotes + 1 } : q))
    );
  }, []);

  const addAnswer = useCallback(
    (questionId, answerText) => {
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
      return newAnswer;
    },
    [currentUser]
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
      submittedById: currentUser?.id || '',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setApplications((prev) => [newApp, ...prev]);
    return newApp;
  }, [currentUser]);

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
      return sent;
    },
    [currentUser, setPeersByUser]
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
    },
    [currentUser, setPeersByUser]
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

      return newMessage;
    },
    [currentUser, setMessagesByThread]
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

  const value = useMemo(
    () => ({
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
      projects,
      addProject,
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
      projects,
      addProject,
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
