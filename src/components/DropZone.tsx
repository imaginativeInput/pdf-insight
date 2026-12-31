import { useEffect, useState } from 'react';

interface DropZoneProps {
  onFiles: (files: File[]) => void;
}

/** A real file input stretched over the whole zone, so click, keyboard and drop all work. */
export function DropZone({ onFiles }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    // Without this, a file dropped next to the zone would open in the tab.
    const keepPageOpen = (event: DragEvent) => event.preventDefault();
    window.addEventListener('dragover', keepPageOpen);
    window.addEventListener('drop', keepPageOpen);
    return () => {
      window.removeEventListener('dragover', keepPageOpen);
      window.removeEventListener('drop', keepPageOpen);
    };
  }, []);

  function submit(list: FileList | null) {
    const files = [...(list ?? [])];
    if (files.length > 0) onFiles(files);
  }

  return (
    <div
      className="dropzone"
      data-over={isDragOver || undefined}
      onDragOver={() => setIsDragOver(true)}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragOver(false);
        submit(event.dataTransfer.files);
      }}
    >
      <input
        id="pdf-file"
        type="file"
        accept=".pdf,application/pdf"
        aria-describedby="pdf-file-limits pdf-file-privacy"
        onChange={(event) => {
          submit(event.target.files);
          // Lets the same file be picked again.
          event.target.value = '';
        }}
      />
      <span className="dropzone__moon" aria-hidden="true" />
      <label htmlFor="pdf-file" className="dropzone__label">
        {isDragOver ? 'Puść plik' : 'Wrzuć PDF'}
      </label>
      <span id="pdf-file-limits" className="label">
        Kliknij lub przeciągnij · maks.&nbsp;10&nbsp;MB
      </span>
      <span id="pdf-file-privacy" className="dropzone__privacy">
        Tekst dokumentu trafia do zewnętrznej usługi AI. Sam plik zostaje u Ciebie.
      </span>
    </div>
  );
}
