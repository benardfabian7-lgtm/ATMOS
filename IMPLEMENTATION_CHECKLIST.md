# ATMOS 5.0 Implementation Checklist

## Completed
- [x] Project reconnaissance
- [x] Next.js / TypeScript foundation
- [x] Modular architecture
- [x] Premium responsive bento dashboard
- [x] Live Open-Meteo current weather and forecasts
- [x] Browser geolocation with explicit consent
- [x] Reverse geocoding
- [x] Location search
- [x] Environmental Experience Engine foundation
- [x] Air-quality integration
- [x] Explainable basic weather insights
- [x] Favorites and unit settings
- [x] Header Favorites drawer with cached conditions and selected-location state
- [x] Single Settings entry point in the header
- [x] Seven-section Settings control center
- [x] Local-data privacy controls
- [x] Native/fallback share action and Open Graph preview image
- [x] Canonical URL support for configured domains and Vercel deployments
- [x] ATMOS primary wordmark, compact mark, SVG icon, and Apple touch icon
- [x] Automated unit tests
- [x] Desktop and mobile browser smoke tests
- [x] Search history
- [x] Offline and cached-data recovery
- [x] Time-format preferences
- [x] Persistent automatic/light/dark themes
- [x] Persistent km/h, m/s, and mph wind conversions
- [x] Reduced-motion preferences
- [x] Independently scrolling Settings drawer with background scroll lock
- [x] Focus containment and return for open panels
- [x] ATMOS SVG brandmark and app favicon
- [x] Mobile Settings access
- [x] Official US National Weather Service alert integration
- [x] Production build

## Partially implemented
- Advanced charts: hourly and daily comparisons are implemented as accessible visual rows, not chart-library canvases.
- Motion: CSS transitions and reduced-motion support are implemented; GSAP orchestration is deferred.
- Three.js: deferred because it would not improve the present weather experience enough to justify performance cost.

## Architectural decisions
- Open-Meteo is the primary forecast, geocoding, and air-quality provider.
- External data is normalized before reaching components.
- Local time is derived from API timezone and location-local values.
- Advanced 3D and GSAP dependencies are deferred until they provide measurable value.
- Vitest provides pure-engine and formatting regression coverage without adding a large browser-test dependency.

## API limitations
- Open-Meteo does not provide a dedicated current-site reverse-geocoding endpoint; browser location is supplemented with Nominatim reverse geocoding.
- Weather alerts require a region-authoritative provider and are not fabricated.
- Official alerts outside the United States remain unsupported until an authoritative regional provider is added.
- Public deployment requires Vercel account authorization and a production domain; the current workspace has no Vercel CLI login or domain configured.

## Verification
- Lint: passing with no warnings.
- TypeScript: `npx tsc --noEmit` passing.
- Unit tests: 3 files, 15 tests passing.
- Browser tests: 26 desktop/mobile Playwright tests passing, including Settings scrolling, theme/unit persistence, Favorites, sharing, metadata, privacy, and location permissions.
- Production build: passing; Next.js warns that no `metadataBase` is configured in this local environment. Set `NEXT_PUBLIC_SITE_URL` or deploy with a Vercel domain to emit production social-image URLs.
- Deployment: not published; Vercel account authorization and a production domain are not configured in this workspace.
