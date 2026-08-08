# Notes / Future Ideas

## Apple Health sync (deferred)

HealthKit is a native iOS API with no web/JS bridge — a web app (this one) can't read
it directly no matter how it's built. Two real paths:

1. **Native wrapper** (Capacitor + a HealthKit plugin, shipped via Xcode/TestFlight or
   the App Store). The "correct" way, but a genuinely separate project: Apple Developer
   account, native build toolchain, app review, ongoing native maintenance.
2. **Webhook + Health Auto Export / Shortcuts automation** (recommended for personal
   use). Add one API route that accepts a steps/exercise/weight payload, then use the
   free "Health Auto Export" app (or a manual Shortcuts automation) to POST HealthKit
   data to it on a schedule. No native app needed; periodic rather than instant.

Revisit when there's appetite for it — start with option 2.
