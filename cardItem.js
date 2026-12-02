import React, { useRef, useState } from "react";
import {
  View, Text, TouchableOpacity, Animated, StyleSheet, Alert, Modal,
  TextInput, KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { maskNumber, formatFull } from "./cardStore";
import { DEFAULT_COLOR, textOn, subTextOn } from "./cardTheme";

// Fixed-size button so every icon is centered in an identical box
const IconBtn = ({ name, onPress, color }) => (
  <TouchableOpacity
    onPress={onPress}
    style={{ width: 32, height: 32, alignItems: "center", justifyContent: "center" }}
  >
    <Ionicons name={name} size={24} color={color} />
  </TouchableOpacity>
);

export default function CardItem({ card, onRemove, onSaveNotes }) {
  const color = card.color || DEFAULT_COLOR; // older cards fall back to light blue
  const txt = textOn(color);
  const sub = subTextOn(color);

  const flip = useRef(new Animated.Value(0)).current;
  const [flipped, setFlipped] = useState(false);
  const [showNumber, setShowNumber] = useState(false);
  const [showCvv, setShowCvv] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState(card.notes || "");

  const frontRotate = flip.interpolate({ inputRange: [0, 180], outputRange: ["0deg", "180deg"] });
  const backRotate = flip.interpolate({ inputRange: [0, 180], outputRange: ["180deg", "360deg"] });

  const doFlip = () => {
    Animated.timing(flip, {
      toValue: flipped ? 0 : 180,
      duration: 400,
      useNativeDriver: true,
    }).start();
    setFlipped(!flipped);
    setMenuOpen(false);
    setShowNumber(false); // re-mask whenever the card flips
    setShowCvv(false);
  };

  const toggleReveal = async (current, setter) => {
    if (current) return setter(false);
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: "Authenticate to view",
    });
    if (res.success) setter(true);
  };

  const confirmRemove = () => {
    setMenuOpen(false);
    Alert.alert("Remove card?", `${card.name} will be deleted from this phone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => onRemove(card.id) },
    ]);
  };

  return (
    <View style={s.wrapper}>
      {/* FRONT */}
      <Animated.View
        pointerEvents={flipped ? "none" : "auto"}
        style={[
          s.face,
          { backgroundColor: color },
          { transform: [{ perspective: 1000 }, { rotateY: frontRotate }] },
        ]}
      >
        <Text style={[s.cardName, { color: txt }]}>{card.name}</Text>
        <Text style={[s.number, { color: txt }]}>
          {showNumber ? formatFull(card.number) : maskNumber(card.number)}
        </Text>
        <Text style={[s.meta, { color: sub }]}>{card.holder}   Exp: {card.expiry}</Text>
        {!!card.cardType && <Text style={[s.type, { color: sub }]}>{card.cardType}</Text>}

        <View style={s.iconCol}>
          <IconBtn name="sync-outline" color={txt} onPress={doFlip} />
          <IconBtn
            name={showNumber ? "eye-off-outline" : "eye-outline"}
            color={txt}
            onPress={() => toggleReveal(showNumber, setShowNumber)}
          />
          <IconBtn name="ellipsis-vertical" color={txt} onPress={() => setMenuOpen(!menuOpen)} />
        </View>

        {menuOpen && (
          <View style={s.menu}>
            <TouchableOpacity onPress={() => { setMenuOpen(false); setNotesOpen(true); }}>
              <Text style={s.menuItem}>Add notes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={confirmRemove}>
              <Text style={[s.menuItem, { color: "#d32f2f" }]}>Remove card</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>

      {/* BACK */}
      <Animated.View
        pointerEvents={flipped ? "auto" : "none"}
        style={[
          s.face,
          { backgroundColor: color },
          { transform: [{ perspective: 1000 }, { rotateY: backRotate }] },
        ]}
      >
        <View style={s.stripe} />

        <View style={s.cvvRow}>
          <Text style={[s.cvvLabel, { color: txt, borderColor: txt }]}>CVV</Text>
          <Text style={[s.cvvValue, { color: txt }]}>{showCvv ? card.cvv : "•••"}</Text>
        </View>

        {!!card.notes && (
          <Text style={[s.notes, { color: sub }]} numberOfLines={3}>{card.notes}</Text>
        )}

        <View style={s.iconCol}>
          <IconBtn name="sync-outline" color={txt} onPress={doFlip} />
          <IconBtn
            name={showCvv ? "eye-off-outline" : "eye-outline"}
            color={txt}
            onPress={() => toggleReveal(showCvv, setShowCvv)}
          />
        </View>
      </Animated.View>

      {/* NOTES MODAL */}
      <Modal visible={notesOpen} transparent animationType="fade" onRequestClose={() => setNotesOpen(false)}>
        <KeyboardAvoidingView style={s.modalBg} behavior="padding">
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>Notes for {card.name}</Text>
            <TextInput
              style={s.notesInput}
              multiline
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. used for online shopping"
            />
            <View style={s.modalRow}>
              <TouchableOpacity onPress={() => setNotesOpen(false)}>
                <Text style={s.menuItem}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { onSaveNotes(card.id, notes); setNotesOpen(false); }}
              >
                <Text style={[s.menuItem, { color: "#2a5bd7" }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { height: 200, marginBottom: 18 },
  face: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 16, padding: 18, backfaceVisibility: "hidden",
  },
  cardName: { fontSize: 18, fontWeight: "700", paddingRight: 40 },
  number: { fontSize: 20, letterSpacing: 1, marginTop: 28, paddingRight: 40 },
  meta: { marginTop: 20 },
  type: { marginTop: 4, fontSize: 13, fontWeight: "600" },
  iconCol: { position: "absolute", right: 10, top: 10, gap: 6, alignItems: "center" },
  menu: {
    position: "absolute", right: 48, top: 90, backgroundColor: "#fff",
    borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14, elevation: 6, gap: 10,
  },
  menuItem: { fontSize: 15, fontWeight: "600", paddingVertical: 4 },
  stripe: { height: 36, backgroundColor: "#000", marginLeft: -18, marginRight: 28, marginTop: 4 },
  cvvRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 24 },
  cvvLabel: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  cvvValue: { fontSize: 20, letterSpacing: 2, minWidth: 60 },
  notes: { marginTop: 16, fontStyle: "italic", paddingRight: 40 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 24 },
  modalBox: { backgroundColor: "#fff", borderRadius: 12, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  notesInput: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, minHeight: 80, padding: 10, textAlignVertical: "top" },
  modalRow: { flexDirection: "row", justifyContent: "flex-end", gap: 24, marginTop: 14 },
});