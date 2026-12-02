import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Image, Alert,
  StyleSheet, ScrollView, KeyboardAvoidingView, BackHandler,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import { getOtherCards, addOtherCard, removeOtherCard } from "./otherStore";
import { fitToCard, CARD_RATIO } from "./imageUtils";

function PhotoSlot({ label, uri, onPress }) {
  return (
    <TouchableOpacity style={s.slot} onPress={onPress} activeOpacity={0.8}>
      {uri ? (
        <>
          <Image source={{ uri }} style={s.fill} resizeMode="cover" />
          <View style={s.retake}>
            <Ionicons name="camera-outline" size={16} color="#fff" />
            <Text style={s.retakeText}>Retake</Text>
          </View>
        </>
      ) : (
        <View style={s.slotEmpty}>
          <Ionicons name="camera-outline" size={36} color="#00838f" />
          <Text style={s.slotLabel}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function OtherCards({ onBack }) {
  const [cards, setCards] = useState([]);
  const [screen, setScreen] = useState("list"); // list | add | view
  const [name, setName] = useState("");
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [side, setSide] = useState("front");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => setCards(await getOtherCards()), []);
  useEffect(() => { load(); }, [load]);

  // hardware back: add/view screens go to the list, the list goes home
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen !== "list") setScreen("list");
      else onBack();
      return true;
    });
    return () => sub.remove();
  }, [screen, onBack]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter((c) => c.name.toLowerCase().includes(q));
  }, [cards, query]);

  const openAdd = () => {
    setName(""); setFront(null); setBack(null);
    setScreen("add");
  };

  const capture = async (which) => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert(
        "Camera permission needed",
        "Allow camera access in your phone settings to capture card photos."
      );
    }
    try {
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,  // shows the crop screen after the photo is taken
        aspect: [8, 5],       // crop frame locked to card shape (Android)
        quality: 1,
      });
      if (res.canceled) return;

      const a = res.assets[0];
      // guarantees exact card ratio and size on every phone
      const fitted = await fitToCard(a.uri, a.width, a.height);
      if (which === "front") setFront(fitted);
      else setBack(fitted);
    } catch (e) {
      Alert.alert("Could not process photo", String(e?.message || e));
    }
  };

  const save = async () => {
    if (!name.trim()) return Alert.alert("Enter a name for the card");
    if (!front || !back) return Alert.alert("Capture both the front and back photos");
    setSaving(true);
    try {
      await addOtherCard({ name: name.trim(), frontTemp: front, backTemp: back });
      await load();
      setScreen("list");
    } catch (e) {
      Alert.alert("Could not save", String(e?.message || e));
    } finally {
      setSaving(false);
    }
  };

  const openCard = async (card) => {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: "Authenticate to view card photos",
    });
    if (res.success) {
      setViewing(card);
      setSide("front");
      setScreen("view");
    }
  };

  const confirmDelete = () => {
    Alert.alert("Delete card?", `${viewing.name} and its photos will be deleted from this phone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          await removeOtherCard(viewing.id);
          await load();
          setViewing(null);
          setScreen("list");
        },
      },
    ]);
  };

  /* ---------- ADD SCREEN ---------- */
  if (screen === "add") {
    return (
      <KeyboardAvoidingView style={s.container} behavior="padding">
        <View style={s.header}>
          <TouchableOpacity onPress={() => setScreen("list")} style={s.backBtn}>
            <Ionicons name="arrow-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={s.title}>Add card</Text>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 200 }}>
          <TextInput
            style={s.input}
            placeholder="Card name (e.g. Driving Licence, Gym Card)"
            value={name}
            onChangeText={setName}
            maxLength={40}
          />

          <Text style={s.label}>Front side</Text>
          <PhotoSlot label="Tap to capture front" uri={front} onPress={() => capture("front")} />

          <Text style={s.label}>Back side</Text>
          <PhotoSlot label="Tap to capture back" uri={back} onPress={() => capture("back")} />

          <TouchableOpacity
            style={[s.save, saving && { opacity: 0.6 }]}
            onPress={save}
            disabled={saving}
          >
            <Text style={s.saveText}>{saving ? "Saving..." : "Save card"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen("list")}>
            <Text style={s.cancel}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  /* ---------- VIEW SCREEN ---------- */
  if (screen === "view" && viewing) {
    return (
      <View style={s.container}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => setScreen("list")} style={s.backBtn}>
            <Ionicons name="arrow-back" size={26} color="#111" />
          </TouchableOpacity>
          <Text style={s.title} numberOfLines={1}>{viewing.name}</Text>
        </View>

        <View style={s.tabs}>
          {["front", "back"].map((k) => (
            <TouchableOpacity
              key={k}
              style={[s.tab, side === k && s.tabActive]}
              onPress={() => setSide(k)}
            >
              <Text style={[s.tabText, side === k && s.tabTextActive]}>
                {k === "front" ? "Front" : "Back"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          activeOpacity={0.95}
          style={s.viewBox}
          onPress={() => setSide(side === "front" ? "back" : "front")}
        >
          <Image
            source={{ uri: side === "front" ? viewing.frontUri : viewing.backUri }}
            style={s.fill}
            resizeMode="cover"
          />
        </TouchableOpacity>
        <Text style={s.hint}>Tap the photo to flip</Text>

        <TouchableOpacity style={s.deleteBtn} onPress={confirmDelete}>
          <Ionicons name="trash-outline" size={20} color="#d32f2f" />
          <Text style={s.deleteText}>Delete card</Text>
        </TouchableOpacity>
      </View>
    );
  }

  /* ---------- LIST SCREEN ---------- */
  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Ionicons name="arrow-back" size={26} color="#111" />
        </TouchableOpacity>
        <Text style={s.title}>Other Cards</Text>
      </View>

      {/* SEARCH */}
      <View style={s.searchBox}>
        <Ionicons name="search-outline" size={20} color="#777" />
        <TextInput
          style={s.searchInput}
          placeholder="Search by card name"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={s.empty}>
            {cards.length === 0
              ? "No cards yet. Tap + to capture one."
              : "No cards match your search."}
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={s.row} onPress={() => openCard(item)} activeOpacity={0.8}>
            <View style={s.rowIcon}>
              <Ionicons name="lock-closed-outline" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowName} numberOfLines={1}>{item.name}</Text>
              <Text style={s.rowSub}>Front and back photos · tap to unlock</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#999" />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={s.fab} onPress={openAdd}>
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 60, backgroundColor: "#f4f6fb" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 },
  backBtn: { padding: 4 },
  title: { fontSize: 26, fontWeight: "700", flexShrink: 1 },
  searchBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#dde2ee",
    paddingHorizontal: 12, height: 46, marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 16 },
  empty: { textAlign: "center", color: "#888", marginTop: 60 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#fff", borderRadius: 14, padding: 14, marginBottom: 12, elevation: 2,
  },
  rowIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#00838f",
    alignItems: "center", justifyContent: "center",
  },
  rowName: { fontSize: 17, fontWeight: "700" },
  rowSub: { fontSize: 12, color: "#777", marginTop: 2 },
  fab: {
    position: "absolute", right: 22, bottom: 34, width: 58, height: 58,
    borderRadius: 29, backgroundColor: "#00838f", alignItems: "center", justifyContent: "center", elevation: 6,
  },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 16, backgroundColor: "#fff" },
  label: { fontSize: 15, fontWeight: "600", marginBottom: 8 },

  // card-shaped frame: full width, fixed 8:5 ratio, photo fills it exactly
  slot: {
    width: "100%", aspectRatio: CARD_RATIO, borderRadius: 14,
    borderWidth: 2, borderStyle: "dashed", borderColor: "#9ccfd4",
    backgroundColor: "#eaf6f7", marginBottom: 18, overflow: "hidden",
  },
  fill: { width: "100%", height: "100%" },
  slotEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  slotLabel: { color: "#00838f", fontWeight: "600" },
  retake: {
    position: "absolute", right: 10, bottom: 10, flexDirection: "row", gap: 4,
    alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
  },
  retakeText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  save: { backgroundColor: "#00838f", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 4 },
  saveText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  cancel: { textAlign: "center", color: "#555", marginTop: 16, fontSize: 16 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 14 },
  tab: { paddingHorizontal: 22, paddingVertical: 8, borderRadius: 18, backgroundColor: "#e0eaec" },
  tabActive: { backgroundColor: "#00838f" },
  tabText: { color: "#444", fontWeight: "600" },
  tabTextActive: { color: "#fff" },
  viewBox: {
    width: "100%", aspectRatio: CARD_RATIO, borderRadius: 14,
    backgroundColor: "#0d1b1e", overflow: "hidden",
  },
  hint: { textAlign: "center", color: "#888", fontSize: 12, marginTop: 8 },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    marginTop: 24, paddingVertical: 12,
  },
  deleteText: { color: "#d32f2f", fontWeight: "700", fontSize: 16 },
});