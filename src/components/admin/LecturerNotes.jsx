import { useEffect, useState, useCallback, useRef } from "react";
import { Loader2, Trash2, Plus, Check, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

export function LecturerNotes({ lecturerId, lecturerDbId }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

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

  // יצירת הערה חדשה — Enter או כפתור הוספה (שמירה מפורשת, לא אוטומטית).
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
              <EditableNote key={n.id} note={n} onChange={load} onDelete={handleDelete} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// הערה קיימת — עריכה ישירה עם שמירה אוטומטית (דבאונס 800ms). התאריך המקורי נשמר.
function EditableNote({ note, onChange, onDelete }) {
  const [value, setValue] = useState(note.note);
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error
  const timerRef = useRef(null);
  const inFlightRef = useRef(null);
  const savedValueRef = useRef(note.note);

  // סנכרון כשהרשימה נטענת מחדש.
  useEffect(() => {
    setValue(note.note);
    savedValueRef.current = note.note;
    setStatus("idle");
  }, [note.note, note.id]);

  useEffect(() => {
    if (value === savedValueRef.current) return;
    setStatus("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const trimmed = value.trim();
      if (!trimmed) return;
      if (inFlightRef.current) return;
      inFlightRef.current = (async () => {
        try {
          await base44.entities.LecturerNote.update(note.id, { note: trimmed });
          savedValueRef.current = trimmed;
          setStatus("saved");
          setTimeout(() => setStatus("idle"), 1500);
        } catch {
          setStatus("error");
        } finally {
          inFlightRef.current = null;
        }
      })();
    }, 800);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="flex gap-3 rounded-xl border border-border bg-muted/30 p-3">
      <div className="min-w-0 flex-1">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={Math.min(6, Math.max(1, value.split("\n").length))}
          className="w-full resize-y rounded-[8px] border border-transparent bg-background/0 px-1 py-0.5 text-[15px] text-foreground outline-none transition-colors focus:border-primary focus:bg-background"
        />
        <div className="mt-1.5 flex items-center gap-2 text-[12px] text-muted-foreground">
          {note.created_by_name && <span className="font-medium">{note.created_by_name}</span>}
          <span>·</span>
          <span>{formatNoteDate(note.created_date)}</span>
          <NoteStatus status={status} />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2">
        <button
          onClick={() => onDelete(note.id)}
          className="text-muted-foreground/50 transition-colors hover:text-destructive"
          aria-label="מחק הערה"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function NoteStatus({ status }) {
  if (status === "saving")
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> שומר…
      </span>
    );
  if (status === "saved")
    return (
      <span className="inline-flex items-center gap-1 font-medium text-green-600">
        <Check className="h-3 w-3" /> נשמר
      </span>
    );
  if (status === "error")
    return (
      <span className="inline-flex items-center gap-1 font-medium text-destructive">
        <AlertCircle className="h-3 w-3" /> שגיאה
      </span>
    );
  return null;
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