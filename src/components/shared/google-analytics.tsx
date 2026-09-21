import { GoogleAnalyticsPageView } from "@/components/shared/google-analytics-page-view";
import {
  getGaMeasurementId,
  isGaDebugEnabled,
} from "@/lib/analytics/ga-id";

/** Inline gtag in SSR HTML so page views fire before React hydration. */
export function GoogleAnalyticsScripts() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  const debugMode = isGaDebugEnabled();

  return (
    <>
      <script
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaId)}, {
  send_page_view: true${debugMode ? ", debug_mode: true" : ""}
});
          `.trim(),
        }}
      />
    </>
  );
}

export function GoogleAnalyticsPageViewTracker() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  return <GoogleAnalyticsPageView gaId={gaId} />;
}
