import { useRef, useState } from 'react';
import { requestAnalysis } from './api/analyze.ts';
import { DropZone } from './components/DropZone.tsx';
import { ErrorPanel } from './components/ErrorPanel.tsx';
import { History } from './components/History.tsx';
import { Progress } from './components/Progress.tsx';
import { Results } from './components/Results.tsx';
import { pickPdf } from './lib/file.ts';
import { createFlow, type State } from './lib/flow.ts';
import { addToHistory, clearHistory, loadHistory, removeFromHistory } from './lib/history.ts';
import { messageFor } from './lib/messages.ts';
import { extractText } from './lib/pdf.ts';

export default function App() {
  const [state, setState] = useState<State>({ stage: 'idle' });
  const [history, setHistory] = useState(loadHistory);
  const [flow] = useState(() =>
    createFlow({ pick: pickPdf, read: extractText, ask: requestAnalysis }, (next) => {
      setState(next);
      if (next.stage === 'done') setHistory(addToHistory(next.analysis, next.notices));
    }),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="page">
      <header className="masthead">
        <span className="masthead__name">PDF Insight</span>
        <span className="stripes" aria-hidden="true" />
      </header>

      {/* Read aloud by screen readers. Page numbers are left out, they change too often. */}
      <p role="status" className="visually-hidden">
        {announcementFor(state)}
      </p>

      <main>
        {state.stage === 'done' ? (
          <Results
            analysis={state.analysis}
            notices={state.notices}
            onNewFile={() => flow.reset()}
          />
        ) : (
          <>
            <h1 className="hero">
              Wrzuć PDF. <br />
              Poznaj sedno.
            </h1>
            <p className="lead">
              Streszczenie, kwoty, daty i&nbsp;nazwiska z&nbsp;dokumentu w&nbsp;pół minuty.
            </p>
            {state.stage === 'extracting' || state.stage === 'analyzing' ? (
              <Progress state={state} onCancel={() => flow.reset()} />
            ) : (
              <>
                {state.stage === 'error' && (
                  <ErrorPanel
                    error={state.error}
                    canRetry={state.canRetry}
                    onRetry={() => void flow.retry()}
                    onPickOther={() => fileInputRef.current?.click()}
                  />
                )}
                <DropZone inputRef={fileInputRef} onFiles={(files) => void flow.open(files)} />
                {history.length > 0 && (
                  <History
                    entries={history}
                    onOpen={({ analysis, notices }) =>
                      setState({ stage: 'done', analysis, notices })
                    }
                    onRemove={(id) => setHistory(removeFromHistory(id))}
                    onClear={() => {
                      if (!window.confirm('Usunąć całą historię?')) return;
                      setHistory(clearHistory());
                      fileInputRef.current?.focus();
                    }}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function announcementFor(state: State): string {
  switch (state.stage) {
    case 'idle':
      return '';
    case 'extracting':
      return 'Czytam dokument';
    case 'analyzing':
      return 'Wyciągam sedno';
    case 'done':
      return 'Wynik gotowy';
    case 'error':
      return `Błąd: ${messageFor(state.error).title}`;
  }
}
