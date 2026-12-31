import { useEffect, useState } from 'react';
import { isApiAvailable } from './api/health.ts';

type ApiStatus = 'checking' | 'online' | 'offline';

const STATUS_LABEL: Record<ApiStatus, string> = {
  checking: 'Łączenie…',
  online: 'API gotowe',
  offline: 'API niedostępne',
};

export default function App() {
  const [status, setStatus] = useState<ApiStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();
    void isApiAvailable(controller.signal).then((available) => {
      if (!controller.signal.aborted) {
        setStatus(available ? 'online' : 'offline');
      }
    });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>PDF Insight</h1>
      <p>Wrzuć PDF. Poznaj sedno.</p>
      <p role="status">{STATUS_LABEL[status]}</p>
    </main>
  );
}
