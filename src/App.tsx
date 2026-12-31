import { useState } from 'react';
import { DropZone } from './components/DropZone.tsx';
import { AppError } from './lib/errors.ts';
import { messageFor } from './lib/messages.ts';
import { pickPdf } from './lib/file.ts';
import { extractText, type PdfText } from './lib/pdf.ts';

type State =
  | { stage: 'idle' }
  | { stage: 'extracting'; page: number; pages: number }
  | { stage: 'extracted'; result: PdfText }
  | { stage: 'error'; error: AppError };

export default function App() {
  const [state, setState] = useState<State>({ stage: 'idle' });

  async function handleFiles(files: File[]) {
    try {
      const file = await pickPdf(files);
      setState({ stage: 'extracting', page: 0, pages: 0 });
      const result = await extractText(file, {
        onPage: (page, pages) => setState({ stage: 'extracting', page, pages }),
      });
      setState({ stage: 'extracted', result });
    } catch (error) {
      setState({
        stage: 'error',
        error: error instanceof AppError ? error : new AppError('damaged'),
      });
    }
  }

  return (
    <div className="page">
      <header className="masthead">
        <span className="masthead__name">PDF Insight</span>
        <span className="label">Dokument w pigułce</span>
      </header>
      <main>
        <h1>
          Wrzuć PDF.
          <br />
          Poznaj sedno.
        </h1>
        <DropZone onFiles={(files) => void handleFiles(files)} />
        <div role="status">
          {state.stage === 'extracting' && `Czytam stronę ${state.page} z ${state.pages}`}
          {state.stage === 'extracted' &&
            `Odczytano: ${state.result.pages} str., ${state.result.text.length} znaków`}
        </div>
        {state.stage === 'error' && (
          <div role="alert" className="alert">
            <strong>{messageFor(state.error).title}</strong>
            <span>{messageFor(state.error).hint}</span>
          </div>
        )}
      </main>
    </div>
  );
}
