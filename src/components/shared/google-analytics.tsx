import { GoogleAnalyticsPageView } from "@/components/shared/google-analytics-page-view";
import {
  GA_LOADER_PATH,
  GA_TRANSPORT_PATH,
  getGaMeasurementId,
  isGaDebugEnabled,
} from "@/lib/analytics/ga-id";

/** Plain SSR scripts + same-origin proxy so hits are not blocked as third-party. */
export function GoogleAnalyticsScripts() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  const debugMode = isGaDebugEnabled();
  const debugConfig = debugMode ? ",\n  debug_mode: true" : "";

  return (
    <>
      <script
        async
        src={`${GA_LOADER_PATH}?id=${gaId}`}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaId)}, {
  send_page_view: true,
  transport_url: window.location.origin + ${JSON.stringify(GA_TRANSPORT_PATH)}${debugConfig}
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
