import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ScreenCapture from "expo-screen-capture";
import BankCards from "./BankCards";
import OtherCards from "./OtherCards";
import BackupScreen from "./BackupScreen";

export default function App() {
  const [screen, setScreen] = useState("home");

  // block screenshots across the whole app
  useEffect(() => {
    ScreenCapture.preventScreenCaptureAsync();
    return () => { ScreenCapture.allowScreenCaptureAsync(); };
  }, []);

  if (screen === "bank") return <BankCards onBack={() => setScreen("home")} />;
  if (screen === "other") return <OtherCards onBack={() => setScreen("home")} />;
  if (screen === "backup") return <BackupScreen onBack={() => setScreen("home")} />;

  return (
    <View style={s.container}>
      <Text style={s.title}>Card Wallet</Text>
      <Text style={s.subtitle}>Everything stays on this phone</Text>

      <TouchableOpacity
        style={[s.tile, { backgroundColor: "#1f3b73" }]}
        onPress={() => setScreen("bank")}
        activeOpacity={0.85}
      >
        <View style={s.iconCircle}>
          <Ionicons name="card-outline" size={32} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.tileTitle}>Manage Bank Cards</Text>
          <Text style={s.tileSub}>Credit, debit and other bank cards</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[s.tile, { backgroundColor: "#00838f" }]}
        onPress={() => setScreen("other")}
        activeOpacity={0.85}
      >
        <View style={s.iconCircle}>
          <Ionicons name="camera-outline" size={32} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.tileTitle}>Manage Other Cards</Text>
          <Text style={s.tileSub}>Photos of the front and back of any card</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[s.tile, { backgroundColor: "#6a4c93" }]}
        onPress={() => setScreen("backup")}
        activeOpacity={0.85}
      >
        <View style={s.iconCircle}>
          <Ionicons name="swap-horizontal-outline" size={32} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.tileTitle}>Backup & Restore</Text>
          <Text style={s.tileSub}>Encrypted export and import</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 100, backgroundColor: "#f4f6fb" },
  title: { fontSize: 32, fontWeight: "800" },
  subtitle: { fontSize: 15, color: "#666", marginTop: 4, marginBottom: 40 },
  tile: {
    flexDirection: "row", alignItems: "center", gap: 14,
    padding: 20, borderRadius: 18, marginBottom: 18, elevation: 3,
  },
  iconCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center",
  },
  tileTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  tileSub: { color: "#e3ecff", fontSize: 13, marginTop: 3 },
});