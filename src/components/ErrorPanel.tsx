import type { AppError } from '../lib/errors.ts';
import { messageFor } from '../lib/messages.ts';
import { useFocusOn } from './useFocusOn.ts';

interface ErrorPanelProps {
  error: AppError;
  canRetry: boolean;
  onRetry: () => void;
  onPickOther: () => void;
}

export function ErrorPanel({ error, canRetry, onRetry, onPickOther }: ErrorPanelProps) {
  const headingRef = useFocusOn<HTMLHeadingElement>(error);
  const { title, hint } = messageFor(error);
  return (
    <section className="alert">
      <h2 ref={headingRef} tabIndex={-1} className="alert__title">
        <span className="label">Błąd</span>
        {title}
      </h2>
      <p>{hint}</p>
      <div className="actions">
        {canRetry && (
          <button type="button" className="button button--main" onClick={onRetry}>
            Spróbuj ponownie
          </button>
        )}
        <button type="button" className="button" onClick={onPickOther}>
          Wybierz inny plik
        </button>
      </div>
    </section>
  );
}
