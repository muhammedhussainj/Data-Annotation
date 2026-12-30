import { useEffect, useState } from 'react';
import { AlertCircle, Download, FileText, Loader2 } from 'lucide-react';
import { fetchProtectedBlob } from '../lib/api';
import { formatBytes } from '../types';

interface PdfViewerProps {
  url: string;
  fileName?: string;
  fileSize?: number;
}

export function PdfViewer({ url, fileName = 'document.pdf', fileSize }: PdfViewerProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    fetchProtectedBlob(url, false)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to preview PDF.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [url]);

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    try {
      const blob = await fetchProtectedBlob(url, true);
      const linkUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = linkUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(linkUrl), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-surface-elevated border border-line flex items-center justify-center text-accent shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">{fileName}</p>
            <p className="text-xs text-ink-muted tabular-nums">
              PDF Document{fileSize ? ` · ${formatBytes(fileSize)}` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {downloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          Download PDF
        </button>
      </div>

      <div className="bg-canvas min-h-[460px] flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-ink-muted py-16">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
            <p className="text-sm">Loading secure PDF preview...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 text-center px-6 py-16 max-w-md">
            <AlertCircle className="w-6 h-6 text-rose-400" />
            <p className="text-sm text-rose-300">{error}</p>
          </div>
        ) : blobUrl ? (
          <iframe
            src={`${blobUrl}#toolbar=1&navpanes=0`}
            title={fileName}
            className="w-full h-[640px] border-0 bg-slate-900"
          />
        ) : null}
      </div>
    </div>
  );
}
