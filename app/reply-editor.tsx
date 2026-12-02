"use client";

import { useId, useRef, useState } from "react";

export function ReplyEditor({ initialDraft }: { initialDraft: string }) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [status, setStatus] = useState("");

  async function copyReply() {
    try {
      await navigator.clipboard.writeText(draft);
      if (field.current?.value === draft) setStatus("Copied.");
    } catch {
      if (field.current?.value !== draft) return;
      field.current.focus();
      field.current.select();
      setStatus("Text selected. Copy it with your keyboard.");
    }
  }

  return (
    <div className="reply">
      <label htmlFor={id}>Suggested reply</label>
      <textarea
        id={id}
        ref={field}
        rows={3}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setStatus("");
        }}
        placeholder="Review the post and write a reply here."
      />
      <div className="reply-actions">
        <button type="button" onClick={copyReply} disabled={!draft.trim()}>
          Copy reply
        </button>
        <span role="status">{status}</span>
      </div>
    </div>
  );
}
