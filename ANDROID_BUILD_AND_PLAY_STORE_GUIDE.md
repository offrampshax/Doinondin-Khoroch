# Doinondin Khoroch — Windows Android Build & Google Play Store Guide

This guide covers building, testing, signing, and publishing **Doinondin Khoroch** (`com.doinondinkhoroch.app`) on Windows using Android Studio and Capacitor.

---

## 1. Windows Development Prerequisites

1. **Node.js 22 LTS** (`node -v` >= 20.19)
2. **Android Studio** (latest stable, Ladybug / Meerkat or newer) with:
   - Android SDK Platform **35** (Android 15)
   - Android SDK Build-Tools **35.x**
   - Android SDK Platform-Tools (`adb`)
   - Bundled **JDK 17** (or JDK 21)
3. Install project dependencies and sync Capacitor:
   ```powershell
   npm install
   npm run android:sync
   ```

---

## 2. Running on a Physical Android Phone (Windows)

1. On your Android smartphone or tablet:
   - Open **Settings → About phone** and tap **Build number** 7 times to enable **Developer options**.
   - Open **Settings → System → Developer options** and enable **USB debugging**.
2. Connect the device to your Windows PC via USB and accept the **Allow USB debugging** prompt on the phone.
3. Verify the device is detected:
   ```powershell
   adb devices
   ```
4. Open the Android project in Android Studio:
   ```powershell
   npm run android:open
   ```
5. Select your physical phone in the top toolbar device dropdown and click **Run (▶)**.
   - Or install directly via Capacitor CLI:
     ```powershell
     npx cap run android
     ```

---

## 3. Generating a Debug APK

To share or sideload an unsigned debug build on Android phones and tablets:

```powershell
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

Output APK location:
```
android\app\build\outputs\apk\debug\app-debug.apk
```

---

## 4. Generating a Signed Release Android App Bundle (.aab)

Google Play requires a signed `.aab` bundle with **Play App Signing** enabled. Never commit your keystore or passwords to Git (`android/keystore.properties` and `*.jks` are already listed in `.gitignore`).

### Step A: Create Your Upload Keystore (One-Time)

Run in PowerShell from `android\app`:
```powershell
keytool -genkey -v -keystore doinondin-khoroch-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias doinondin-khoroch-upload
```
Store the `.jks` file and passwords in a secure password manager and encrypted offline backup.

### Step B: Configure `android/keystore.properties`

Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in your real credentials:
```properties
storeFile=doinondin-khoroch-upload-key.jks
storePassword=YOUR_KEYSTORE_PASSWORD
keyAlias=doinondin-khoroch-upload
keyPassword=YOUR_KEY_PASSWORD
```
*(Alternatively, set environment variables `DOINONDINKHOROCH_KEYSTORE_PATH`, `DOINONDINKHOROCH_KEYSTORE_PASSWORD`, `DOINONDINKHOROCH_KEY_ALIAS`, and `DOINONDINKHOROCH_KEY_PASSWORD` for CI/CD builds.)*

### Step C: Build the Signed Release `.aab`

```powershell
npm run android:sync
cd android
.\gradlew.bat bundleRelease
```

Signed bundle output:
```
android\app\build\outputs\bundle\release\app-release.aab
```

*(You can also generate it via Android Studio: **Build → Generate Signed App Bundle / APK → Android App Bundle → release**.)*

---

## 5. Google Play Store Publishing Checklist

- [ ] **Unique Application ID**: Confirmed as `com.doinondinkhoroch.app` in `capacitor.config.json` and `android/app/build.gradle`.
- [ ] **Versioning**: Increment `versionCode` (integer) and `versionName` (semantic version) in `android/app/build.gradle` before every Play Console upload.
- [ ] **Target API Level**: Configured to `targetSdkVersion = 35`, `compileSdkVersion = 35`, `minSdkVersion = 24`.
- [ ] **Play App Signing**: Opt in to Google Play App Signing when creating your first release in Play Console and upload `app-release.aab`.
- [ ] **Minimal Permissions**: Verify `AndroidManifest.xml` requests no camera, microphone, location, or contacts permissions.
- [ ] **Data Safety Declaration**: Declare that Doinondin Khoroch stores expense records locally on-device (IndexedDB) and does not collect or share personal financial data with third parties.
- [ ] **Store Assets**: Prepare 512×512 PNG high-res app icon, 1024×500 feature graphic, phone screenshots (portrait), and 7-inch / 10-inch tablet screenshots (portrait & landscape).
- [ ] **Privacy Policy URL**: Host a brief privacy policy explaining offline-first local storage and manual JSON/CSV export.
- [ ] **Device & Offline QA**: Verify small phone, standard phone, large phone, tablet, portrait/landscape rotation, Airplane Mode offline operation, app restart persistence, and JSON backup/restore.
