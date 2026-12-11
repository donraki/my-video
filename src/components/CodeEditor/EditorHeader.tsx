"use client";

import { ClipboardPaste, Trash2 } from "lucide-react";
import React, { useState } from "react";
import { CopyButton } from "./CopyButton";

interface EditorHeaderProps {
  filename: string;
  code: string;
  onClear?: () => void;
  onPasteCode?: (newCode: string) => void;
  disabled?: boolean;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  filename,
  code,
  onClear,
  onPasteCode,
  disabled = false,
}) => {
  const [pasted, setPasted] = useState(false);

  const handlePaste = async () => {
    if (!onPasteCode || disabled) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onPasteCode(text);
        setPasted(true);
        setTimeout(() => setPasted(false), 1500);
      }
    } catch {
      // Fallback if clipboard permission is blocked
    }
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-background-editor-header border-b border-accent">
      <span className="text-xs text-muted-foreground font-mono">
        {filename}
      </span>
      <div className="flex items-center gap-2">
        {onPasteCode && (
          <button
            type="button"
            onClick={handlePaste}
            disabled={disabled}
            title="Replace editor content with clipboard code"
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 transition-colors disabled:opacity-50"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            {pasted ? "Pasted!" : "Paste"}
          </button>
        )}
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            disabled={disabled || !code}
            title="Clear all code"
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
        <CopyButton text={code} />
      </div>
    </div>
  );
};
