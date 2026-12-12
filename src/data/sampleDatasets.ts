import type { DatasetBundle, DeviceCategory, PageViewRecord, SessionRecord } from '../types/analytics';

/**
 * Deterministic PRNG (Mulberry32) so generated CSV datasets produce identical,
 * reproducible numbers on every load and in downloaded CSV files.
 */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rng: () => number, items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let threshold = rng() * total;
  for (const item of items) {
    threshold -= item.weight;
    if (threshold <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

interface PresetConfig {
  id: string;
  name: string;
  sourceLabel: string;
  description: string;
  seed: number;
  year: number;
  monthIndex: number; // 0-indexed (9 = October, 10 = November)
  daysInMonth: number;
  totalSessions: number;
  mobileWeight: number;
  desktopWeight: number;
  tabletWeight: number;
  sources: Array<{ value: string; weight: number; engagementBoost: number }>;
  productPages: Array<{ path: string; title: string; weight: number }>;
  cartDropMobile: number;
  cartDropDesktop: number;
  productToCartMobile: number;
  productToCartDesktop: number;
}

function generateDataset(config: PresetConfig): DatasetBundle {
  const rng = createRng(config.seed);
  const sessions: SessionRecord[] = [];
  const pageViews: PageViewRecord[] = [];

  const monthStr = String(config.monthIndex + 1).padStart(2, '0');
  const userPoolSize = Math.round(config.totalSessions * 0.69);

  // Build day weights (weekdays slightly higher, mid-month campaign lift)
  const dayWeights: Array<{ value: number; weight: number }> = [];
  for (let d = 1; d <= config.daysInMonth; d++) {
    const dt = new Date(Date.UTC(config.year, config.monthIndex, d));
    const dow = dt.getUTCDay();
    let w = dow === 0 || dow === 6 ? 0.82 : 1.08;
    if (d >= 14 && d <= 17) w *= 1.24; // mid-month campaign traffic
    if (d >= 26 && d <= 28) w *= 1.12; // end-of-month push
    dayWeights.push({ value: d, weight: w });
  }

  let eventCounter = 1;

  for (let i = 1; i <= config.totalSessions; i++) {
    const sessionId = `S-${config.seed % 100}${String(i).padStart(5, '0')}`;
    const userNum = Math.floor(Math.pow(rng(), 0.82) * userPoolSize) + 1;
    const userId = `U-${String(userNum).padStart(5, '0')}`;

    const day = pickWeighted(rng, dayWeights);
    const dayStr = String(day).padStart(2, '0');
    const date = `${config.year}-${monthStr}-${dayStr}`;

    const hour = Math.floor(rng() * 24);
    const minute = Math.floor(rng() * 60);
    const second = Math.floor(rng() * 60);
    const startTs = new Date(Date.UTC(config.year, config.monthIndex, day, hour, minute, second));

    const device: DeviceCategory = pickWeighted(rng, [
      { value: 'Mobile', weight: config.mobileWeight },
      { value: 'Desktop', weight: config.desktopWeight },
      { value: 'Tablet', weight: config.tabletWeight },
    ]);

    const sourcePick = pickWeighted(
      rng,
      config.sources.map((s) => ({ value: s, weight: s.weight }))
    );
    const source = sourcePick.value;

    // Determine journey sequence
    const journey: Array<{ path: string; title: string; timeSec: number }> = [];

    // Decide landing page: ~74% start at Home, ~18% land directly on a product/catalog page, ~8% land on search/shipping
    const landingRoll = rng();
    const chosenProduct = pickWeighted(
      rng,
      config.productPages.map((p) => ({ value: p, weight: p.weight }))
    );

    const isMobile = device === 'Mobile';
    const isDesktop = device === 'Desktop';

    // Base engagement factor by device & source
    const engFactor =
      (isDesktop ? 1.18 : isMobile ? 0.86 : 1.0) * sourcePick.engagementBoost;

    // Step 1: Landing
    if (landingRoll < 0.74) {
      const homeTime = Math.max(
        4,
        Math.round((isDesktop ? 36 : 24) * (0.4 + rng() * 1.4) * sourcePick.engagementBoost)
      );
      journey.push({ path: '/', title: 'Home', timeSec: homeTime });

      // Bounce probability on home page
      const proceedToCatalogProb = Math.min(0.86, Math.max(0.32, 0.71 * engFactor));
      if (rng() < proceedToCatalogProb) {
        // Optional browse /products listing before specific product
        if (rng() < 0.44) {
          journey.push({
            path: '/products',
            title: 'All Products',
            timeSec: Math.round((isDesktop ? 42 : 28) * (0.5 + rng() * 1.1)),
          });
        }
        journey.push({
          path: chosenProduct.path,
          title: chosenProduct.title,
          timeSec: Math.round((isDesktop ? 68 : 44) * (0.45 + rng() * 1.25)),
        });

        // Occasionally view a second product
        if (rng() < 0.24) {
          const secondProduct = pickWeighted(
            rng,
            config.productPages.map((p) => ({ value: p, weight: p.weight }))
          );
          if (secondProduct.path !== chosenProduct.path) {
            journey.push({
              path: secondProduct.path,
              title: secondProduct.title,
              timeSec: Math.round((isDesktop ? 52 : 34) * (0.4 + rng() * 1.1)),
            });
          }
        }

        // Product -> Cart
        const prodToCartProb = isMobile
          ? config.productToCartMobile
          : isDesktop
          ? config.productToCartDesktop
          : (config.productToCartMobile + config.productToCartDesktop) / 2;

        if (rng() < prodToCartProb * Math.min(1.15, sourcePick.engagementBoost)) {
          journey.push({
            path: '/cart',
            title: 'Shopping Cart',
            timeSec: Math.round((isDesktop ? 46 : 31) * (0.5 + rng() * 1.1)),
          });

          // Some visitors check shipping & returns from cart and leave
          if (rng() < 0.14) {
            journey.push({
              path: '/shipping-returns',
              title: 'Shipping & Returns',
              timeSec: Math.round(38 * (0.5 + rng())),
            });
          }

          // Cart -> Checkout
          const cartKeepProb = 1 - (isMobile ? config.cartDropMobile : isDesktop ? config.cartDropDesktop : 0.48);
          if (rng() < cartKeepProb) {
            journey.push({
              path: '/checkout',
              title: 'Checkout',
              timeSec: Math.round((isDesktop ? 76 : 54) * (0.5 + rng() * 1.1)),
            });

            // Checkout -> Order Confirmed
            const completeProb = isDesktop ? 0.74 : isMobile ? 0.56 : 0.65;
            if (rng() < completeProb) {
              journey.push({
                path: '/order-confirmed',
                title: 'Order Confirmed',
                timeSec: Math.round(28 * (0.6 + rng() * 0.8)),
              });
            }
          }
        } else if (rng() < 0.16) {
          // Leaves product to inspect shipping or search
          journey.push(
            rng() < 0.55
              ? { path: '/shipping-returns', title: 'Shipping & Returns', timeSec: Math.round(24 + rng() * 30) }
              : { path: '/search', title: 'Site Search', timeSec: Math.round(18 + rng() * 26) }
          );
        }
      } else if (rng() < 0.14) {
        journey.push({
          path: '/about',
          title: 'About Store',
          timeSec: Math.round(22 + rng() * 34),
        });
      }
    } else if (landingRoll < 0.92) {
      // Direct product landing (e.g. from Paid Social or Organic Search)
      const isShortBounce = rng() > Math.min(0.84, 0.56 * engFactor);
      const pdpTime = isShortBounce
        ? Math.round(5 + rng() * 9)
        : Math.round((isDesktop ? 62 : 39) * (0.5 + rng() * 1.2));

      journey.push({
        path: chosenProduct.path,
        title: chosenProduct.title,
        timeSec: pdpTime,
      });

      if (!isShortBounce) {
        if (rng() < 0.35) {
          journey.push({ path: '/products', title: 'All Products', timeSec: Math.round(28 + rng() * 36) });
        }
        const addProb = isMobile ? config.productToCartMobile * 0.92 : config.productToCartDesktop * 0.95;
        if (rng() < addProb) {
          journey.push({ path: '/cart', title: 'Shopping Cart', timeSec: Math.round(28 + rng() * 38) });
          const cartKeepProb = 1 - (isMobile ? config.cartDropMobile : config.cartDropDesktop);
          if (rng() < cartKeepProb) {
            journey.push({ path: '/checkout', title: 'Checkout', timeSec: Math.round(48 + rng() * 55) });
            if (rng() < (isDesktop ? 0.72 : 0.54)) {
              journey.push({ path: '/order-confirmed', title: 'Order Confirmed', timeSec: Math.round(22 + rng() * 20) });
            }
          }
        }
      }
    } else {
      // Land on search or shipping page
      const startOnSearch = rng() < 0.65;
      journey.push(
        startOnSearch
          ? { path: '/search', title: 'Site Search', timeSec: Math.round(14 + rng() * 28) }
          : { path: '/shipping-returns', title: 'Shipping & Returns', timeSec: Math.round(16 + rng() * 34) }
      );
      if (rng() < 0.45 * engFactor) {
        journey.push({
          path: chosenProduct.path,
          title: chosenProduct.title,
          timeSec: Math.round(34 + rng() * 48),
        });
      }
    }

    // Compute session aggregates from exact page views
    let totalEngagementSec = 0;
    let runningTs = startTs.getTime();
    let converted = false;

    journey.forEach((step, idx) => {
      totalEngagementSec += step.timeSec;
      if (step.path === '/order-confirmed') converted = true;

      pageViews.push({
        event_id: `PV-${String(eventCounter++).padStart(6, '0')}`,
        session_id: sessionId,
        user_id: userId,
        date,
        timestamp: new Date(runningTs).toISOString(),
        page_path: step.path,
        page_title: step.title,
        step_order: idx + 1,
        time_on_page_sec: step.timeSec,
        device_category: device,
      });

      runningTs += step.timeSec * 1000;
    });

    // GA4 engaged session criteria: >= 2 page views OR >= 10s engagement time OR converted
    // Single-page quick exits under 18s (or 1-page non-engaged) count as bounces
    const engaged = journey.length >= 2 || totalEngagementSec >= 18 || converted;

    sessions.push({
      session_id: sessionId,
      user_id: userId,
      date,
      session_start: startTs.toISOString(),
      device_category: device,
      traffic_source: source,
      engagement_time_sec: totalEngagementSec,
      engaged_session: engaged,
      bounced: !engaged,
      converted,
      landing_page: journey[0].path,
      exit_page: journey[journey.length - 1].path,
    });
  }

  return {
    id: config.id,
    name: config.name,
    sourceLabel: config.sourceLabel,
    description: config.description,
    sessions,
    pageViews,
  };
}

let cachedPresets: DatasetBundle[] | null = null;

export function getSampleDatasets(): DatasetBundle[] {
  if (cachedPresets) return cachedPresets;

  const googleMerchOct = generateDataset({
    id: 'google-merch-oct-2026',
    name: 'Google Merchandise Store — Oct 2026',
    sourceLabel: 'web_sessions.csv & page_views.csv (GA4 Demo Schema)',
    description:
      'One full month (Oct 1 – Oct 31, 2026) of e-commerce web traffic mirroring the Google Merchandise Store GA4 demo structure.',
    seed: 202610,
    year: 2026,
    monthIndex: 9, // October
    daysInMonth: 31,
    totalSessions: 3640,
    mobileWeight: 59,
    desktopWeight: 37,
    tabletWeight: 4,
    sources: [
      { value: 'Organic Search', weight: 38, engagementBoost: 1.15 },
      { value: 'Direct', weight: 25, engagementBoost: 1.02 },
      { value: 'Paid Social', weight: 20, engagementBoost: 0.72 },
      { value: 'Email', weight: 9, engagementBoost: 1.26 },
      { value: 'Referral', weight: 5, engagementBoost: 0.96 },
      { value: 'Paid Search', weight: 3, engagementBoost: 1.08 },
    ],
    productPages: [
      { path: '/products/cloud-hoodie', title: 'Cloud Fleece Hoodie', weight: 38 },
      { path: '/products/insulated-tumbler', title: 'Insulated Stainless Tumbler', weight: 32 },
      { path: '/products/canvas-tote', title: 'Heavyweight Canvas Tote', weight: 19 },
      { path: '/products/desk-mat', title: 'Wool Desk Mat', weight: 11 },
    ],
    productToCartMobile: 0.36,
    productToCartDesktop: 0.51,
    cartDropMobile: 0.66,
    cartDropDesktop: 0.36,
  });

  const northwindNov = generateDataset({
    id: 'northwind-gear-nov-2026',
    name: 'Northwind Outdoor Gear — Nov 2026',
    sourceLabel: 'web_sessions.csv & page_views.csv (Retail Benchmark)',
    description:
      'One full month (Nov 1 – Nov 30, 2026) of seasonal retail traffic with high Paid Search volume and checkout friction.',
    seed: 202611,
    year: 2026,
    monthIndex: 10, // November
    daysInMonth: 30,
    totalSessions: 2980,
    mobileWeight: 63,
    desktopWeight: 33,
    tabletWeight: 4,
    sources: [
      { value: 'Organic Search', weight: 34, engagementBoost: 1.14 },
      { value: 'Paid Search', weight: 27, engagementBoost: 0.84 },
      { value: 'Direct', weight: 21, engagementBoost: 1.05 },
      { value: 'Paid Social', weight: 10, engagementBoost: 0.68 },
      { value: 'Email', weight: 8, engagementBoost: 1.28 },
    ],
    productPages: [
      { path: '/products/alpine-pack', title: 'Alpine Daypack 28L', weight: 40 },
      { path: '/products/trail-shell', title: 'Waterproof Trail Shell', weight: 31 },
      { path: '/products/merino-beanie', title: 'Merino Ridge Beanie', weight: 18 },
      { path: '/products/titanium-mug', title: 'Titanium Camp Mug', weight: 11 },
    ],
    productToCartMobile: 0.42,
    productToCartDesktop: 0.55,
    cartDropMobile: 0.71,
    cartDropDesktop: 0.41,
  });

  cachedPresets = [googleMerchOct, northwindNov];
  return cachedPresets;
}
