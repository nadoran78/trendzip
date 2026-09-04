type TrendStateProps = {
  title: string;
  description: string;
  onRetry?: () => void;
};

export function TrendLoadingState() {
  return (
    <section className="trend-state" role="status" aria-live="polite">
      <span className="loading-indicator" aria-hidden="true" />
      <p>트렌드를 불러오는 중입니다.</p>
    </section>
  );
}

export function TrendEmptyState({ title, description }: TrendStateProps) {
  return (
    <section className="trend-state" aria-live="polite">
      <p className="trend-state-title">{title}</p>
      <p className="trend-state-description">{description}</p>
    </section>
  );
}

export function TrendErrorState({
  title,
  description,
  onRetry,
}: TrendStateProps) {
  return (
    <section className="trend-state trend-state-error" role="alert">
      <p className="trend-state-title">{title}</p>
      <p className="trend-state-description">{description}</p>
      {onRetry ? (
        <button className="retry-button" type="button" onClick={onRetry}>
          다시 시도
        </button>
      ) : null}
    </section>
  );
}
