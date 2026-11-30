import React from 'react';
import {
  LayoutDashboard,
  Image as ImageIcon,
  FileText,
  FileSpreadsheet,
  FileCode,
  Settings,
  ChevronRight,
  Layers,
  X,
} from 'lucide-react';

export interface ToolShortcut {
  id: string;
  label: string;
  source: string;
  target: string;
  category: 'image' | 'pdf' | 'document' | 'spreadsheet' | 'data';
  action?: 'convert' | 'merge_pdf' | 'split_pdf';
  isStudio?: boolean;
}

interface SidebarProps {
  activeTab: 'convert' | 'tools' | 'settings' | 'pdf-studio';
  selectedPreset: string | null;
  onSelectDashboard: () => void;
  onSelectTool: (source: string, target: string, action?: 'convert' | 'merge_pdf' | 'split_pdf') => void;
  onSelectPdfStudio?: () => void;
  onSelectSettings: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const SIDEBAR_TOOL_GROUPS = [
  {
    category: 'image',
    title: 'IMAGE CONVERSION',
    icon: ImageIcon,
    accentColor: 'text-rose-500 dark:text-rose-400',
    dotBg: 'bg-rose-500',
    tools: [
      { id: 'jpg-to-png', label: 'JPG to PNG', source: 'JPG', target: 'PNG' },
      { id: 'png-to-jpg', label: 'PNG to JPG', source: 'PNG', target: 'JPG' },
      { id: 'webp-to-jpg', label: 'WEBP to JPG', source: 'WEBP', target: 'JPG' },
      { id: 'heic-to-jpg', label: 'HEIC to JPG', source: 'HEIC', target: 'JPG' },
    ],
  },
  {
    category: 'pdf',
    title: 'PDF TOOLS',
    icon: Layers,
    accentColor: 'text-violet-600 dark:text-violet-400',
    dotBg: 'bg-violet-500',
    tools: [
      { id: 'pdf-studio', label: 'PDF Visual Studio', source: 'PDF', target: 'STUDIO', isStudio: true },
      { id: 'pdf-to-md', label: 'PDF to Markdown', source: 'PDF', target: 'MD' },
      { id: 'pdf-to-jpg', label: 'PDF to JPG', source: 'PDF', target: 'JPG' },
      { id: 'jpg-to-pdf', label: 'JPG to PDF', source: 'JPG', target: 'PDF', action: 'merge_pdf' as const },
      { id: 'merge-pdf', label: 'Merge PDF', source: 'PDF', target: 'PDF', action: 'merge_pdf' as const },
      { id: 'split-pdf', label: 'Split PDF', source: 'PDF', target: 'PDF', action: 'split_pdf' as const },
    ],
  },
  {
    category: 'document',
    title: 'DOCUMENT CONVERTER',
    icon: FileText,
    accentColor: 'text-indigo-600 dark:text-indigo-400',
    dotBg: 'bg-indigo-500',
    tools: [
      { id: 'md-to-pdf', label: 'MD to PDF', source: 'MD', target: 'PDF' },
      { id: 'docx-to-pdf', label: 'DOCX to PDF', source: 'DOCX', target: 'PDF' },
      { id: 'pdf-to-docx', label: 'PDF to DOCX', source: 'PDF', target: 'DOCX' },
      { id: 'txt-to-pdf', label: 'TXT to PDF', source: 'TXT', target: 'PDF' },
    ],
  },
  {
    category: 'spreadsheet',
    title: 'SPREADSHEET CONVERTER',
    icon: FileSpreadsheet,
    accentColor: 'text-emerald-600 dark:text-emerald-400',
    dotBg: 'bg-emerald-500',
    tools: [
      { id: 'xlsx-to-csv', label: 'XLSX to CSV', source: 'XLSX', target: 'CSV' },
      { id: 'csv-to-xlsx', label: 'CSV to XLSX', source: 'CSV', target: 'XLSX' },
    ],
  },
  {
    category: 'data',
    title: 'DATA CONVERTER',
    icon: FileCode,
    accentColor: 'text-amber-600 dark:text-amber-400',
    dotBg: 'bg-amber-500',
    tools: [
      { id: 'json-to-csv', label: 'JSON to CSV', source: 'JSON', target: 'CSV' },
      { id: 'csv-to-json', label: 'CSV to JSON', source: 'CSV', target: 'JSON' },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  selectedPreset,
  onSelectDashboard,
  onSelectTool,
  onSelectPdfStudio,
  onSelectSettings,
  isOpenMobile,
  onCloseMobile,
}) => {
  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 sm:w-72 max-w-[85vw] bg-white dark:bg-[#0c1427] text-slate-700 dark:text-slate-300 flex flex-col border-r border-slate-200/90 dark:border-[#1a233a] transition-transform duration-300 ease-in-out overflow-hidden lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-18 sm:h-20 px-4 sm:px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-[#1a233a] shrink-0 bg-white/70 dark:bg-transparent">
          <div
            onClick={() => {
              onSelectDashboard();
              onCloseMobile();
            }}
            className="flex items-center space-x-2.5 cursor-pointer group select-none min-w-0 flex-1 mr-2"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 dark:bg-[#0c1427] text-white flex items-center justify-center shadow-md shadow-blue-500/15 dark:shadow-blue-500/25 ring-1 ring-black/5 dark:ring-white/20 group-hover:scale-105 group-hover:shadow-blue-500/35 transition-all overflow-hidden shrink-0">
              <img src="/logo.png" alt="OmniConvert Logo" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="font-display font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight truncate">
                  OmniConvert
                </span>
                <span className="font-display px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black rounded-lg bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-200/80 dark:border-blue-400/30 shrink-0">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate">Personal Local File Suite</p>
            </div>
          </div>

          {/* Close button on mobile */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 active:bg-slate-200 dark:active:bg-white/15 cursor-pointer shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6 custom-scrollbar scroll-smooth">
          {/* Main Dashboard item */}
          <div>
            <button
              type="button"
              onClick={() => {
                onSelectDashboard();
                onCloseMobile();
              }}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-xl font-display font-bold text-sm transition-all cursor-pointer ${
                activeTab === 'convert' && !selectedPreset
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25 ring-1 ring-blue-500/20 dark:ring-white/10'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-5 h-5 shrink-0" />
              <span>Dashboard</span>
            </button>
          </div>

          {/* Categorized Tool Groups */}
          {SIDEBAR_TOOL_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.category} className="space-y-1.5">
                <div className="px-3.5 text-xs font-display font-bold tracking-wider text-slate-400 uppercase flex items-center space-x-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${group.dotBg}`} />
                  <span>{group.title}</span>
                </div>

                <div className="space-y-0.5">
                  {group.tools.map((tool) => {
                    const isSelected =
                      (tool.isStudio && activeTab === 'pdf-studio') ||
                      (activeTab === 'convert' && selectedPreset === tool.id);

                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          if (tool.isStudio && onSelectPdfStudio) {
                            onSelectPdfStudio();
                          } else {
                            onSelectTool(tool.source, tool.target, tool.action);
                          }
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-display font-medium transition-all cursor-pointer group ${
                          isSelected
                            ? 'bg-gradient-to-r from-blue-600/90 to-indigo-600/90 text-white shadow-sm shadow-blue-600/25 ring-1 ring-blue-500/20 dark:ring-white/10'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <Icon
                            className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                              isSelected
                                ? 'text-white'
                                : `${group.accentColor} group-hover:text-slate-900 dark:group-hover:text-white`
                            }`}
                          />
                          <span>{tool.label}</span>
                        </div>
                        {tool.isStudio ? (
                          <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-2xs">
                            Studio
                          </span>
                        ) : isSelected ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Footer Item: Settings & Options */}
        <div className="p-4 border-t border-slate-200/80 dark:border-[#1a233a] shrink-0 bg-slate-50/80 dark:bg-[#0a1120]">
          <button
            type="button"
            onClick={() => {
              onSelectSettings();
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-display text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              <Settings className="w-4.5 h-4.5 text-slate-400 dark:text-slate-400" />
              <span>Settings & Options</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </button>
        </div>
      </aside>
    </>
  );
};
