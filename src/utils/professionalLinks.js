export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const ALLOWED_RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function normalizeHttpUrl(rawValue) {
  const value = (rawValue || '').trim();
  if (!value) return '';
  if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)) {
    return `https://${value}`;
  }
  return value;
}

function validateHttpUrl(rawValue, { protocolMessage, invalidMessage, domainMessage }) {
  const value = normalizeHttpUrl(rawValue);
  if (!value) return { error: '', parsed: null };

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { error: invalidMessage, parsed: null };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: protocolMessage, parsed: null };
  }

  if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
    return { error: domainMessage, parsed: null };
  }

  return { error: '', parsed };
}

export function validateLinkedInUrl(rawValue) {
  const { error, parsed } = validateHttpUrl(rawValue, {
    invalidMessage:
      'Enter a valid LinkedIn URL (e.g., https://www.linkedin.com/in/username).',
    protocolMessage: 'LinkedIn URL must start with https:// or http://.',
    domainMessage:
      'Enter a valid LinkedIn profile URL containing linkedin.com/in/ (e.g., https://www.linkedin.com/in/username).',
  });
  if (error || !parsed) return error;

  const host = parsed.hostname.toLowerCase();
  const isLinkedInHost = host === 'linkedin.com' || host.endsWith('.linkedin.com');
  const hasProfilePath = /^\/(in|pub)\/[^/\s]+/i.test(parsed.pathname);

  if (!isLinkedInHost || !hasProfilePath) {
    return 'Enter a valid LinkedIn profile URL containing linkedin.com/in/ (e.g., https://www.linkedin.com/in/username).';
  }

  return '';
}

export function validatePortfolioUrl(rawValue) {
  return validateHttpUrl(rawValue, {
    invalidMessage: 'Enter a valid portfolio URL (e.g., https://yourname.dev).',
    protocolMessage: 'Portfolio URL must start with https:// or http://.',
    domainMessage: 'Enter a valid portfolio domain (e.g., https://yourname.dev).',
  }).error;
}

export function validateProfessionalLinkSet({ linkedinUrl, githubUrl, portfolioUrl }) {
  const liErr = validateLinkedInUrl(linkedinUrl);
  if (liErr) return { field: 'linkedinUrl', title: 'Invalid LinkedIn URL', message: liErr };
  const ghErr = validateGitHubUrl(githubUrl);
  if (ghErr) return { field: 'githubUrl', title: 'Invalid GitHub URL', message: ghErr };
  const portErr = validatePortfolioUrl(portfolioUrl);
  if (portErr) return { field: 'portfolioUrl', title: 'Invalid Portfolio URL', message: portErr };
  return null;
}

export function validateGitHubUrl(rawValue) {
  const { error, parsed } = validateHttpUrl(rawValue, {
    invalidMessage: 'Enter a valid GitHub URL (e.g., https://github.com/username).',
    protocolMessage: 'GitHub URL must start with https:// or http://.',
    domainMessage: 'Enter a valid GitHub profile URL (e.g., https://github.com/username).',
  });
  if (error || !parsed) return error;

  const host = parsed.hostname.toLowerCase();
  const isGitHubHost = host === 'github.com' || host.endsWith('.github.com');
  const hasProfilePath = parsed.pathname && parsed.pathname !== '/';

  if (!isGitHubHost || !hasProfilePath) {
    return 'Enter a valid GitHub profile URL containing github.com/ (e.g., https://github.com/username).';
  }

  return '';
}

export function validateResumeUrl(rawValue) {
  return validateHttpUrl(rawValue, {
    invalidMessage: 'Enter a valid resume URL starting with https:// or http://.',
    protocolMessage: 'Resume URL must start with https:// or http://.',
    domainMessage: 'Enter a valid resume link domain (e.g., https://drive.google.com/...).',
  }).error;
}

export function validateResumeFile(file) {
  if (!file) {
    return 'Please select a PDF, DOC, or DOCX file.';
  }

  const fileName = (file.name || '').toLowerCase();
  const hasAllowedExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  const hasAllowedMime = !file.type || ALLOWED_RESUME_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasAllowedExt || !hasAllowedMime) {
    return 'Only PDF, DOC, and DOCX files are accepted.';
  }

  if (file.size <= 0) {
    return 'The selected file is empty.';
  }

  if (file.size > MAX_RESUME_BYTES) {
    return 'Resume file must be 5 MB or smaller.';
  }

  return '';
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function dataUrlToBlobUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return null;
  }
  try {
    const [header, base64] = dataUrl.split(',');
    if (!header || !base64) return null;
    const mimeMatch = header.match(/data:([^;]+)/i);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
