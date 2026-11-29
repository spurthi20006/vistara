import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageMeta } from '../components/PageMeta';
import { CopyButton } from '../components/CopyButton';
import { useAppData } from '../context/AppDataContext';
import { UNIVERSITY_CONTACT } from '../data/mockData';
import './HomePage.css';

export function HomePage() {
  const {
    alumni,
    students,
    communities,
    projects,
    questions,
    communityUpdates,
    likeCommunityUpdate,
    upvoteQuestion,
    currentUser,
  } = useAppData();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [likedUpdates, setLikedUpdates] = useState(new Set());
  const [upvotedQuestions, setUpvotedQuestions] = useState(new Set());

  // Aggregate and normalize all feed items from projects, community updates, and Q&A questions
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
      githubUrl: proj.githubUrl,
      deploymentUrl: proj.deploymentUrl,
      targetUrl: `/projects/${proj.id}`,
    }));

    const communityItems = (communityUpdates || []).map((cupd) => ({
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
    return [...projectItems, ...communityItems, ...questionItems].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [projects, communityUpdates, questions]);

  // Filtered by active tab and search query
  const filteredFeed = useMemo(() => {
    let items = allFeedItems;

    if (activeTab === 'projects') {
      items = items.filter((item) => item.feedType === 'project');
    } else if (activeTab === 'communities') {
      items = items.filter((item) => item.feedType === 'community');
    } else if (activeTab === 'posts') {
      items = items.filter((item) => item.feedType === 'post');
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;

    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.primaryTag.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [allFeedItems, activeTab, searchQuery]);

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

  return (
    <div>
      <PageMeta
        title="Campus & Alumni Network"
        description="University Connect unites students, alumni mentors, campus communities, student projects, and hackathons in one accessible portal."
      />

      {/* Hero Section with Total Counts */}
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
              src="/images/hero-campus.webp"
              alt="Geometric illustration of university campus buildings connected by glowing network nodes"
              width="960"
              height="600"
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
                Explore recently published student projects, updates from campus guilds, and active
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
                aria-selected={activeTab === 'all'}
                className={`feed-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Feed <span className="tab-badge">{allFeedItems.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'projects'}
                className={`feed-tab-btn ${activeTab === 'projects' ? 'active' : ''}`}
                onClick={() => setActiveTab('projects')}
              >
                🚀 New Projects{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'project').length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'communities'}
                className={`feed-tab-btn ${activeTab === 'communities' ? 'active' : ''}`}
                onClick={() => setActiveTab('communities')}
              >
                📢 Community Updates{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'community').length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'posts'}
                className={`feed-tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
                onClick={() => setActiveTab('posts')}
              >
                💬 Q&amp;A Posts{' '}
                <span className="tab-badge">
                  {allFeedItems.filter((i) => i.feedType === 'post').length}
                </span>
              </button>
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
                      <div className={`feed-avatar-pill feed-avatar-${item.feedType}`} aria-hidden="true">
                        {item.feedType === 'project' && '🚀'}
                        {item.feedType === 'community' && '📢'}
                        {item.feedType === 'post' && '💬'}
                      </div>
                      <div>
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

                    {/* Community Schedule Banner */}
                    {item.feedType === 'community' && item.schedule && (
                      <div className="feed-schedule-badge">
                        <span aria-hidden="true">🗓️</span>
                        <span>{item.schedule}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Tags & Actions */}
                  <div className="feed-card-footer">
                    <div className="feed-tags-list">
                      <span className="tag feed-primary-tag">{item.primaryTag}</span>
                      {item.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="tag tag-sm">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="feed-card-actions">
                      {item.feedType === 'project' && (
                        <>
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
                            Join Guild →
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
                    </div>
                  </div>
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
    </div>
  );
}
