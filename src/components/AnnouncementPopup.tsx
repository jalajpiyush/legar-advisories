import React, { useEffect, useState } from 'react';
import { X, Sparkles, Bell } from 'lucide-react';
import { useSiteSettings } from '../lib/siteSettings';

// Announcement / offer popup controlled from the Admin Portal (/admin).
// Default is OFF: nothing renders until an admin enables it in site settings,
// so the existing website UI is unchanged by default.
export function AnnouncementPopup() {
  const settings = useSiteSettings();
  // Popup/banner dismiss yaad rakho: wahi content dobara na khule.
  // Content badle (title/message/coupon) to naya popup phir dikhega.
  const [closedKey, setClosedKey] = useState<string | null>(() => {
    try { return localStorage.getItem('la_dismissed_announcement'); } catch { return null; }
  });
  const [bannerClosedKey, setBannerClosedKey] = useState<string | null>(() => {
    try { return localStorage.getItem('la_dismissed_offer_banner'); } catch { return null; }
  });
  const [notification, setNotification] = useState<any>(null);
  const [offer, setOffer] = useState<any>(null);
  const [offerClosedKey, setOfferClosedKey] = useState<string | null>(() => {
    try { return localStorage.getItem('la_dismissed_offer'); } catch { return null; }
  });
  const [dismissedId, setDismissedId] = useState<string | null>(() => {
    try { return localStorage.getItem('la_dismissed_notification_id'); } catch { return null; }
  });

  // Latest active public notification from the Admin Portal.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/notifications')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !Array.isArray(d?.notifications)) return;
        const active = d.notifications
          .filter((n: any) => n && n.active !== false && (n.title || n.message))
          .sort((x: any, y: any) => new Date(y.createdAt || 0).getTime() - new Date(x.createdAt || 0).getTime());
        if (active[0]) setNotification(active[0]);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Latest active offer from the Admin Portal (Coupons & Offers tab).
  useEffect(() => {
    let cancelled = false;
    fetch('/api/offers')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && Array.isArray(d?.offers) && d.offers[0]) setOffer(d.offers[0]); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const accent = settings?.themeAccent;
    if (accent) document.documentElement.style.setProperty('--la-accent', accent);
  }, [settings]);

  const a = settings?.announcement;
  const banner = settings?.offerBanner;
  const announcementKey = a ? [a.title, a.message, a.couponCode].join('|') : '';
  const offerKey = offer ? String(offer.id || [offer.title, offer.message, offer.couponCode].join('|')) : '';
  const bannerKey = banner ? [banner.text, banner.couponCode].join('|') : '';
  const showPopup = closedKey !== announcementKey && a?.enabled && (a.title || a.message);
  const showOffer = !showPopup && offerClosedKey !== offerKey && !!offer && (offer.title || offer.message);
  const showBanner = bannerClosedKey !== bannerKey && banner?.enabled && banner.text;
  const showNotification = !!notification && String(notification.id) !== dismissedId;

  if (!showPopup && !showBanner && !showNotification && !showOffer) return null;

  return (
    <>
      {showBanner && (
        <div className="fixed top-0 inset-x-0 z-[90] bg-neutral-900 text-white text-center text-sm py-2 px-10">
          {banner.text}
          {banner.couponCode && <span className="ml-2 font-semibold tracking-wide">{banner.couponCode}</span>}
          <button
            onClick={() => {
              setBannerClosedKey(bannerKey);
              try { localStorage.setItem('la_dismissed_offer_banner', bannerKey); } catch {}
            }}
            aria-label="Close banner"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {showNotification && (
        <div className="fixed bottom-4 right-4 z-[95] w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-2xl p-5" role="status">
          <button
            onClick={() => {
              const id = String(notification.id);
              setDismissedId(id);
              try { localStorage.setItem('la_dismissed_notification_id', id); } catch {}
            }}
            aria-label="Dismiss notification"
            className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-3 pr-6">
            <div className="shrink-0 w-9 h-9 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              {notification.title && <p className="text-sm font-semibold text-gray-900 dark:text-neutral-100">{notification.title}</p>}
              {notification.message && <p className="mt-1 text-sm text-gray-600 dark:text-neutral-400 leading-relaxed">{notification.message}</p>}
            </div>
          </div>
        </div>
      )}
      {showPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-2xl p-8 text-center">
            <button
              onClick={() => {
                setClosedKey(announcementKey);
                try { localStorage.setItem('la_dismissed_announcement', announcementKey); } catch {}
              }}
              aria-label="Close"
              className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mx-auto w-12 h-12 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            {a.title && <h2 className="text-2xl font-semibold text-gray-900 dark:text-neutral-100">{a.title}</h2>}
            {a.discountText && <p className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">{a.discountText}</p>}
            {a.message && <p className="mt-3 text-sm text-gray-600 dark:text-neutral-400 leading-relaxed">{a.message}</p>}
            {a.couponCode && (
              <div className="mt-4 inline-block rounded-lg border border-dashed border-gray-300 dark:border-neutral-700 px-4 py-2 font-mono font-semibold tracking-widest text-gray-900 dark:text-neutral-100">
                {a.couponCode}
              </div>
            )}
            {a.ctaText && (
              <div className="mt-6">
                <a
                  href={a.ctaUrl || '/pricing'}
                  className="inline-block rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-6 py-3 text-sm font-medium hover:opacity-90"
                >
                  {a.ctaText}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
      {showOffer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-2xl p-8 text-center">
            <button
              onClick={() => {
                setOfferClosedKey(offerKey);
                try { localStorage.setItem('la_dismissed_offer', offerKey); } catch {}
              }}
              aria-label="Close"
              className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mx-auto w-12 h-12 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            {offer.title && <h2 className="text-2xl font-semibold text-gray-900 dark:text-neutral-100">{offer.title}</h2>}
            {offer.discountText && <p className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">{offer.discountText}</p>}
            {offer.message && <p className="mt-3 text-sm text-gray-600 dark:text-neutral-400 leading-relaxed">{offer.message}</p>}
            {offer.couponCode && (
              <div className="mt-4 inline-block rounded-lg border border-dashed border-gray-300 dark:border-neutral-700 px-4 py-2 font-mono font-semibold tracking-widest text-gray-900 dark:text-neutral-100">
                {offer.couponCode}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
