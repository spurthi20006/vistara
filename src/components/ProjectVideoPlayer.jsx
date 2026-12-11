export function getYouTubeEmbedUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value || value.startsWith('data:')) return null;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    } else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }

    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

/**
 * Renders uploaded project video files, YouTube/unlisted embeds, or external video links.
 */
export function ProjectVideoPlayer({ videoUrl, title = 'Project demo video', compact = false }) {
  const trimmed = String(videoUrl || '').trim();
  if (!trimmed) return null;

  const isUploadedVideo =
    trimmed.startsWith('data:video/') || /\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed);
  const youtubeEmbed = getYouTubeEmbedUrl(trimmed);

  if (isUploadedVideo) {
    return (
      <div className={`project-video-wrap ${compact ? 'is-compact' : ''}`}>
        <video
          src={trimmed}
          controls
          preload="metadata"
          className="project-video-element"
          aria-label={title}
        />
      </div>
    );
  }

  if (youtubeEmbed) {
    return (
      <div className={`project-video-wrap ${compact ? 'is-compact' : ''}`}>
        <iframe
          src={youtubeEmbed}
          title={title}
          className="project-video-iframe"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className="link-row">
      <a href={trimmed} target="_blank" rel="noopener noreferrer">
        🎥 Watch Demo Video ↗
      </a>
    </div>
  );
}
