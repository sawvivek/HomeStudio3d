import { useMemo } from 'react';
import { groupFinishSamples, type FinishItem } from '../lib/catalog';
import { normalizeHex } from '../lib/colorResolver';

type Props = {
  finishes: FinishItem[];
  perCategory?: number;
};

export default function FinishPalettePreview({ finishes, perCategory = 4 }: Props) {
  const finishSamples = useMemo(
    () => groupFinishSamples(finishes, perCategory),
    [finishes, perCategory]
  );

  if (finishSamples.length === 0) return null;

  return (
    <div className="onboarding-palette-grid">
      {finishSamples.map((group) => (
        <article className="feature" key={group.category}>
          <div className="eyebrow">{group.label}</div>
          <div className="onboarding-swatch-list">
            {group.items.map((item) => {
              const hex = normalizeHex(item.colorHex);
              return (
                <div key={item.id} className="onboarding-swatch-item" title={`${item.name} (${hex})`}>
                  <span className="finish-swatch" style={{ background: hex }} />
                  <span className="onboarding-swatch-meta">
                    <strong>{item.name}</strong>
                    <code className="hex-code">{hex}</code>
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}
