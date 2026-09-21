import Script from "next/script";
import { GoogleAnalyticsPageView } from "@/components/shared/google-analytics-page-view";
import {
  GA_TRANSPORT_PATH,
  getGaMeasurementId,
  isGaDebugEnabled,
} from "@/lib/analytics/ga-id";

/** Load GA via same-origin proxy so collect hits are not blocked as third-party. */
export function GoogleAnalyticsScripts() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  const debugMode = isGaDebugEnabled();
  const debugConfig = debugMode ? ",\n  debug_mode: true" : "";

  return (
    <>
      <Script
        src={`${GA_TRANSPORT_PATH}/gtag/js?id=${gaId}`}
        strategy="beforeInteractive"
      />
      <Script id="ga-init" strategy="beforeInteractive">
        {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaId)}, {
  send_page_view: true,
  transport_url: window.location.origin + ${JSON.stringify(GA_TRANSPORT_PATH)}${debugConfig}
});
        `.trim()}
      </Script>
    </>
  );
}

export function GoogleAnalyticsPageViewTracker() {
  const gaId = getGaMeasurementId();
  if (!gaId) return null;

  return <GoogleAnalyticsPageView gaId={gaId} />;
}
