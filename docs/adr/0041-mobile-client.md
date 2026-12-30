# Mobile client

The mobile app is `apps/mobile` on Expo with Expo Router, for iOS and Android phones; an iPad runs the phone layout. It mirrors the platform for learners, except the PDF package and other users' public profiles, which open in the web platform signed in through a one-time token. Business rules stay in the backend and the shared packages (ADR-0012, ADR-0014); the app only adds native presentation and device concerns. It is online-only like the web (ADR-0016).

## Interface

Reusable native components live in `packages/mobile-ui`, never in the app, as compound components (ADR-0015). They prefer native controls through `@expo/ui`, use heroui-native for complex components that `@expo/ui` lacks, and build simple ones ourselves on Uniwind with design tokens shared with the web. Navigation uses native tabs: Start, Pisemny, Ustny, Źródła and Profil; a study kind the path does not include shows that it is unavailable and offers to extend access, as in V1. Sessions and exams open full screen. The theme follows the system with a manual switch.

Rich content is rendered natively from the schema (ADR-0019), tested against the shared fixtures. An element the installed app does not support shows a short message with "Otwórz w przeglądarce", which opens the same content on the platform; this is the fallback ADR-0019 left open.

## Storage and sign-in

Two MMKV stores hold local data: an encrypted one for the session and account data, and a plain one for interface settings and caches. The encryption key is a random 256-bit key created on first launch and kept only in the Keychain or Keystore, available after first unlock on this device only. A missing key or a failed decryption clears the encrypted store and signs out instead of crashing; signing out clears it too.

Sign-in uses Better Auth with its Expo plugin on that storage: an e-mail code, native Google sign-in and native Sign in with Apple, both with an ID token. Apple is also offered on the web, so an account created with Apple on a phone, often with a private relay address, keeps one identity across clients (ADR-0011).

## Versions and releases

The app sends its platform and version with every request. A public client configuration endpoint returns the minimum and recommended version per platform, and a request from a version below the minimum gets `426` with `client_upgrade_required`, shown as one update screen with a store link. People with the `admin` role set the versions in admin with a history. A released version stays supported for at least 30 days after its successor, except for security fixes (ADR-0014).

Builds run as local EAS builds in GitHub Actions and reach the stores through EAS Submit. EAS Update delivers JavaScript updates on `staging` and `production` channels, with the runtime version taken from the native fingerprint, so a native change never arrives over the air. Development, staging and production variants have separate app identifiers. Native crashes go to Sentry without personal data; product events are the same as on the web (ADR-0022).

V2 ships as an update of the V1 store apps (`pro.inzynier.app`), keeping their listings, ratings and installs, at the cut-over from V1; before that it is tested through TestFlight and Google Play internal testing on the staging variant. Store reviewers get an account created in admin by an `admin` with a one-time code valid for 14 days, recorded in the history, instead of a fixed code in configuration.

Logic and components are tested with Jest and React Native Testing Library; critical flows run in Maestro on an Android emulator in CI and on an iOS simulator before a release.

Mobile follows ADR-0002, ADR-0006 and ADR-0008 for regular priorities, oral subcategory navigation, two-part answers and known chamber and session details. Preserve the existing filters and shared progress.

For protected delivery, cache isolation, accessible copying and risk challenges follow ADR-0042. Mobile release depends on #472.
