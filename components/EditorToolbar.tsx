"use client";

import type { Editor } from "@tiptap/react";

type ToolbarButtonProps = {
  onClick: () => void;
  isActive?: boolean;
  "aria-label": string;
  children: React.ReactNode;
  disabled: boolean;
};

function ToolbarButton({
  onClick,
  isActive,
  "aria-label": ariaLabel,
  children,
  disabled,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={isActive}
      className={[
        "rounded px-2 py-1 text-sm font-medium transition-colors",
        isActive
          ? "bg-gray-800 text-white"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function Separator() {
  return <div aria-hidden className="w-px h-5 bg-gray-200 mx-0.5 self-center" />;
}

export default function EditorToolbar({ editor }: { editor: Editor | null }) {
  const disabled = !editor;

  function btn(
    label: React.ReactNode,
    ariaLabel: string,
    command: () => void,
    isActive?: boolean
  ) {
    return (
      <ToolbarButton
        key={ariaLabel}
        aria-label={ariaLabel}
        onClick={command}
        isActive={isActive}
        disabled={disabled}
      >
        {label}
      </ToolbarButton>
    );
  }

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex flex-wrap items-center gap-0.5 p-1.5 border-b border-gray-200 bg-gray-50 rounded-t-lg"
    >
      {/* Group 1: inline emphasis */}
      {btn(<strong>B</strong>, "Bold", () => editor?.chain().focus().toggleBold().run(), editor?.isActive("bold"))}
      {btn(<em>I</em>, "Italic", () => editor?.chain().focus().toggleItalic().run(), editor?.isActive("italic"))}

      <Separator />

      {/* Group 2: headings + paragraph */}
      {btn("H1", "Heading 1", () => editor?.chain().focus().toggleHeading({ level: 1 }).run(), editor?.isActive("heading", { level: 1 }))}
      {btn("H2", "Heading 2", () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), editor?.isActive("heading", { level: 2 }))}
      {btn("H3", "Heading 3", () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), editor?.isActive("heading", { level: 3 }))}
      {btn("¶", "Paragraph", () => editor?.chain().focus().setParagraph().run(), editor?.isActive("paragraph"))}

      <Separator />

      {/* Group 3: list */}
      {btn("• List", "Bullet list", () => editor?.chain().focus().toggleBulletList().run(), editor?.isActive("bulletList"))}

      <Separator />

      {/* Group 4: code */}
      {btn(<code className="font-mono text-xs">code</code>, "Inline code", () => editor?.chain().focus().toggleCode().run(), editor?.isActive("code"))}
      {btn(<code className="font-mono text-xs">Block</code>, "Code block", () => editor?.chain().focus().toggleCodeBlock().run(), editor?.isActive("codeBlock"))}

      <Separator />

      {/* Group 5: horizontal rule */}
      {btn("—", "Horizontal rule", () => editor?.chain().focus().setHorizontalRule().run())}
    </div>
  );
}
