import { useAppData } from '../context/AppDataContext';

/**
 * Shared Like toggle button for posted student projects.
 */
export function ProjectLikeButton({ project }) {
  const { currentUser, likeProject } = useAppData();
  const actorId = currentUser?.id || 'guest';
  const likedBy = Array.isArray(project?.likedBy) ? project.likedBy : [];
  const likesCount = Number(project?.likesCount || 0);
  const isLiked = likedBy.includes(actorId);

  return (
    <button
      type="button"
      className={`btn btn-sm ${isLiked ? 'btn-primary' : 'btn-outline'}`}
      aria-pressed={isLiked}
      onClick={() => likeProject(project.id)}
    >
      {isLiked ? '❤️ Liked' : '🤍 Like'} ({likesCount})
    </button>
  );
}
