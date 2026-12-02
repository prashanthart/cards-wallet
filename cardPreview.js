import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { textOn, subTextOn } from "./cardTheme";

export default function CardPreview({
  name, holder, cardType, number, expiry, cvv, color,
}) {
  const [back, setBack] = useState(false);
  const txt = textOn(color);
  const sub = subTextOn(color);

  // preview never shows more than the last 4 digits
  const digits = number.replace(/\D/g, "");
  const shown = digits ? digits.slice(-4).padStart(4, "•") : "••••";
  const masked = `•••• •••• •••• ${shown}`;

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setBack(!back)}
        style={[s.card, { backgroundColor: color }]}
      >
        {!back ? (
          <>
            <Text style={[s.name, { color: txt }]}>{name || "Card name"}</Text>
            <Text style={[s.number, { color: txt }]}>{masked}</Text>
            <Text style={[s.meta, { color: sub }]}>
              {holder || "Holder name"}   Exp: {expiry || "MM/YY"}
            </Text>
            <Text style={[s.type, { color: sub }]}>{cardType || "Card type"}</Text>
          </>
        ) : (
          <>
            <View style={s.stripe} />
            <View style={s.cvvRow}>
              <Text style={[s.cvvLabel, { color: txt, borderColor: txt }]}>CVV</Text>
              <Text style={[s.cvvValue, { color: txt }]}>
                {"•".repeat(cvv.length || 3)}
              </Text>
            </View>
          </>
        )}
        <View style={s.flipIcon}>
          <Ionicons name="sync-outline" size={22} color={txt} />
        </View>
      </TouchableOpacity>
      <Text style={s.hint}>Preview · tap the card to flip</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { height: 200, borderRadius: 16, padding: 18 },
  name: { fontSize: 18, fontWeight: "700", paddingRight: 40 },
  number: { fontSize: 20, letterSpacing: 1, marginTop: 28, paddingRight: 40 },
  meta: { marginTop: 20 },
  type: { marginTop: 4, fontSize: 13, fontWeight: "600" },
  flipIcon: { position: "absolute", right: 14, top: 14 },
  stripe: { height: 36, backgroundColor: "#000", marginLeft: -18, marginRight: 28, marginTop: 4 },
  cvvRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 24 },
  cvvLabel: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  cvvValue: { fontSize: 20, letterSpacing: 2, minWidth: 60 },
  hint: { textAlign: "center", color: "#888", fontSize: 12, marginTop: 6, marginBottom: 14 },
});