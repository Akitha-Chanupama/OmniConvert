import React, { useEffect, useState } from 'react';
import {
  Trash2,
  Clipboard,
  History,
  Eye,
  Download,
  UploadCloud,
  Layers,
  FileText,
} from 'lucide-react';
import { HeroBanner } from '../components/dashboard/HeroBanner';
import { QuickActions } from '../components/dashboard/QuickActions';
import { FileDropzone } from '../components/FileDropzone';
import { FileCard } from '../components/FileCard';
import { ConversionSettings } from '../components/ConversionSettings';
import { ConversionResult } from '../components/ConversionResult';
import { ErrorMessage } from '../components/ErrorMessage';
import { PreviewModal } from '../components/PreviewModal';
import type {
  BatchConversionResponse,
  ConversionHistoryItem,
  ConversionOptions,
  ConvertedFileInfo,
  FormatsResponse,
  UploadedFileItem,
} from '../types';
import { ConversionApi } from '../services/conversionApi';
import { getFileExtension, formatBytes } from '../utils/formatters';
import { getSettings, subscribeSettings } from '../utils/settingsStore';
import { playSuccessChime, playErrorChime } from '../utils/soundEffects';
import { addStoredHistory } from '../utils/historyStore';

interface HomePageProps {
  onNavigateToTools?: () => void;
  onOpenPdfStudio?: (file?: File) => void;
  presetTarget?: string | null;
  presetSource?: string | null;
  presetAction?: 'convert' | 'merge_pdf' | 'split_pdf' | null;
  onClearPreset?: () => void;
  externalFiles?: File[] | null;
  onClearExternalFiles?: () => void;
  onQueueChange?: (count: number) => void;
  clearQueueTrigger?: number;
  onOpenPasteSnippet?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigateToTools,
  onOpenPdfStudio,
  presetTarget,
  presetSource,
  presetAction,
  onClearPreset,
  externalFiles,
  onClearExternalFiles,
  onQueueChange,
  clearQueueTrigger,
  onOpenPasteSnippet,
}) => {
  const [formatsData, setFormatsData] = useState<FormatsResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const totalRawSizeBytes = React.useMemo(() => files.reduce((acc, f) => acc + f.size, 0), [files]);
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [mergePdf, setMergePdf] = useState(false);
  const [options, setOptions] = useState<ConversionOptions>(() => {
    const cur = getSettings();
    return {
      quality: cur.defaultQuality,
      preserve_aspect_ratio: cur.preserveAspectRatio,
    };
  });

  const [isConverting, setIsConverting] = useState(false);
  const [conversionResult, setConversionResult] = useState<BatchConversionResponse | null>(null);
  const [conversionError, setConversionError] = useState<string | null>(null);
  const [history, setHistory] = useState<ConversionHistoryItem[]>([]);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  // Preview Modal State
  const [previewModal, setPreviewModal] = useState<{
    filename: string;
    downloadUrl: string;
    fileSizeBytes?: number;
    isOpen: boolean;
    originalUrl?: string;
    originalSizeBytes?: number;
    originalFilename?: string;
  } | null>(null);

  // Load formats on mount
  useEffect(() => {
    let isMounted = true;
    ConversionApi.getFormats()
      .then((data) => {
        if (isMounted) setFormatsData(data);
      })
      .catch((err) => {
        if (isMounted) {
          setApiError(
            `Could not connect to conversion backend API: ${err.message}. Please verify the backend service is running and accessible.`
          );
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync settings when modified from Settings page
  useEffect(() => {
    const unsubscribe = subscribeSettings((newSettings) => {
      setOptions((prev) => ({
        ...prev,
        quality: newSettings.defaultQuality,
        preserve_aspect_ratio: newSettings.preserveAspectRatio,
      }));
    });
    return unsubscribe;
  }, []);

  // Handle preset if provided
  useEffect(() => {
    if (presetTarget) {
      setSelectedTarget(presetTarget.toUpperCase());
    }
    if (
      presetAction === 'merge_pdf' ||
      (presetSource?.toUpperCase() === 'JPG' && presetTarget?.toUpperCase() === 'PDF')
    ) {
      setSelectedTarget('PDF');
      setMergePdf(true);
      setOptions((prev) => ({ ...prev, split_pdf: false }));
    } else if (presetAction === 'split_pdf') {
      setSelectedTarget('PDF');
      setMergePdf(false);
      setOptions((prev) => ({ ...prev, split_pdf: true }));
    }
  }, [presetTarget, presetSource, presetAction]);

  // Handle file addition
  const handleFilesSelected = (newFiles: File[]) => {
    const items: UploadedFileItem[] = newFiles.map((file) => {
      const ext = getFileExtension(file.name);
      let previewUrl: string | undefined;
      const isImg =
        file.type.startsWith('image/') ||
        ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif', 'svg', 'ico', 'avif', 'tiff'].includes(
          ext.toLowerCase()
        );
      if (isImg) {
        previewUrl = URL.createObjectURL(file);
      }
      return {
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        name: file.name,
        size: file.size,
        detectedExt: ext,
        previewUrl,
      };
    });

    setFiles((prev) => [...prev, ...items]);
    setConversionResult(null);
    setConversionError(null);
  };

  // Consume external files dropped via GlobalDropOverlay
  useEffect(() => {
    if (externalFiles && externalFiles.length > 0) {
      handleFilesSelected(externalFiles);
      onClearExternalFiles?.();
    }
  }, [externalFiles, onClearExternalFiles]);

  // Notify parent of queue count
  useEffect(() => {
    onQueueChange?.(files.length);
  }, [files.length, onQueueChange]);

  // Respond to clearQueueTrigger from Command Palette
  useEffect(() => {
    if (clearQueueTrigger && clearQueueTrigger > 0) {
      handleClearAll();
    }
  }, [clearQueueTrigger]);

  // Clipboard Paste support (Ctrl + V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        const pastedFiles = Array.from(e.clipboardData.files);
        handleFilesSelected(pastedFiles);
        setPasteNotice(`Added ${pastedFiles.length} file(s) from clipboard!`);
        setTimeout(() => setPasteNotice(null), 3500);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, []);

  // Re-ordering files
  const handleMoveFileUp = (index: number) => {
    if (index <= 0) return;
    setFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index - 1];
      copy[index - 1] = temp;
      return copy;
    });
  };

  const handleMoveFileDown = (index: number) => {
    if (index >= files.length - 1) return;
    setFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index + 1];
      copy[index + 1] = temp;
      return copy;
    });
  };

  // Select target format for an individual file
  const handleSelectFileTarget = (fileId: string, newTarget: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, customTarget: newTarget.toUpperCase() } : f))
    );
  };

  // Remove individual file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  // Clear all files
  const handleClearAll = () => {
    files.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setFiles([]);
    setSelectedTarget('');
    setConversionResult(null);
    setConversionError(null);
  };

  // Determine available target formats (intersect across queue)
  const availableTargets: string[] = React.useMemo(() => {
    if (!formatsData || files.length === 0) return [];

    const uniqueExts = Array.from(new Set(files.map((f) => f.detectedExt.toLowerCase())));
    if (uniqueExts.length === 1) {
      return formatsData.formats[uniqueExts[0]] || [];
    }

    // Intersect common targets across all file types
    const formatLists = uniqueExts.map((ext) => formatsData.formats[ext] || []);
    if (formatLists.length === 0) return [];
    return formatLists.reduce((acc, curr) => acc.filter((item) => curr.includes(item)));
  }, [formatsData, files]);

  // Set default target when targets update
  useEffect(() => {
    if (availableTargets.length > 0) {
      if (!availableTargets.some((t) => t.toUpperCase() === selectedTarget.toUpperCase())) {
        setSelectedTarget(availableTargets[0].toUpperCase());
      }
    }
  }, [availableTargets, selectedTarget]);

  const isAllInputImages =
    files.length > 0 &&
    files.every((f) =>
      ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'tiff', 'tif', 'gif', 'ico', 'heic', 'heif'].includes(
        f.detectedExt.toLowerCase()
      )
    );
  const isInputImage =
    files.length > 0
      ? isAllInputImages
      : ['JPG', 'JPEG', 'PNG', 'WEBP', 'BMP'].includes((presetSource || '').toUpperCase());

  const isAllInputPdfs = files.length > 0 && files.every((f) => f.detectedExt.toLowerCase() === 'pdf');
  const isInputPdf =
    files.length > 0 ? isAllInputPdfs : (presetSource || '').toUpperCase() === 'PDF';

  const isMultiPdf = files.length > 1 && isAllInputPdfs;
  const isMultiImage = files.length > 1 && isAllInputImages;
  const canMergeIntoPdf = (isMultiPdf || isMultiImage) && selectedTarget.toUpperCase() === 'PDF';

  // Automatically default mergePdf to true when multiple images or multiple PDFs are queued with target PDF
  useEffect(() => {
    if (canMergeIntoPdf && selectedTarget.toUpperCase() === 'PDF') {
      setMergePdf(true);
    }
  }, [canMergeIntoPdf, selectedTarget]);

  // Trigger conversion (supports unified batch or per-file multi-format parallel conversion)
  const handleConvert = async () => {
    if (files.length === 0) return;

    setIsConverting(true);
    setConversionError(null);

    try {
      // Group files by effective target
      const groups: { [target: string]: File[] } = {};
      for (const f of files) {
        const tgt = (f.customTarget || selectedTarget || 'PDF').toLowerCase();
        if (!groups[tgt]) groups[tgt] = [];
        groups[tgt].push(f.file);
      }

      const uniqueTargets = Object.keys(groups);
      if (uniqueTargets.length === 0) {
        throw new Error('Please select an output format.');
      }

      const shouldMerge =
        mergePdf && canMergeIntoPdf && uniqueTargets.length === 1 && uniqueTargets[0] === 'pdf';

      // Execute conversions in parallel for each target group
      const results = await Promise.all(
        uniqueTargets.map((tgt) =>
          ConversionApi.convertFiles(groups[tgt], tgt, options, shouldMerge)
        )
      );

      const allItems = results.flatMap((r) => r.items);
      const combinedRes: BatchConversionResponse = {
        success: results.every((r) => r.success),
        message:
          results.length === 1
            ? results[0].message
            : `Successfully converted ${allItems.length} file(s) across ${results.length} format types.`,
        conversion_id: results[0].conversion_id,
        is_zip: results.length === 1 ? results[0].is_zip : false,
        download_url:
          results.length === 1 ? results[0].download_url : allItems[0]?.download_url || '',
        items: allItems,
      };

      setConversionResult(combinedRes);

      // Play success chime
      playSuccessChime();

      const matchingFile = files.find(
        (f) => f.name.toLowerCase() === allItems[0]?.original_filename?.toLowerCase()
      );

      // Persist to local history store
      addStoredHistory({
        id: combinedRes.conversion_id,
        originalNames: files.map((f) => f.name),
        convertedFilename:
          allItems.length === 1
            ? allItems[0].converted_filename
            : `${files[0].name.split('.')[0]}_converted_batch`,
        targetFormat: uniqueTargets.map((t) => t.toUpperCase()).join(', '),
        downloadUrl: combinedRes.download_url,
        fileSizeBytes: allItems.reduce((acc, curr) => acc + curr.file_size_bytes, 0),
        originalSizeBytes: matchingFile?.size,
        isZip: combinedRes.is_zip,
      });

      // Auto-download result if preference is enabled
      if (getSettings().autoDownload && combinedRes.download_url) {
        try {
          const downloadLink = document.createElement('a');
          downloadLink.href = combinedRes.download_url;
          downloadLink.setAttribute('download', '');
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
        } catch (e) {
          console.warn('Auto-download was blocked or failed:', e);
        }
      }

      // Add to session history
      const historyEntry: ConversionHistoryItem = {
        id: combinedRes.conversion_id,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        originalNames: files.map((f) => f.name),
        convertedFilename:
          allItems.length === 1
            ? allItems[0].converted_filename
            : `${files[0].name.split('.')[0]}_converted_batch`,
        targetFormat: uniqueTargets.map((t) => t.toUpperCase()).join(', '),
        downloadUrl: combinedRes.download_url,
        fileSizeBytes: allItems.reduce((acc, curr) => acc + curr.file_size_bytes, 0),
        isZip: combinedRes.is_zip,
        originalSizeBytes: matchingFile?.size,
        originalUrl: matchingFile?.previewUrl,
        originalFilename: matchingFile?.name,
      };
      setHistory((prev) => [historyEntry, ...prev.slice(0, 9)]);
    } catch (err: any) {
      playErrorChime();
      setConversionError(err.message || 'Conversion failed. Please try again.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleReset = () => {
    handleClearAll();
  };

  const handleSelectQuickAction = (
    _source: string,
    target: string,
    action?: 'convert' | 'merge_pdf' | 'split_pdf'
  ) => {
    setSelectedTarget(target.toUpperCase());
    if (target.toUpperCase() === 'PDF' || action === 'merge_pdf') {
      setMergePdf(true);
    }
  };

  const handlePreviewConverted = (item: ConvertedFileInfo) => {
    const originalFile = files.find(
      (f) => f.name.toLowerCase() === item.original_filename.toLowerCase()
    );

    setPreviewModal({
      filename: item.converted_filename,
      downloadUrl: item.download_url,
      fileSizeBytes: item.file_size_bytes,
      isOpen: true,
      originalUrl: originalFile?.previewUrl,
      originalSizeBytes: originalFile?.size,
      originalFilename: originalFile?.name || item.original_filename,
    });
  };

  const handlePreviewUploaded = (item: UploadedFileItem) => {
    if (item.previewUrl) {
      setPreviewModal({
        filename: item.name,
        downloadUrl: item.previewUrl,
        fileSizeBytes: item.size,
        isOpen: true,
      });
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* Hero Banner Section */}
      <HeroBanner />

      {/* Preset / Mode Activation Banner */}
      {(presetSource || presetAction) && (
        <div className="p-3.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-200/90 dark:border-blue-800/80 rounded-2xl text-blue-900 dark:text-blue-300 text-xs font-bold flex items-center justify-between shadow-2xs ring-1 ring-blue-500/10">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
            <span>
              {presetAction === 'split_pdf'
                ? 'Mode Active: Split PDF — drop a multi-page PDF to extract individual pages.'
                : presetAction === 'merge_pdf'
                ? 'Mode Active: Merge PDF — drop multiple PDFs or images to compile into one document.'
                : `Preset Active: ${presetSource?.toUpperCase()} → ${presetTarget?.toUpperCase()} conversion.`}
            </span>
          </div>
          {onClearPreset && (
            <button
              type="button"
              onClick={onClearPreset}
              className="px-2 py-1 bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg text-[11px] font-bold border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}

      {/* Paste notification pill */}
      {pasteNotice && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center space-x-2 shadow-sm animate-in fade-in slide-in-from-top-2">
          <Clipboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>{pasteNotice}</span>
        </div>
      )}

      {/* API Connection Warning if backend unreachable */}
      {apiError && (
        <div className="w-full">
          <ErrorMessage message={apiError} />
        </div>
      )}

      {/* Conversion error banner */}
      {conversionError && (
        <div className="w-full">
          <ErrorMessage message={conversionError} />
        </div>
      )}

      {/* Main 2-Column Split Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column (7 Columns): Upload Stage & File Queue + Quick Actions */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Dropzone Card */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4.5 sm:p-7 shadow-xs ring-1 ring-black/[0.04] dark:ring-white/[0.06] backdrop-blur-sm space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Select or Drop Files
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500">
                    Upload one or more files to convert in parallel or merge
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end space-x-2 w-full sm:w-auto">
                <span className="font-display px-2.5 sm:px-3 py-1 sm:py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  {files.length} file{files.length === 1 ? '' : 's'} selected
                </span>
                {files.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={isConverting}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                    title="Clear all uploaded files"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <FileDropzone onFilesSelected={handleFilesSelected} disabled={isConverting} />

            {/* Quick Action: Paste Snippet Trigger */}
            {files.length === 0 && onOpenPasteSnippet && (
              <div className="flex justify-center -mt-1 pb-1">
                <button
                  type="button"
                  onClick={onOpenPasteSnippet}
                  className="flex items-center space-x-2 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:scale-[1.02] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  <span>Or paste raw text, Markdown, or JSON directly</span>
                </button>
              </div>
            )}

            {/* Selected Files Queue */}
            {files.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                {/* Active Merge into PDF Banner */}
                {mergePdf && canMergeIntoPdf && selectedTarget.toUpperCase() === 'PDF' && (
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 text-xs text-blue-700 dark:text-blue-300 shadow-2xs">
                    <div className="flex items-center space-x-2">
                      <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-bold">
                        Merging {files.length} {isMultiImage ? 'images' : 'documents'} into 1 single PDF
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-blue-600/80 dark:text-blue-400/80 hidden sm:inline">
                      Use ↑ ↓ on each file card to adjust page order
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                  <span>File Queue</span>
                  {files.length > 1 && (
                    <span className="text-[11px] font-normal normal-case text-blue-600 dark:text-blue-400">
                      Use reorder controls to adjust page sequence
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar overscroll-contain scroll-smooth">
                  {files.map((item, idx) => (
                    <FileCard
                      key={item.id}
                      item={item}
                      index={idx}
                      pageBadge={
                        mergePdf && canMergeIntoPdf && selectedTarget.toUpperCase() === 'PDF'
                          ? `Page ${idx + 1}`
                          : undefined
                      }
                      targetFormat={item.customTarget || selectedTarget}
                      availableTargets={
                        formatsData?.formats[item.detectedExt.toLowerCase()] || availableTargets
                      }
                      onSelectTarget={(tgt) => handleSelectFileTarget(item.id, tgt)}
                      onRemove={handleRemoveFile}
                      onMoveUp={() => handleMoveFileUp(idx)}
                      onMoveDown={() => handleMoveFileDown(idx)}
                      canMoveUp={idx > 0}
                      canMoveDown={idx < files.length - 1}
                      onPreview={handlePreviewUploaded}
                      onOpenPdfStudio={onOpenPdfStudio}
                      disabled={isConverting}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Popular Quick Actions Hub */}
          <QuickActions
            onSelectAction={handleSelectQuickAction}
            onNavigateToTools={onNavigateToTools}
            onOpenPdfStudio={onOpenPdfStudio}
          />
        </div>

        {/* Right Column (5 Columns): Sticky Conversion Studio & Result */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          {conversionResult ? (
            <ConversionResult
              result={conversionResult}
              onReset={handleReset}
              onPreview={handlePreviewConverted}
              originalFiles={files}
            />
          ) : (
            <ConversionSettings
              availableTargets={availableTargets}
              selectedTarget={selectedTarget}
              onSelectTarget={(t) => setSelectedTarget(t)}
              options={options}
              onChangeOptions={setOptions}
              onConvert={handleConvert}
              isConverting={isConverting}
              canMergeIntoPdf={canMergeIntoPdf}
              isMultiPdf={isMultiPdf}
              isMultiImage={isMultiImage}
              isInputImage={isInputImage}
              isInputPdf={isInputPdf}
              mergePdf={mergePdf}
              onToggleMergePdf={setMergePdf}
              filesCount={files.length}
              disabled={files.length === 0}
              totalRawSizeBytes={totalRawSizeBytes}
            />
          )}

          {/* Session Activity Hub (Recent Conversions) */}
          {history.length > 0 && (
            <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 space-y-3 shadow-xs ring-1 ring-black/[0.04] dark:ring-white/[0.06] backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                <div className="flex items-center space-x-2">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  <span>Session History ({history.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer font-semibold text-[11px]"
                >
                  Clear
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-60 overflow-y-auto custom-scrollbar overscroll-contain scroll-smooth">
                {history.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between">
                    <div className="min-w-0 pr-3">
                      <p
                        className="font-bold font-display text-slate-800 dark:text-slate-200 truncate"
                        title={item.convertedFilename}
                      >
                        {item.convertedFilename}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {item.timestamp} • {formatBytes(item.fileSizeBytes)} •{' '}
                        <span className="font-bold text-blue-600 dark:text-blue-400 uppercase">
                          {item.targetFormat}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center space-x-1 shrink-0">
                      {!item.isZip && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewModal({
                              filename: item.convertedFilename,
                              downloadUrl: item.downloadUrl,
                              fileSizeBytes: item.fileSizeBytes,
                              isOpen: true,
                              originalUrl: item.originalUrl,
                              originalSizeBytes: item.originalSizeBytes,
                              originalFilename: item.originalFilename,
                            })
                          }
                          className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-white bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                          title="Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <a
                        href={ConversionApi.getFullDownloadUrl(item.downloadUrl)}
                        download={item.convertedFilename}
                        className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Preview Modal with Before / After Image Compression Comparison */}
      {previewModal && (
        <PreviewModal
          filename={previewModal.filename}
          downloadUrl={previewModal.downloadUrl}
          fileSizeBytes={previewModal.fileSizeBytes}
          isOpen={previewModal.isOpen}
          onClose={() => setPreviewModal(null)}
          originalUrl={previewModal.originalUrl}
          originalSizeBytes={previewModal.originalSizeBytes}
          originalFilename={previewModal.originalFilename}
        />
      )}
    </div>
  );
};
