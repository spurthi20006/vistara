import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { CopyButton } from '../components/CopyButton';
import { AlumniPostInteractions } from '../components/AlumniPostInteractions';
import { AlumniPostTagPicker, PostHashtags } from '../components/AlumniPostTagPicker';
import { ProjectLikeButton } from '../components/ProjectLikeButton';
import { ProjectVideoPlayer } from '../components/ProjectVideoPlayer';
import { ProjectAlumniSupport } from '../components/ProjectAlumniSupport';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../hooks/useToast';
import { UNIVERSITY_CONTACT, ALUMNI_POST_TAGS } from '../data/mockData';
import './HomePage.css';
import './ProfileDetailPage.css';

export function HomePage() {
  const {
    alumni,
    students,
    communities,
    projects,
    questions,
    communityUpdates,
    alumniPosts,
    addAlumniPost,
    likeCommunityUpdate,
    upvoteQuestion,
    currentUser,
  } = useAppData();
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('all');
  const [selectedPostTag, setSelectedPostTag] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const isAlumni = currentUser?.role === 'alumni';
  const effectiveTab = isAlumni && activeTab === 'communities' ? 'all' : activeTab;
  const [likedUpdates, setLikedUpdates] = useState(new Set());
  const [upvotedQuestions, setUpvotedQuestions] = useState(new Set());

  // Alumni Post Modal State
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('compose') === '1') {
      if (isAlumni) {
        setIsPostModalOpen(true);
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('compose');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, isAlumni, setSearchParams]);
  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Mentorship',
    tags: [],
    content: '',
    linkUrl: '',
    schedule: '',
    photoUrl: '',
    videoUrl: '',
    fileAttachment: null,
  });

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPostForm((prev) => ({ ...prev, photoUrl: ev.target?.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPostForm((prev) => ({ ...prev, videoUrl: ev.target?.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeStr =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPostForm((prev) => ({
        ...prev,
        fileAttachment: {
          name: file.name,
          size: sizeStr,
          url: ev.target?.result,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  // Aggregate and normalize all feed items from projects, community updates, alumni posts, and Q&A questions
  const allFeedItems = useMemo(() => {
    const projectItems = (projects || []).map((proj) => ({
      id: `feed-proj-${proj.id}`,
      originalId: proj.id,
      feedType: 'project',
      badgeLabel: 'New Project',
      author: Array.isArray(proj.team) ? proj.team.join(', ') : 'Student Team',
      authorRole: 'Student Creator',
      title: proj.title,
      summary: proj.summary,
      date: proj.updatedAt || '2026-11-15',
      primaryTag: proj.domain,
      tags: proj.techStack || [],
      thumbnail: proj.thumbnail,
      videoUrl: proj.videoUrl || '',
      githubUrl: proj.githubUrl,
      deploymentUrl: proj.deploymentUrl,
      ownerId: proj.ownerId,
      likesCount: Number(proj.likesCount || 0),
      likedBy: Array.isArray(proj.likedBy) ? proj.likedBy : [],
      alumniSupport: Array.isArray(proj.alumniSupport) ? proj.alumniSupport : [],
      targetUrl: `/projects/${proj.id}`,
    }));

    const communityItems = isAlumni
      ? []
      : (communityUpdates || []).map((cupd) => ({
          id: `feed-comm-${cupd.id}`,
          originalId: cupd.id,
          feedType: 'community',
          badgeLabel: 'Community Update',
          author: cupd.author,
          authorRole: `${cupd.communityName} · ${cupd.authorRole}`,
          title: cupd.title,
          summary: cupd.content,
          date: cupd.createdAt || '2026-11-20',
          primaryTag: cupd.category,
          tags: [cupd.communityName],
          schedule: cupd.schedule,
          likesCount: cupd.likesCount,
          commentsCount: cupd.commentsCount,
          targetUrl: '/communities',
        }));

    const alumniItems = (alumniPosts || []).map((apost) => {
      const explicitTags = Array.isArray(apost.tags) ? apost.tags : [];
      const cat = apost.category || 'Mentorship';
      const authorRecord = (alumni || []).find((a) => a.id === apost.authorId);
      return {
        id: `feed-alumni-${apost.id}`,
        originalId: apost.id,
        authorId: apost.authorId,
        authorAvatar: apost.authorAvatar || authorRecord?.avatar || '',
        feedType: 'alumni',
        badgeLabel: 'Alumni Post',
        author: apost.author,
        authorRole: apost.authorRole,
        title: apost.title,
        summary: apost.content,
        date: apost.createdAt || '2026-11-28',
        primaryTag: cat,
        postTags: explicitTags,
        tags: cat.toLowerCase() === 'alumni' ? [] : ['Alumni'],
        linkUrl: apost.linkUrl,
        schedule: apost.schedule,
        photoUrl: apost.photoUrl,
        videoUrl: apost.videoUrl,
        fileAttachment: apost.fileAttachment,
        likesCount: apost.likesCount || 0,
        likedBy: Array.isArray(apost.likedBy) ? apost.likedBy : [],
        commentsCount: Array.isArray(apost.comments)
          ? apost.comments.length
          : apost.commentsCount || 0,
        comments: Array.isArray(apost.comments) ? apost.comments : [],
        targetUrl: `/alumni/${apost.authorId}`,
      };
    });

    const questionItems = (questions || []).map((q) => ({
      id: `feed-q-${q.id}`,
      originalId: q.id,
      feedType: 'post',
      badgeLabel: 'Campus Q&A Post',
      author: q.author,
      authorRole: q.authorRole,
      title: q.title,
      summary: q.body,
      date: q.createdAt || '2026-11-10',
      primaryTag: q.tag,
      tags: ['Discussion', q.tag],
      upvotes: q.upvotes,
      answersCount: q.answers ? q.answers.length : 0,
      targetUrl: '/questions',
    }));

    // Interleave and sort chronologically by date descending
    return [...projectItems, ...communityItems, ...alumniItems, ...questionItems].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [projects, communityUpdates, alumniPosts, questions, isAlumni]);

  const availableAlumniTags = useMemo(() => {
    const seen = new Set();
    const collected = [];
    const pushTag = (raw) => {
      const t = String(raw || '').trim();
      if (!t || t.toLowerCase() === 'alumni') return;
      const key = t.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        collected.push(t);
      }
    };
    ALUMNI_POST_TAGS.forEach(pushTag);
    (alumniPosts || []).forEach((post) => {
      if (Array.isArray(post.tags)) {
        post.tags.forEach(pushTag);
      }
      if (post.category) pushTag(post.category);
    });
    return collected;
  }, [alumniPosts]);

  // Filtered by active tab, tag dropdown, and search query
  const filteredFeed = useMemo(() => {
    let items = allFeedItems;

    if (effectiveTab === 'alumni') {
      items = items.filter((item) => item.feedType === 'alumni');
    } else if (effectiveTab === 'projects') {
      items = items.filter((item) => item.feedType === 'project');
    } else if (effectiveTab === 'communities') {
      items = items.filter((item) => item.feedType === 'community');
    } else if (effectiveTab === 'posts') {
      items = items.filter((item) => item.feedType === 'post');
    }

    if (selectedPostTag !== 'All') {
      const targetTag = selectedPostTag.toLowerCase();
      items = items.filter(
        (item) =>
          item.feedType === 'alumni' &&
          [...(item.postTags || []), item.primaryTag, ...(item.tags || [])].some(
            (t) => String(t).toLowerCase() === targetTag
          )
      );
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;

    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.primaryTag.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        (item.postTags || []).some((t) => t.toLowerCase().includes(q))
    );
  }, [allFeedItems, effectiveTab, selectedPostTag, searchQuery]);

  const handleLikeUpdate = (updateId) => {
    if (likedUpdates.has(updateId)) return;
    likeCommunityUpdate(updateId);
    setLikedUpdates((prev) => new Set(prev).add(updateId));
  };

  const handleUpvoteQuestion = (questionId) => {
    if (upvotedQuestions.has(questionId)) return;
    upvoteQuestion(questionId);
    setUpvotedQuestions((prev) => new Set(prev).add(questionId));
  };

  const handlePublishPost = (e) => {
    e.preventDefault();
    if (!postForm.title.trim() || !postForm.content.trim()) {
      showToast({
        type: 'error',
        title: 'Incomplete Post',
        message: 'Please provide both a title and message content.',
      });
      return;
    }

    addAlumniPost({
      title: postForm.title,
      category: postForm.tags[0] || 'Alumni Post',
      tags: postForm.tags,
      content: postForm.content,
      linkUrl: postForm.linkUrl,
      schedule: postForm.schedule,
      photoUrl: postForm.photoUrl,
      videoUrl: postForm.videoUrl,
      fileAttachment: postForm.fileAttachment,
    });

    showToast({
      type: 'success',
      title: 'Post Published!',
      message: 'Your announcement is now live on the Campus Feed.',
    });

    setPostForm({
      title: '',
      category: 'Mentorship',
      tags: [],
      content: '',
      linkUrl: '',
      schedule: '',
      photoUrl: '',
      videoUrl: '',
      fileAttachment: null,
    });
    setIsPostModalOpen(false);
  };

  return (
    <div>
      <PageMeta
        title="Campus & Alumni Network"
        description="Vistara unites students, alumni mentors, campus communities, student projects, and hackathons in one accessible portal."
      />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="hero-eyebrow">{UNIVERSITY_CONTACT.campusName}</span>
            <h1 className="hero-title">
              Where Campus Ambition Meets Alumni Mentorship
            </h1>
            <p className="hero-subtitle">
              Discover verified alumni mentors, collaborate inside student communities, publish
              capstone builds, and join campus hackathons across every engineering and design
              cohort.
            </p>
          </div>

          <figure className="hero-figure">
            <img
              src="/images/biet-campus.jpg"
              alt="Bapuji Institute of Engineering and Technology (BIET) main campus building"
              width="1024"
              height="576"
              loading="eager"
              decoding="sync"
              className="hero-image"
            />
          </figure>
        </div>
      </section>

      {/* Live Campus Feed Section */}
      <section className="page-section campus-feed-section" aria-labelledby="campus-feed-heading">
        <div className="container">
          <div className="feed-header-wrapper">
            <div className="page-header">
              <span className="feed-live-indicator">
                <span className="live-dot" aria-hidden="true"></span> Live Activity
              </span>
              <h2 id="campus-feed-heading" className="page-title">
                Campus Feed &amp; What's New
              </h2>
              <p className="page-subtitle">
                Explore recently published student projects, updates from campus communities, and active
                discussions.
              </p>
            </div>
          </div>

          {/* Feed Filter Bar: Tabs & Search */}
          <div className="feed-filter-bar">
            <div className="feed-tabs" role="tablist" aria-label="Filter campus feed">
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'all'}
                className={`feed-tab-btn ${effectiveTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Feed <span className="tab-badge">{allFeedItems.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'alumni'}
                className={`feed-tab-btn ${effectiveTab === 'alumni' ? 'active' : ''}`}
                onClick={() => setActiveTab('alumni')}
              >
                🎓 Alumni Posts{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'alumni').length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'projects'}
                className={`feed-tab-btn ${effectiveTab === 'projects' ? 'active' : ''}`}
                onClick={() => setActiveTab('projects')}
              >
                🚀 New Projects{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'project').length}
                </span>
              </button>
              {!isAlumni && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveTab === 'communities'}
                  className={`feed-tab-btn ${effectiveTab === 'communities' ? 'active' : ''}`}
                  onClick={() => setActiveTab('communities')}
                >
                  📢 Community Updates{' '}
                  <span className="tab-badge">
                    {allFeedItems.filter((i) => i.feedType === 'community').length}
                  </span>
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'posts'}
                className={`feed-tab-btn ${effectiveTab === 'posts' ? 'active' : ''}`}
                onClick={() => setActiveTab('posts')}
              >
                💬 Q&amp;A Posts{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'post').length}
                </span>
              </button>
            </div>

            <div className="feed-controls-right">
              <div className="feed-tag-select-wrap">
                <label htmlFor="feed-tag-filter" className="sr-only">
                  Filter feed by post tag
                </label>
                <select
                  id="feed-tag-filter"
                  className="form-select feed-tag-select"
                  aria-label="Filter alumni posts by tag"
                  value={selectedPostTag}
                  onChange={(e) => {
                    const nextTag = e.target.value;
                    setSelectedPostTag(nextTag);
                    if (nextTag !== 'All' && effectiveTab !== 'all' && effectiveTab !== 'alumni') {
                      setActiveTab('alumni');
                    }
                  }}
                >
                  <option value="All">All Post Tags</option>
                  {availableAlumniTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag} Only
                    </option>
                  ))}
                </select>
              </div>

              <div className="feed-search-wrap">
                <label htmlFor="feed-search-input" className="sr-only">
                  Search feed
                </label>
                <input
                  id="feed-search-input"
                  type="search"
                  className="form-input feed-search-input"
                  placeholder="Filter by keyword, tech, or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Feed Cards List */}
          {filteredFeed.length === 0 ? (
            <div className="card feed-empty-card">
              <h3>No updates match your filter</h3>
              <p className="card-muted">Try adjusting your search terms or clearing the filter.</p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setActiveTab('all');
                  setSelectedPostTag('All');
                  setSearchQuery('');
                }}
              >
                Reset Feed
              </button>
            </div>
          ) : (
            <div className="feed-grid">
              {filteredFeed.map((item) => (
                <article
                  key={item.id}
                  className={`card feed-card feed-card-${item.feedType} card-interactive`}
                >
                  {/* Card Top / Author Row */}
                  <div className="feed-card-header">
                    <div className="feed-author-meta">
                      {item.authorAvatar ? (
                        <img
                          src={item.authorAvatar}
                          alt={`${item.author} portrait`}
                          width="40"
                          height="40"
                          loading="lazy"
                          className="feed-author-avatar"
                        />
                      ) : (
                        <div className={`feed-avatar-pill feed-avatar-${item.feedType}`} aria-hidden="true">
                          {item.feedType === 'project' && '🚀'}
                          {item.feedType === 'community' && '📢'}
                          {item.feedType === 'post' && '💬'}
                          {item.feedType === 'alumni' && '🎓'}
                        </div>
                      )}
                      <div className="feed-author-text">
                        <div className="feed-author-name">{item.author}</div>
                        <div className="feed-author-role">{item.authorRole}</div>
                      </div>
                    </div>
                    <div className="feed-header-right">
                      <span className={`tag feed-type-tag feed-type-${item.feedType}`}>
                        {item.badgeLabel}
                      </span>
                      <time className="feed-date" dateTime={item.date}>
                        {item.date}
                      </time>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="feed-card-body">
                    <h3 className="feed-item-title">
                      <Link to={item.targetUrl}>{item.title}</Link>
                    </h3>
                    <p className="feed-item-summary">{item.summary}</p>
                    {item.feedType === 'alumni' && <PostHashtags tags={item.postTags} />}

                    {/* Project Specific Preview Thumbnail */}
                    {item.feedType === 'project' && item.thumbnail && (
                      <div className="feed-project-preview">
                        <img
                          src={item.thumbnail}
                          alt={`${item.title} preview screenshot`}
                          width="640"
                          height="360"
                          loading="lazy"
                          className="feed-project-thumb"
                        />
                      </div>
                    )}

                    {/* Project Specific Demo Video */}
                    {item.feedType === 'project' && item.videoUrl && (
                      <ProjectVideoPlayer
                        videoUrl={item.videoUrl}
                        title={`${item.title} demo video`}
                        compact
                      />
                    )}

                    {/* Community Schedule Banner */}
                    {item.feedType === 'community' && item.schedule && (
                      <div className="feed-schedule-badge">
                        <span aria-hidden="true">🗓️</span>
                        <span>{item.schedule}</span>
                      </div>
                    )}

                    {/* Alumni Post Photo Attachment */}
                    {item.feedType === 'alumni' && item.photoUrl && (
                      <div className="post-media-photo-wrap">
                        <img
                          src={item.photoUrl}
                          alt="Post attachment"
                          className="post-media-photo"
                          loading="lazy"
                        />
                      </div>
                    )}

                    {/* Alumni Post Video Attachment */}
                    {item.feedType === 'alumni' && item.videoUrl && (
                      <div className="post-media-video-wrap">
                        <video
                          src={item.videoUrl}
                          controls
                          className="post-media-video"
                          preload="metadata"
                        />
                      </div>
                    )}

                    {/* Alumni Post File Attachment */}
                    {item.feedType === 'alumni' && item.fileAttachment && (
                      <div className="post-file-attachment-card">
                        <div className="file-info">
                          <span className="file-icon" aria-hidden="true">📄</span>
                          <div>
                            <span className="file-name">{item.fileAttachment.name}</span>
                            {item.fileAttachment.size && (
                              <span className="file-size"> ({item.fileAttachment.size})</span>
                            )}
                          </div>
                        </div>
                        {item.fileAttachment.url && (
                          <a
                            href={item.fileAttachment.url}
                            download={item.fileAttachment.name}
                            className="btn btn-outline btn-sm file-download-btn"
                          >
                            Download File 📥
                          </a>
                        )}
                      </div>
                    )}

                    {/* Alumni Schedule / Session Info */}
                    {item.feedType === 'alumni' && item.schedule && (
                      <div className="feed-schedule-badge feed-schedule-alumni">
                        <span aria-hidden="true">🗓️</span>
                        <span>Session / Timing: {item.schedule}</span>
                      </div>
                    )}

                    {/* Alumni Project Support Badges */}
                    {item.feedType === 'project' && item.alumniSupport?.length > 0 && (
                      <ProjectAlumniSupport
                        project={{
                          id: item.originalId,
                          title: item.title,
                          ownerId: item.ownerId,
                          alumniSupport: item.alumniSupport,
                        }}
                        compact
                        showJoinControls={false}
                      />
                    )}
                  </div>

                  {/* Card Footer: Tags & Actions */}
                  <div className="feed-card-footer">
                    <div className="feed-tags-list">
                      <span className="tag feed-primary-tag">
                        {item.feedType === 'project' ? `Domain: ${item.primaryTag}` : item.primaryTag}
                      </span>
                      {item.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="tag tag-sm">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="feed-card-actions">
                      {item.feedType === 'project' && (
                        <>
                          <ProjectLikeButton
                            project={{
                              id: item.originalId,
                              likesCount: item.likesCount,
                              likedBy: item.likedBy,
                            }}
                          />
                          {item.githubUrl && (
                            <CopyButton text={item.githubUrl} label="Copy Repo" />
                          )}
                          <Link to={item.targetUrl} className="btn btn-outline btn-sm">
                            View Project →
                          </Link>
                        </>
                      )}

                      {item.feedType === 'community' && (
                        <>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              likedUpdates.has(item.originalId) ? 'btn-primary' : 'btn-outline'
                            }`}
                            onClick={() => handleLikeUpdate(item.originalId)}
                            aria-label={`Like update. Currently ${item.likesCount} likes.`}
                          >
                            👍 {item.likesCount}
                          </button>
                          <Link to="/communities" className="btn btn-outline btn-sm">
                            Join →
                          </Link>
                        </>
                      )}

                      {item.feedType === 'post' && (
                        <>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              upvotedQuestions.has(item.originalId) ? 'btn-primary' : 'btn-outline'
                            }`}
                            onClick={() => handleUpvoteQuestion(item.originalId)}
                            aria-label={`Upvote question. Currently ${item.upvotes} upvotes.`}
                          >
                            ▲ {item.upvotes} Upvotes
                          </button>
                          <Link to="/questions" className="btn btn-outline btn-sm">
                            {item.answersCount > 0
                              ? `${item.answersCount} Answers →`
                              : 'Answer Post →'}
                          </Link>
                        </>
                      )}

                      {item.feedType === 'alumni' && (
                        <>
                          {item.linkUrl && (
                            <a
                              href={item.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-outline btn-sm"
                            >
                              Resource ↗
                            </a>
                          )}
                          <Link to={item.targetUrl} className="btn btn-outline btn-sm">
                            Alumni Profile →
                          </Link>
                        </>
                      )}
                    </div>
                  </div>

                  {item.feedType === 'alumni' && <AlumniPostInteractions post={item} />}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Campus Coordinator Desk / Contact Help Band */}
      <section className="page-section home-cta-band" aria-labelledby="campus-help-heading">
        <div className="container home-cta-card">
          <div>
            <h2 id="campus-help-heading">Questions for the Campus Coordinator Desk?</h2>
            <p>
              Reach our student innovation office directly at{' '}
              <a href={UNIVERSITY_CONTACT.phoneHref}>{UNIVERSITY_CONTACT.phoneDisplay}</a> or email{' '}
              <a href={`mailto:${UNIVERSITY_CONTACT.email}`}>{UNIVERSITY_CONTACT.email}</a>.
            </p>
          </div>
          <div className="home-cta-actions">
            <Link to="/questions" className="btn btn-primary">
              Ask in Q&amp;A Forum
            </Link>
            <Link to="/hackathons" className="btn btn-outline">
              Explore Hackathons
            </Link>
          </div>
        </div>
      </section>
      {/* Alumni Broadcast Post Modal */}
      {isPostModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-alumni-title"
        >
          <div className="modal-content card">
            <div className="modal-header">
              <h3 id="modal-alumni-title">Publish Alumni Announcement / Post</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsPostModalOpen(false)}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handlePublishPost} className="modal-form">
              <div className="form-group">
                <label htmlFor="alumni-post-title" className="form-label">
                  Post Title *
                </label>
                <input
                  id="alumni-post-title"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. System Design AMA or Intern Referrals"
                  value={postForm.title}
                  onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="alumni-post-time" className="form-label">
                  Session / Date (Optional)
                </label>
                <input
                  id="alumni-post-time"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Saturday · 6:00 PM"
                  value={postForm.schedule}
                  onChange={(e) => setPostForm({ ...postForm, schedule: e.target.value })}
                />
              </div>

              <AlumniPostTagPicker
                selectedTags={postForm.tags}
                onChange={(nextTags) => setPostForm((prev) => ({ ...prev, tags: nextTags }))}
              />

              <div className="form-group">
                <label htmlFor="alumni-post-link" className="form-label">
                  External URL / Resource Link (Optional)
                </label>
                <input
                  id="alumni-post-link"
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={postForm.linkUrl}
                  onChange={(e) => setPostForm({ ...postForm, linkUrl: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="alumni-post-content" className="form-label">
                  Post Message Content *
                </label>
                <textarea
                  id="alumni-post-content"
                  className="form-textarea"
                  rows={4}
                  required
                  placeholder="Share details, open roles, advice, or agenda for students..."
                  value={postForm.content}
                  onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                />
              </div>

              {/* Media Attachments: Photos, Videos, Files */}
              <div className="post-attachments-editor">
                <label className="form-label">
                  Attach Media (Photos, Videos, or Files)
                </label>
                <div className="attachment-button-row">
                  <label className="btn btn-outline btn-sm attachment-upload-btn">
                    <span>📷 Add Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                  <label className="btn btn-outline btn-sm attachment-upload-btn">
                    <span>🎥 Add Video</span>
                    <input
                      type="file"
                      accept="video/*"
                      className="sr-only"
                      onChange={handleVideoUpload}
                    />
                  </label>
                  <label className="btn btn-outline btn-sm attachment-upload-btn">
                    <span>📎 Attach File / PDF</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.zip,.ppt,.pptx,.txt"
                      className="sr-only"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>

                {/* Previews of Attached Media */}
                {postForm.photoUrl && (
                  <div className="attachment-preview-card">
                    <div className="preview-top">
                      <span className="preview-tag">📷 Photo Attached</span>
                      <button
                        type="button"
                        className="btn-icon-clear"
                        onClick={() => setPostForm((p) => ({ ...p, photoUrl: '' }))}
                        aria-label="Remove attached photo"
                      >
                        &times;
                      </button>
                    </div>
                    <img
                      src={postForm.photoUrl}
                      alt="Attachment preview"
                      className="attachment-thumb"
                    />
                  </div>
                )}

                {postForm.videoUrl && (
                  <div className="attachment-preview-card">
                    <div className="preview-top">
                      <span className="preview-tag">🎥 Video Attached</span>
                      <button
                        type="button"
                        className="btn-icon-clear"
                        onClick={() => setPostForm((p) => ({ ...p, videoUrl: '' }))}
                        aria-label="Remove attached video"
                      >
                        &times;
                      </button>
                    </div>
                    <video
                      src={postForm.videoUrl}
                      controls
                      className="attachment-video-preview"
                    />
                  </div>
                )}

                {postForm.fileAttachment && (
                  <div className="attachment-preview-card file-preview-card">
                    <div className="preview-top">
                      <div className="file-preview-info">
                        <span className="file-icon" aria-hidden="true">📄</span>
                        <div>
                          <strong>{postForm.fileAttachment.name}</strong>
                          <span className="file-size-pill">
                            {' '}({postForm.fileAttachment.size})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-icon-clear"
                        onClick={() => setPostForm((p) => ({ ...p, fileAttachment: null }))}
                        aria-label="Remove attached file"
                      >
                        &times;
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsPostModalOpen(false)}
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
    </div>
  );
}
