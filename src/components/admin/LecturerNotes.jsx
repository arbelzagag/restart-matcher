import { useEffect, useState, useCallback } from "react";
import { Loader2, Trash2, Plus, Pencil, Check, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

export function LecturerNotes({ lecturerId, lecturerDbId }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const load = useCallback(async () => {
    if (!lecturerDbId) {
      setLoading(false);
      setNotes([]);
      return;
    }
    setLoading(true);
    try {
      const page = await base44.entities.LecturerNote.filter(
        { lecturer_id: lecturerDbId },
        { sort: "-created_date", limit: 200 }
      );
      setNotes(page?.items || []);
    } catch {
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [lecturerDbId]);

  useEffect(() => { load(); }, [load]);

  const authorName = user?.full_name || user?.email || "אדמין";

  const submitNote = async () => {
    const trimmed = text.trim();
    if (!trimmed || !lecturerDbId || saving) return;
    setSaving(true);
    try {
      await base44.entities.LecturerNote.create({
        lecturer_id: lecturerDbId,
        note: trimmed,
        created_by_name: authorName,
      });
      setText("");
      await load();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitNote();
    }
  };

  const startEdit = (n) => {
    setEditingId(n.id);
    setEditText(n.note);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const saveEdit = async (id) => {
    const trimmed = editText.trim();
    if (!trimmed || editSaving) return;
    setEditSaving(true);
    try {
      await base44.entities.LecturerNote.update(id, { note: trimmed });
      setEditingId(null);
      setEditText("");
      await load();
    } catch {
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await base44.entities.LecturerNote.delete(id);
      await load();
    } catch {
    }
  };

  if (!lecturerDbId) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-5 text-center text-[14px] text-muted-foreground">
        הערות זמינות לאחר יצירת רשומת מרצה במסד.
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-[16px] font-bold text-foreground">הערות ותיעוד</h2>

      {/* טופס הוספה — Enter לשמירה, Shift+Enter לשורה חדשה */}
      <div className="mb-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="הוסף הערה פנימית… (Enter לשמירה, Shift+Enter לשורה חדשה)"
          rows={2}
          className="w-full resize-y rounded-[10px] border border-border bg-background px-3 py-2.5 text-[15px] text-foreground outline-none transition-colors focus:border-primary"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={submitNote}
            disabled={!text.trim() || saving}
            className="btn-primary"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            הוסף הערה
          </button>
        </div>
      </div>

      {/* רשימת הערות — גובה מוגבל עם גלילה פנימית */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      ) : notes.length === 0 ? (
        <p className="py-6 text-center text-[14px] text-muted-foreground">עדיין אין הערות</p>
      ) : (
        <div className="max-h-[320px] overflow-y-auto pl-1">
          <div className="space-y-2.5">
            {notes.map((n) => (
              <div key={n.id} className="flex gap-3 rounded-xl border border-border bg-muted/30 p-3">
                <div className="min-w-0 flex-1">
                  {editingId === n.id ? (
                    <div>
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={2}
                        autoFocus
                        className="w-full resize-y rounded-[8px] border border-border bg-background px-3 py-2 text-[15px] text-foreground outline-none focus:border-primary"
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => saveEdit(n.id)}
                          disabled={!editText.trim() || editSaving}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground disabled:opacity-40"
                        >
                          {editSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          שמור
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[13px] font-semibold text-muted-foreground hover:bg-accent"
                        >
                          <X className="h-3.5 w-3.5" /> ביטול
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="whitespace-pre-wrap break-words text-[15px] text-foreground">{n.note}</p>
                      <div className="mt-1.5 flex items-center gap-2 text-[12px] text-muted-foreground">
                        {n.created_by_name && <span className="font-medium">{n.created_by_name}</span>}
                        <span>·</span>
                        <span>{formatNoteDate(n.created_date)}</span>
                      </div>
                    </>
                  )}
                </div>
                {editingId !== n.id && (
                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      onClick={() => startEdit(n)}
                      className="text-muted-foreground/50 transition-colors hover:text-primary"
                      aria-label="ערוך הערה"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(n.id)}
                      className="text-muted-foreground/50 transition-colors hover:text-destructive"
                      aria-label="מחק הערה"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function formatNoteDate(d) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleString("he-IL", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem",
    });
  } catch {
    return String(d);
  }
}

export default LecturerNotes;