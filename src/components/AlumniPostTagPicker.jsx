import { useState } from 'react';
import { ALUMNI_POST_TAGS } from '../data/mockData';
import './AlumniPostTagPicker.css';

/**
 * Interactive tag selector for Alumni posts (preset tags like "Internship" plus custom tags).
 */
export function AlumniPostTagPicker({ selectedTags = [], onChange }) {
  const [customTag, setCustomTag] = useState('');

  const safeSelected = Array.isArray(selectedTags) ? selectedTags : [];
  const allOptions = Array.from(new Set([...ALUMNI_POST_TAGS, ...safeSelected]));

  const toggleTag = (tag) => {
    const exists = safeSelected.some((t) => t.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? safeSelected.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...safeSelected, tag];
    onChange(next);
  };

  const handleAddCustom = () => {
    const trimmed = customTag.trim();
    if (!trimmed) return;
    if (!safeSelected.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...safeSelected, trimmed]);
    }
    setCustomTag('');
  };

  return (
    <div className="form-group alumni-tag-picker">
      <span className="form-label">
        Post Tags <span className="field-optional">(e.g. Internship, Referral, Mentorship)</span>
      </span>
      <div className="alumni-tag-pills" role="group" aria-label="Select post tags">
        {allOptions.map((tag) => {
          const isSelected = safeSelected.some((t) => t.toLowerCase() === tag.toLowerCase());
          return (
            <button
              key={tag}
              type="button"
              className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
              aria-pressed={isSelected}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </button>
          );
        })}
      </div>
      <div className="alumni-custom-tag-row">
        <input
          type="text"
          className="form-input"
          placeholder="Add custom tag (e.g. Summer Internship, Backend)..."
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={handleAddCustom}
        >
          + Add Tag
        </button>
      </div>
    </div>
  );
}

/**
 * Displays hashtags directly below the post caption/about text.
 */
export function PostHashtags({ tags }) {
  const safeTags = Array.isArray(tags) ? tags.filter(Boolean) : [];
  if (safeTags.length === 0) return null;

  return (
    <p className="post-hashtags-line" aria-label="Post hashtags">
      {safeTags.map((tag) => (
        <span key={tag} className="post-hashtag-item">
          #{String(tag).replace(/^#/, '')}
        </span>
      ))}
    </p>
  );
}
