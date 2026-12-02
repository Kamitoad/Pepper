# Pepper – Lifestyle Assistant

Pepper is an academic team project for an Android-oriented lifestyle assistant. It brings together everyday planning, habits and nutrition in a mobile app, with gamification and AI-supported planning features.

> Portfolio project: the repository contains the source code and original development instructions. It is not a publicly hosted demo; the original backend configuration, test accounts, signing files and prebuilt APKs are not supplied here. Some features require external services and credentials.

## At a glance

- Manage tasks and habits and view them alongside calendar entries.
- Explore weekly planning and nutrition features, including recipes and shopping lists.
- Use a game-inspired interface with towers and furniture.
- Developed as a team project using React Native, Expo and TypeScript, with Supabase and OpenAI integrations.

My contributions included project planning and coordination, implementing the to-do page and its logic, setting up Supabase and the CI pipeline, writing tests, and reviewing and testing team contributions.

## For developers

The application uses Expo and React Native. The instructions below document the original Android development setup; they rely on project-specific services and files that are not available as part of this repository. Treat them as historical setup notes, not a guaranteed public quickstart. Do not commit credentials or reuse any historical keys. An independent setup would require configuring your own services and adapting the app accordingly.

<p>
  <img alt="Supports Expo Android" src="https://img.shields.io/badge/Android-4630EB.svg?style=flat-square&logo=ANDROID&labelColor=A4C639&logoColor=fff" />
  <img alt="OpenAI API" src="https://img.shields.io/badge/OpenAI-API-blueviolet?style=flat-square&logo=openai&logoColor=white" />
  <img alt="SupaBase" src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
  <img alt="React Native" src="https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" />
  <img alt="Expo" src="https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white" />
  <img alt="EAS Build" src="https://img.shields.io/badge/EAS%20Build-4630EB?style=flat-square&logo=expo&logoColor=white" />
  <img alt="Google Auth" src="https://img.shields.io/badge/Google%20Auth-4285F4?style=flat-square&logo=google&logoColor=white" />
  <img alt="Jest" src="https://img.shields.io/badge/Jest-C21325?style=flat-square&logo=jest&logoColor=white" />
  <img alt="ESLint" src="https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white" />
  <img alt="Prettier" src="https://img.shields.io/badge/Prettier-F7B93E?style=flat-square&logo=prettier&logoColor=white" />
  <img alt="Android Studio" src="https://img.shields.io/badge/Android%20Studio-3DDC84?style=flat-square&logo=android-studio&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="npm" src="https://img.shields.io/badge/npm-CB3837?style=flat-square&logo=npm&logoColor=white" />
</p>

---

## 📦 Project Setup

### 1. Clone the repository

> Clone the project close to your system root to avoid path length issues.

```sh
git clone https://github.com/Kamitoad/Pepper.git
cd Pepper
```
### 2. Install dependencies

```sh
npm ci
npm install -g expo-cli eas-cli
```

---

## 🔧 Environment Setup

### macOS/Linux

1. Add the following to your shell config file (`~/.zshrc`, `~/.bashrc`, etc.):

    ```sh
    export ANDROID_HOME=$HOME/Library/Android/sdk
    export PATH=$ANDROID_HOME/emulator:$ANDROID_HOME/tools:$ANDROID_HOME/tools/bin:$ANDROID_HOME/platform-tools:$PATH
    ```

2. Reload your shell:

    ```sh
    source ~/.zshrc   # or source ~/.bashrc
    ```

### Windows

1. Set the following **Environment Variable**:
   - `ANDROID_HOME` → `C:\Users\<YOUR_USERNAME>\AppData\Local\Android\Sdk`

2. Add the following folders to your system `PATH`:
    ```
    %ANDROID_HOME%\emulator
    %ANDROID_HOME%\tools
    %ANDROID_HOME%\tools\bin
    %ANDROID_HOME%\platform-tools
    ```
3. Restart your terminal or IDE to apply the changes.

---

1. Copy `eas.keystore` into the `android/app/` directory (provided within the Google Drive link for the "secrets" you received from us).

   > **Note:** This keystore is used for signing the debug build of the app.

2. Create a `local.properties` file inside the `android/` folder with the following content: <br><br>

   **macOS/Linux:**
    ```properties
    sdk.dir=/Users/<your-username>/Library/Android/sdk
    ```

   **Windows:**
    ```properties
    sdk.dir = C:\\Users\\<your-username>\\AppData\\Local\\Android\\Sdk
    ```

   > This file is used by Gradle to locate the Android SDK.

3. In `android/app/build.gradle`, add inside `android { ... }` the `signingConfigs` section (provided within the Google Drive link for the "secrets" you received from us, open the corresponding file with a text editor to see needed information):

    ```gradle
    signingConfigs {
        debug {
            storeFile file('eas.keystore')
            storePassword '<provided_store_password>'
            keyAlias '<provided_key_alias>'
            keyPassword '<provided_key_password>'
        }
    }
    ```

4. Make sure to place both `.env` and `.env.local` in the project root before building or installing any **Dev-Client APK** (provided within the Google Drive link for the "secrets" you received from us).
   - There may be an issue after downloading, that the files are renamed to something else. Please ensure they are named exactly like in Google Drive.
    >    *Preview-Client APK can run without both .env files*

## 🚀 Running the App

You can run the app in two ways:

1. **With the EAS Dev-Client on an Android Virtual Device (AVD)**
2. **On a physical Android device** (via USB or local network)

---

## 🛠️ Option 1: EAS Dev-Client (and Preview-Build) on AVD

### ⚙️ Prerequisites
- Android Studio (including the SDK Manager)
- SDK (API Level 35+ recommended)
- Node.js & npm
- Expo CLI & EAS CLI
- A configured AVD (e.g. Pixel 7 on Android 15 "Vanilla Ice Cream")

### 🔧 Steps

1. Download the Pepper-Dev.apk from Google Drive: [Download APK](https://drive.google.com/drive/folders/1ZYF6PfXvFlyKoxSLgnBQbt6uCBlj-SIM?usp=sharing)
2. **Start the Emulator**
   ```sh
   emulator -avd <Name_Of_Your_AVD>   # or via Android Studio Device Manager
   ```
   
3. **List Connected Devices**
   ```sh
   adb devices -l
   ```

4. **Install the Dev-Client on the AVD**

   #### macOS/Linux
   ```sh
   adb install -r /path/to/Pepper-Dev.apk   #e.g. ~/Downloads/Pepper-Dev.apk
   ```

   #### Windows
   ```sh
   adb install -r ./path/to/Pepper-Dev.apk  #e.g. C:\Users\<you>\Downloads\Pepper-Dev.apk
   ```

5. On your computer, start the Expo dev server:
    ```sh
   npx expo start --dev-client
    ```
6. Open the **Pepper** app

7. **Connect**  <br>
   - Ensure that your computer and phone are connected to the **same Wi-Fi network**
   - On your phone, open the following URL in a browser to connect to the development server:
    ```
   http://<your-computer-ip>:8081
    ```
   
    > Depending on your computer, you may need to restart the app (a few times) to connect to the dev server.

8. **Login using test credentials** once the app is running (provided within the Google Drive link for the "secrets" you received from us, open the corresponding file with a text editor to see credentials)

---

>   ### Alternative: Quick Preview Build
>   If you don’t need to rebuild and just want to enjoy the app, you can instead install the provided Preview APK in the same folder as Pepper Dev APK:
>
>   ```sh
>   # macOS / Linux
>   adb install -r ~/Downloads/Pepper-Preview.apk
>
>   # Windows
>   adb install -r C:\Users\<you>\Downloads\Pepper-Preview.apk
>    ```
>   Preview builds already include the latest .env values and can be installed on a device or emulator in one step.

---

## 📲 Option 2: Physical Android Device

1. Download the Pepper-Dev.apk from Google Drive: [Download APK](https://drive.google.com/drive/folders/1ZYF6PfXvFlyKoxSLgnBQbt6uCBlj-SIM?usp=sharing)
2. Transfer the APK to your device (if not downloaded via android device) and install it manually
3. On your computer, start the Expo dev server:
    ```sh
   npx expo start --dev-client
    ```
4. Open the **Pepper** app

5. **Connect** <br>
    - Ensure that your computer and phone are connected to the **same Wi-Fi network**
    - On your phone, open the following URL in a browser to connect to the development server:
    ```
    http://<your-computer-ip>:8081
    ```

   > Depending on your computer, you may need to restart the app (a few times) to connect to the dev server.

6. **Login using test credentials** once the app is running (provided within the Google Drive link for the "secrets" you received from us, open the corresponding file with a text editor to see credentials)

>   ### Alternative: Quick Preview Build
>   If you don’t need to rebuild and just want to enjoy the app, you can instead install the provided Preview APK in the same folder as Pepper Dev APK:
>
>   ```
>   Transfer the APK to your device (if not downloaded via android device) and install it manually
>   ```
> 
>   Preview builds already include the latest .env values and can be installed on a device or emulator in one step.


---
