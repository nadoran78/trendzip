import type { Generation } from '../lib/trend-types';

type GenerationSelectorProps = {
  generation: Generation;
  onChange: (generation: Generation) => void;
};

type ViewTabsProps = {
  active: 'feed' | 'ranking';
  onChange: (view: 'feed' | 'ranking') => void;
};

export function GenerationSelector({
  generation,
  onChange,
}: GenerationSelectorProps) {
  return (
    <div className="generation-selector" aria-label="세대 선택">
      <button
        className={generation === 'TEEN' ? 'is-active teen' : ''}
        type="button"
        aria-pressed={generation === 'TEEN'}
        onClick={() => onChange('TEEN')}
      >
        <span className="tf" aria-hidden="true">🎀</span>
        10대
      </button>
      <button
        className={generation === 'TWENTY' ? 'is-active twenty' : ''}
        type="button"
        aria-pressed={generation === 'TWENTY'}
        onClick={() => onChange('TWENTY')}
      >
        <span className="tf" aria-hidden="true">🍑</span>
        20대
      </button>
    </div>
  );
}

export function ViewTabs({ active, onChange }: ViewTabsProps) {
  return (
    <nav className="view-tabs" aria-label="트렌드 탐색 화면">
      <button
        className={active === 'feed' ? 'is-active' : ''}
        type="button"
        aria-current={active === 'feed' ? 'page' : undefined}
        onClick={() => onChange('feed')}
      >
        오늘의 피드
      </button>
      <button
        className={active === 'ranking' ? 'is-active' : ''}
        type="button"
        aria-current={active === 'ranking' ? 'page' : undefined}
        onClick={() => onChange('ranking')}
      >
        키워드 랭킹
      </button>
    </nav>
  );
}
