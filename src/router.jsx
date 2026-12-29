// הערת בדיקה (29.12.2026): בראנץ׳ b44/6b324a99, כולל חסימות האדמין (src/lib/admin-policy.js). אפשר למחוק
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { createQueryClient } from "@/lib/query-client";
import { installBackToClose } from "@/lib/back-closes-overlay";

// ״חזור״ בטלפון סוגר חלונית פתוחה באזור המרצה. חייב לרוץ כאן, לפני יצירת הנתב — ראו הסבר ב-back-closes-overlay.js.
installBackToClose();

export function getRouter() {
  const queryClient = createQueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: () => <NotFound />,
    scrollRestoration: true,
  });
  // Provides QueryClientProvider and ships queries fetched during SSR to the browser cache.
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}
