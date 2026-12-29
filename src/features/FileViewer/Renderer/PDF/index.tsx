'use client';

import { Flexbox, Spin } from '@lobehub/ui';
import { type ComponentProps, memo } from 'react';

import AsyncError from '@/components/AsyncError';

import HighlightLayer from './HighlightLayer';
import PdfDocument from './PdfDocument';
import { useChunkHighlights } from './useChunkHighlights';
import { useFetchPDFUrl } from './useFetchPDFUrl';

export interface PDFViewerProps {
  fileId: string;
  /**
   * Overlay the file's retrieval chunks on the pages. Turn off for a file the
   * viewer does not own; see {@link useChunkHighlights}.
   * @default true
   */
  showChunkHighlights?: boolean;
  url: string | null;
}

// A disabled tRPC query still reads its provider. Only library previews mount this component.
const HighlightedDocument = ({
  fileId,
  ...props
}: ComponentProps<typeof PdfDocument> & { fileId: string }) => {
  const dataSource = useChunkHighlights(fileId);

  return (
    <PdfDocument
      {...props}
      renderOverlay={(pageNumber, width) => (
        <HighlightLayer dataSource={dataSource} pageNumber={pageNumber} width={width} />
      )}
    />
  );
};

const PDFViewer = memo<PDFViewerProps>(({ url, fileId, showChunkHighlights = true }) => {
  const readablePDF = useFetchPDFUrl(url);
  const loading = <Spin size="large" />;

  if (readablePDF.error && !readablePDF.url)
    return (
      <AsyncError
        error={readablePDF.error}
        retrying={readablePDF.isValidating}
        onRetry={() => {
          void readablePDF.mutate();
        }}
      />
    );

  if (readablePDF.isLoading)
    return (
      <Flexbox align={'center'} justify={'center'} padding={24}>
        {loading}
      </Flexbox>
    );

  return showChunkHighlights ? (
    <HighlightedDocument file={readablePDF.url} fileId={fileId} loading={loading} />
  ) : (
    <PdfDocument file={readablePDF.url} loading={loading} />
  );
});

export default PDFViewer;
