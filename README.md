# Tripr

Plan trips with friends: places that suit the month and where you live, a day-by-day plan, tickets, shared money, photos and memories. Mobile app & web app.

- **Android app:** [download tripr.apk](https://github.com/suriyauxdesigner-code/tripr/releases/latest/download/tripr.apk) (Android 8 or newer). Open the link on your phone, then tap Install.
- Everything is saved on the phone. Back up or move to a new phone from Profile → Back up everything.
- Tripr doesn't sell tickets. Flights, stays and trains open Google Flights, Skyscanner, Kayak, Booking.com, Airbnb and IRCTC with the search filled in.
- Ask Tripr runs on the phone (no paid AI).
- Place photos: Wikimedia Commons, credited in the app (Profile → About Tripr).

## Build

```
npm ci
npm run photos   # downloads place photos from Wikimedia Commons
npm run build    # web app in dist/
```

The **Android app** action on GitHub builds and signs the APK, tries it on a virtual phone and publishes a release. The signing key lives in a draft release called `signing-key`: never publish or delete it, or updates won't install over the old app.
