import { normalizeHttpUrl } from '../utils/professionalLinks';

/**
 * Compact LinkedIn, GitHub, and Portfolio external links row for Student & Alumni cards.
 */
export function ProfileCardLinks({ person }) {
  const linkedin = normalizeHttpUrl(person?.linkedinUrl);
  const github = normalizeHttpUrl(person?.githubUrl);
  const portfolio = normalizeHttpUrl(person?.portfolioUrl);

  if (!linkedin && !github && !portfolio) {
    return null;
  }

  return (
    <div className="profile-card-links" aria-label="Professional profile links">
      {linkedin && (
        <a
          href={linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="profile-card-link-chip"
        >
          LinkedIn ↗
        </a>
      )}
      {github && (
        <a
          href={github}
          target="_blank"
          rel="noopener noreferrer"
          className="profile-card-link-chip"
        >
          GitHub ↗
        </a>
      )}
      {portfolio && (
        <a
          href={portfolio}
          target="_blank"
          rel="noopener noreferrer"
          className="profile-card-link-chip"
        >
          Portfolio ↗
        </a>
      )}
    </div>
  );
}
