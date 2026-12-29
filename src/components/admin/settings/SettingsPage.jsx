import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import PaymentKeyEditor from "./PaymentKeyEditor";
import TemplateEditor from "./TemplateEditor";
import ReasonListEditor from "./ReasonListEditor";
import { TEMPLATE_KEYS } from "@/lib/message-templates";
import { REASON_KINDS } from "@/lib/answer-reasons";

// מסך ״הגדרות״: המפתח הקבוע לחלוקת התשלום, ונוסח ההודעות שיוצאות אחרי שיבוץ.
// כל מה שנקבע כאן הוא ברירת המחדל. בחלון השיבוץ ובמסך השליחה אפשר לשנות להזדמנות אחת בלבד.
export default function SettingsPage({ settings }) {
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-8">
      <div>
        <h1 className="text-[28px] font-bold text-foreground">הגדרות</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          כאן קובעים את ברירות המחדל. בכל הרצאה עדיין אפשר לשנות את החלוקה ואת נוסח ההודעה לפני השליחה, רק לאותה הרצאה.
        </p>
      </div>
      <Link to="/settings/values" className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary">
        <div>
          <h2 className="text-[18px] font-bold text-foreground">ערכים ונושאים</h2>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">הוספה, שינוי שם, הסתרה ואיחוד של מה שלקוחות ומרצים בוחרים, ושיוך מרצים.</p>
        </div>
        <ChevronLeft className="h-5 w-5 shrink-0 text-primary" />
      </Link>
      <PaymentKeyEditor initial={settings.tiers} defaults={settings.defaultTiers} />
      <div className="space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-foreground">נוסח ההודעות אחרי שיבוץ</h2>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            המשתנים בסוגריים מתמלאים לבד מפרטי ההרצאה. שורה כמו ״מיקום: {"{{מיקום}}"}״ שאין לה ערך לא תופיע בהודעה.
          </p>
        </div>
        {TEMPLATE_KEYS.map((k) => <TemplateEditor key={k} templateKey={k} initial={settings.templates[k]} />)}
      </div>
      {settings.reasons && (
        <div className="space-y-3">
          <div>
            <h2 className="text-[18px] font-bold text-foreground">סיבות לדוחות</h2>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground">הרשימות שמהן בוחרים סיבה. הדוחות מראים כמה פעמים נבחרה כל סיבה.</p>
          </div>
          {REASON_KINDS.map((k) => <ReasonListEditor key={k} kind={k} initial={settings.reasons[k]} />)}
        </div>
      )}
    </div>
  );
}
