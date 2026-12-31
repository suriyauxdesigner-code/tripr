// Turns the plain Capacitor Android project into the Tripr app. Run after "npx cap add android".
// Adds permissions, the app icon and opening screen, the version number and the signing key.
import fs from 'node:fs';
import sharp from 'sharp';

const A = 'android/app/src/main/', R = A + 'res/';
const read = f => fs.readFileSync(f, 'utf8');
const edit = (f, ...pairs) => { let t = read(f); for (const [a, b] of pairs) { if (!t.includes(a)) throw new Error(`${f} has no ${a}`); t = t.replace(a, () => b); } fs.writeFileSync(f, t); };
const write = (f, t) => { fs.mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(f, t); };

// Permissions: location (for "Use my location"), and nothing else the app doesn't use.
edit(A + 'AndroidManifest.xml',
  ['    <!-- Permissions -->', `    <!-- Permissions -->
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
    <queries>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="upi" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
    </queries>`],
  ['android:allowBackup="true"', 'android:allowBackup="false"'],
  ['android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"']);

// Icons: white mountains and sun on the Tripr sunset gradient.
const fg = (s, pad) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512"><g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})"><path d="M96 360 L200 196 L262 282 L304 232 L416 360 Z" fill="#fff"/><circle cx="352" cy="160" r="34" fill="#fff"/></g></svg>`);
const full = (s, round) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F26A2E"/><stop offset="1" stop-color="#B83A0B"/></linearGradient></defs>${round ? '<circle cx="256" cy="256" r="256" fill="url(#g)"/>' : '<rect width="512" height="512" rx="112" fill="url(#g)"/>'}<path d="M116 352 L208 206 L263 283 L300 238 L396 352 Z" fill="#fff"/><circle cx="342" cy="172" r="30" fill="#fff"/></svg>`);
for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  const o = R + 'mipmap-' + d + '/';
  await sharp(fg(Math.round(s * 2.25), 112)).png().toFile(o + 'ic_launcher_foreground.png');
  await sharp(full(s, false)).png().toFile(o + 'ic_launcher.png');
  await sharp(full(s, true)).png().toFile(o + 'ic_launcher_round.png');
}
write(R + 'drawable/ic_launcher_bg.xml', `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"><gradient android:angle="315" android:startColor="#F26A2E" android:endColor="#B83A0B" /></shape>
`);
for (const f of ['ic_launcher.xml', 'ic_launcher_round.xml']) edit(R + 'mipmap-anydpi-v26/' + f, ['@color/ic_launcher_background', '@drawable/ic_launcher_bg']);

// Opening screen: the icon on the brand colour, then straight into the app.
edit(R + 'values/styles.xml', ['<item name="android:background">@drawable/splash</item>', `<item name="windowSplashScreenBackground">#E04A0B</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`]);
write(R + 'values/colors.xml', '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="colorPrimary">#E04A0B</color><color name="colorPrimaryDark">#B83A0B</color><color name="colorAccent">#E04A0B</color></resources>\n');

// Version and signing. The same key every time, so a new version installs over the old one.
const n = +process.env.BUILD || 1;
edit('android/variables.gradle', ['minSdkVersion = 23', 'minSdkVersion = 26']);
edit('android/app/build.gradle',
  ['versionCode 1', 'versionCode ' + n],
  ['versionName "1.0"', 'versionName "2.' + n + '"'],
  ['    buildTypes {', "    signingConfigs { release { storeFile file(System.getenv('KEYSTORE')); storePassword System.getenv('KEYPASS'); keyAlias 'tripr'; keyPassword System.getenv('KEYPASS') } }\n    buildTypes {"],
  ['            minifyEnabled false', '            signingConfig signingConfigs.release\n            minifyEnabled false']);
console.log('Android project ready: version 2.' + n);
