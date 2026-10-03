import { GoogleAnalyticsPageView } from "@/components/shared/google-analytics-page-view";
import { getGaMeasurementId, isGaDebugEnabled } from "@/lib/analytics/ga-id";

/**
 * Load gtag from Google directly. A same-origin proxy makes Analytics
 * geolocate the Vercel server (typically the US) instead of the visitor.
 */
export function GoogleAnalyticsScripts() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  const debugMode = isGaDebugEnabled();
  const debugConfig = debugMode ? ",\n  debug_mode: true" : "";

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
  send_page_view: true${debugConfig}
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
