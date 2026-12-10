import { AtSign, Building2, Globe } from 'lucide-react';
import type { IndustryId } from '../config';
import { displayWebsite } from '../lib/normalize';
import { initials } from '../lib/validation';
import { useOnboarding } from '../state/OnboardingContext';

interface ProfilePreviewProps {
  name: string;
  description: string;
  problem: string;
  pictureUrl: string | null;
  industries: IndustryId[];
  otherIndustry?: string | null;
  website?: string | null;
  instagram?: string | null;
}

export function ProfilePreview({ name, description, problem, pictureUrl, industries, otherIndustry, website, instagram }: ProfilePreviewProps) {
  const { t } = useOnboarding();
  const trimmedName = name.trim();
  const letters = initials(trimmedName);
  const tags = industries.map((id) => (id === 'other' && otherIndustry?.trim() ? otherIndustry.trim() : t.industry.options[id]));

  return (
    <article className="ob-preview" aria-label={t.preview.label}>
      <div className="ob-preview__cover" aria-hidden="true" />
      <div className="ob-preview__body">
        <div className="ob-avatar" aria-hidden="true">
          {pictureUrl ? <img src={pictureUrl} alt="" /> : letters || <Building2 />}
        </div>
        <h2 className="ob-preview__name" data-placeholder={!trimmedName || undefined}>
          {trimmedName || t.preview.namePlaceholder}
        </h2>
        {tags.length > 0 && (
          <ul className="ob-preview__tags">
            {tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        <p className="ob-preview__desc" data-placeholder={!description.trim() || undefined}>
          {description.trim() || t.preview.descriptionPlaceholder}
        </p>
        <div className="ob-preview__problem">
          <h3>{t.preview.problemHeading}</h3>
          <p data-placeholder={!problem.trim() || undefined}>{problem.trim() || t.preview.problemPlaceholder}</p>
        </div>
        {(website || instagram) && (
          <ul className="ob-preview__links">
            {website && (
              <li>
                <Globe aria-hidden="true" />
                {displayWebsite(website)}
              </li>
            )}
            {instagram && (
              <li>
                <AtSign aria-hidden="true" />
                {instagram}
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  );
}
