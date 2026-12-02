
import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView,
  ActivityIndicator, Alert, StyleSheet, BackHandler,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import * as LocalAuthentication from "expo-local-authentication";
import { File } from "expo-file-system";
import { createBackup, restoreBackup } from "./backup";

const MIN_PW = 10;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export default function BackupScreen({ onBack }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  // Store file bytes instead of a temporary file URI
  const [picked, setPicked] = useState(null);

  const [impPw, setImpPw] = useState("");
  const [busy, setBusy] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!busy) onBack();
        return true;
      }
    );

    return () => sub.remove();
  }, [onBack, busy]);

  // ---------------- EXPORT BACKUP ----------------

  const exportNow = async () => {
    if (pw.length < MIN_PW) {
      return Alert.alert(
        "Password too short",
        `Use at least ${MIN_PW} characters.`
      );
    }

    if (pw !== pw2) {
      return Alert.alert("Passwords don't match");
    }

    try {
      const auth = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to create a backup",
      });

      if (!auth.success) return;

      setBusy("Encrypting your backup. This can take several seconds...");

      await pause(100);

      const res = await createBackup(pw);

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(
          "Sharing not available",
          "This phone can't open the share sheet."
        );
        return;
      }

      await Sharing.shareAsync(res.uri, {
        mimeType: "application/octet-stream",
        dialogTitle: "Save your Card Wallet backup",
        UTI: "public.data",
      });

      setInfo(
        `Backup created: ${res.bankCount} bank card(s), ` +
        `${res.otherCount} other card(s)` +
        (res.skipped
          ? `, ${res.skipped} skipped (photos missing).`
          : ".")
      );

      setPw("");
      setPw2("");

    } catch (e) {
      Alert.alert("Backup failed", String(e?.message || e));
    } finally {
      setBusy("");
    }
  };

  // ---------------- PICK BACKUP FILE ----------------

  const pickFile = async () => {
    try {
      // Use Expo's native file picker.
      const result = await File.pickFileAsync();

      if (result.canceled) return;

      // SDK 58 returns the selected File in result.result.
      const file = result.result;

      // IMPORTANT:
      // Read the bytes immediately while picker access is available.
      const bytes = await file.bytes();

      setPicked({
        name: file.name || "CardWallet backup",
        bytes: bytes,
      });

      setImpPw("");

    } catch (e) {
      Alert.alert(
        "Could not open file",
        String(e?.message || e)
      );
    }
  };

  // ---------------- RESTORE BACKUP ----------------

  const restoreNow = async () => {
    if (!picked) {
      return Alert.alert("Choose a backup file first");
    }

    if (!impPw) {
      return Alert.alert("Enter the backup password");
    }

    setBusy("Decrypting and restoring. This can take several seconds...");

    try {
      await pause(100);

      // Use the already-read bytes.
      // No need to reopen the Android content URI.
      const r = await restoreBackup(picked.bytes, impPw);

      setPicked(null);
      setImpPw("");

      Alert.alert(
        "Restore complete",
        `Added ${r.addedBank} bank card(s) and ` +
        `${r.addedOther} other card(s).` +
        (r.skippedExisting
          ? ` ${r.skippedExisting} already on this phone were left unchanged.`
          : "")
      );

    } catch (e) {
      Alert.alert(
        "Restore failed",
        String(e?.message || e)
      );
    } finally {
      setBusy("");
    }
  };

  // ---------------- UI ----------------

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior="padding"
    >
      <View style={s.header}>
        <TouchableOpacity
          onPress={onBack}
          style={s.backBtn}
          disabled={!!busy}
        >
          <Ionicons name="arrow-back" size={26} color="#111" />
        </TouchableOpacity>

        <Text style={s.title}>Backup & Restore</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 200 }}
      >

        {/* EXPORT */}

        <View style={s.section}>
          <View style={s.sectionHead}>
            <Ionicons
              name="arrow-up-circle-outline"
              size={24}
              color="#6a4c93"
            />
            <Text style={s.sectionTitle}>Export backup</Text>
          </View>

          <Text style={s.help}>
            Saves all bank cards and Other Cards photos into one
            encrypted file. If you forget the password, the backup
            cannot be opened, so keep it somewhere safe and separate
            from the file.
          </Text>

          <TextInput
            style={s.input}
            placeholder={`Backup password (min ${MIN_PW} characters)`}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={pw}
            onChangeText={setPw}
          />

          <TextInput
            style={s.input}
            placeholder="Confirm password"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={pw2}
            onChangeText={setPw2}
          />

          <TouchableOpacity
            style={s.btn}
            onPress={exportNow}
            disabled={!!busy}
          >
            <Text style={s.btnText}>Create backup</Text>
          </TouchableOpacity>

          {!!info && <Text style={s.info}>{info}</Text>}
        </View>

        {/* IMPORT */}

        <View style={s.section}>
          <View style={s.sectionHead}>
            <Ionicons
              name="arrow-down-circle-outline"
              size={24}
              color="#6a4c93"
            />
            <Text style={s.sectionTitle}>Restore from backup</Text>
          </View>

          <Text style={s.help}>
            Adds the cards from a backup file to this phone.
            Cards already here are left as they are, and nothing
            is deleted.
          </Text>

          <TouchableOpacity
            style={s.fileBtn}
            onPress={pickFile}
            disabled={!!busy}
          >
            <Ionicons
              name="document-outline"
              size={20}
              color="#6a4c93"
            />

            <Text style={s.fileText} numberOfLines={1}>
              {picked
                ? picked.name
                : "Choose backup file"}
            </Text>
          </TouchableOpacity>

          <TextInput
            style={s.input}
            placeholder="Backup password"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={impPw}
            onChangeText={setImpPw}
          />

          <TouchableOpacity
            style={s.btn}
            onPress={restoreNow}
            disabled={!!busy || !picked}
          >
            <Text style={s.btnText}>Restore cards</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {!!busy && (
        <View style={s.overlay}>
          <View style={s.overlayBox}>
            <ActivityIndicator
              size="large"
              color="#6a4c93"
            />
            <Text style={s.overlayText}>{busy}</Text>
          </View>
        </View>
      )}

    </KeyboardAvoidingView>
  );
}

// ---------------- STYLES ----------------

const s = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 60,
    backgroundColor: "#f4f6fb",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },

  backBtn: {
    padding: 4,
  },

  title: {
    fontSize: 26,
    fontWeight: "700",
  },

  section: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    elevation: 2,
  },

  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },

  help: {
    color: "#666",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: "#fff",
  },

  btn: {
    backgroundColor: "#6a4c93",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  info: {
    color: "#2e7d32",
    marginTop: 12,
    fontSize: 13,
  },

  fileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#6a4c93",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#f6f1fb",
  },

  fileText: {
    flex: 1,
    color: "#6a4c93",
    fontWeight: "600",
  },

  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },

  overlayBox: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 14,
  },

  overlayText: {
    textAlign: "center",
    color: "#333",
    fontSize: 15,
  },
});
