# 💳 Card Wallet

**Card Wallet** is an offline-first mobile application built using **React Native and Expo**. It provides a simple and secure way to organise bank cards and other important cards in one place.

The application stores card information locally on the device and provides password-protected encrypted backup and restore functionality.

## ✨ Features

### 1. Bank Cards
- Manage credit cards, debit cards and other bank cards.
- Store and organise card information.
- Access saved cards directly from the home screen.
- Keep card information stored locally on the device.

### 2. Other Cards
- Store membership cards, identity cards and other important cards.
- Add front and back images of cards.
- View saved card images whenever required.
- Keep card images organised within the application.

### 3. Backup & Restore
- Export bank cards and other cards into a single backup file.
- Include other-card front and back images in the backup.
- Protect backup files using password-based encryption.
- Restore cards from previously exported backup files.
- Authenticate using device biometrics before creating a backup.
- Avoid duplicating cards that already exist during restoration.

### 4. Security & Privacy
- Local data storage using Expo SecureStore.
- Biometric authentication for backup operations.
- Password-protected encrypted backup files.
- Screen capture prevention.
- No backend server or cloud account required for core functionality.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React Native | Mobile application development |
| Expo | Development and native build management |
| JavaScript | Application logic |
| Expo SecureStore | Local secure storage |
| Expo Local Authentication | Biometric authentication |
| Expo FileSystem | File and image management |
| Expo Image Picker | Image selection |
| Expo Document Picker | Backup file selection |
| Expo Sharing | Exporting backup files |
| Expo Screen Capture | Screen capture prevention |
| Expo Crypto | Cryptographic operations |
| @noble/hashes | PBKDF2 and SHA-256 |

## 🔐 Backup Encryption

Card Wallet supports encrypted backup and restoration.

The backup process uses:

- **PBKDF2 with SHA-256** for password-based key derivation.
- **100,000 iterations** in the current implementation.
- A randomly generated salt.
- **AES authenticated encryption** for protecting backup contents.

The exported backup contains card metadata and associated other-card images.

**Important:** Keep your backup password safe. Without the correct password, the backup cannot be restored.

## 📂 Project Structure

```text
Card-Wallet/
│
├── assets/
│   ├── icon.png
│   ├── android-icon-foreground.png
│   └── android-icon-background.png
│
├── App.js
├── BankCards.js
├── OtherCards.js
├── BackupScreen.js
├── backup.js
├── app.json
├── package.json
└── README.md
```

*Note: Update this structure if your actual project uses different filenames or additional folders.*

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Expo CLI / EAS CLI
- Android device or emulator

### Installation

Clone the repository:

```bash
git clone <your-repository-url>
```

Navigate to the project directory:

```bash
cd Card-Wallet
```

Install dependencies:

```bash
npm install
```

### Run the Application

Start the Expo development server:

```bash
npx expo start
```

Scan the QR code using Expo Go to run the application on a supported device.

To clear the Expo cache:

```bash
npx expo start -c
```

## 📱 Android Build

Card Wallet can be built as an APK for direct Android installation.

Configure EAS:

```bash
eas login
eas build:configure
```

Build an Android APK:

```bash
eas build --platform android --profile preview
```

After the build completes, download the generated APK and install it on your Android device.

For Google Play distribution, generate an Android App Bundle (AAB) using a production build profile.

## 🍎 iOS Build

The project can also be built for iOS using Expo EAS:

```bash
eas build --platform ios --profile production
```

Distribution to other iPhone users requires an Apple-supported distribution method. TestFlight and App Store distribution generally require Apple Developer Program membership.

## 💾 Data Storage

Card Wallet follows a local-first storage approach.

- Bank card metadata is stored using Expo SecureStore.
- Other-card images are stored in the application's document directory.
- Backup files can be exported and saved separately.
- Data is not automatically synchronised between devices.

**Important:** Uninstalling the application or clearing its data can permanently remove locally stored cards and images. Create an encrypted backup before changing devices or reinstalling the application.

## 🔒 Security Recommendations

Because the application may contain sensitive payment-card information:

- Never store CVV/CVC values, even in encrypted form.
- Never store banking PINs, passwords or OTPs.
- Keep backup files and passwords separate.
- Avoid sharing card information with untrusted applications.
- Review local image storage and backup security before public distribution.

Card Wallet is a personal card-organising application, not a payment processor or certified digital payment wallet.

## 🗺️ Future Enhancements

Potential improvements include:

- Improved card organisation and search.
- Custom card categories.
- Additional biometric protection.
- Better backup management.
- Cross-device backup and migration.
- UI and accessibility improvements.

## 👨‍💻 Author

Developed as a personal mobile application project using React Native and Expo.

---

**Card Wallet – All your cards, organised in one place.** 💳