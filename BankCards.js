import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View, Text, FlatList, TouchableOpacity, Modal, TextInput, Alert,
  StyleSheet, ScrollView, KeyboardAvoidingView, BackHandler,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getCards, addCard, removeCard, updateCard, isValidCard } from "./cardStore";
import { CARD_COLORS, DEFAULT_COLOR, textOn } from "./cardTheme";
import CardItem from "./cardItem";
import CardPreview from "./cardPreview";

const CARD_TYPES = [
  "Credit Card",
  "Debit Card",
  "Prepaid Card",
  "Forex / Travel Card",
  "Gift Card",
  "Corporate Card",
  "Virtual Card",
  "Store / Retail Card",
  "Charge Card",
  "Others",
];

const empty = {
  name: "", holder: "", cardType: "", customType: "",
  color: DEFAULT_COLOR, number: "", expiry: "", cvv: "",
};

const MODES = [
  { key: "both", label: "Both" },
  { key: "name", label: "Card name" },
  { key: "holder", label: "Holder name" },
];

export default function BankCards({ onBack }) {
  const [cards, setCards] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [typeOpen, setTypeOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("both");

  const load = useCallback(async () => setCards(await getCards()), []);

  useEffect(() => { load(); }, [load]);

  // Android hardware back button returns to the landing page
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter((c) => {
      const byName = c.name.toLowerCase().includes(q);
      const byHolder = c.holder.toLowerCase().includes(q);
      if (mode === "name") return byName;
      if (mode === "holder") return byHolder;
      return byName || byHolder;
    });
  }, [cards, query, mode]);

  const closeForm = () => {
    setForm(empty);
    setTypeOpen(false);
    setFormOpen(false);
  };

  const finalType =
    form.cardType === "Others" ? form.customType.trim() : form.cardType;

  const onAdd = async () => {
    if (!form.name.trim() || !form.holder.trim()) return Alert.alert("Enter card name and holder name");
    if (!form.cardType) return Alert.alert("Select a card type");
    if (form.cardType === "Others" && !form.customType.trim())
      return Alert.alert("Enter the card type");
    if (!isValidCard(form.number)) return Alert.alert("Invalid card number");
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.expiry)) return Alert.alert("Expiry must be MM/YY");
    if (!/^\d{3,4}$/.test(form.cvv)) return Alert.alert("CVV must be 3 or 4 digits");

    await addCard({
      name: form.name.trim(),
      holder: form.holder.trim(),
      cardType: finalType,
      color: form.color,
      number: form.number,
      expiry: form.expiry,
      cvv: form.cvv,
    });
    closeForm();
    load();
  };

  const set = (key) => (text) => setForm({ ...form, [key]: text });

  const pickType = (type) => {
    setForm({ ...form, cardType: type, customType: type === "Others" ? form.customType : "" });
    setTypeOpen(false);
  };

  const colorName =
    CARD_COLORS.find((c) => c.value === form.color)?.name || "Custom";

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Ionicons name="arrow-back" size={26} color="#111" />
        </TouchableOpacity>
        <Text style={s.screenTitle}>Bank Cards</Text>
      </View>

      {/* SEARCH */}
      <View style={s.searchBox}>
        <Ionicons name="search-outline" size={20} color="#777" />
        <TextInput
          style={s.searchInput}
          placeholder={
            mode === "name" ? "Search by card name"
            : mode === "holder" ? "Search by holder name"
            : "Search by card or holder name"
          }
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

      <View style={s.chips}>
        {MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[s.chip, mode === m.key && s.chipActive]}
            onPress={() => setMode(m.key)}
          >
            <Text style={[s.chipText, mode === m.key && s.chipTextActive]}>{m.label}</Text>
          </TouchableOpacity>
        ))}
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
              ? "No cards yet. Tap + to add one."
              : "No cards match your search."}
          </Text>
        }
        renderItem={({ item }) => (
          <CardItem
            card={item}
            onRemove={async (id) => { await removeCard(id); load(); }}
            onSaveNotes={async (id, notes) => { await updateCard(id, { notes }); load(); }}
          />
        )}
      />

      <TouchableOpacity style={s.fab} onPress={() => setFormOpen(true)}>
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      {/* ADD CARD FORM */}
      <Modal visible={formOpen} animationType="slide" onRequestClose={closeForm}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={s.form}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <Text style={s.title}>Add card</Text>

            <CardPreview
              name={form.name}
              holder={form.holder}
              cardType={finalType}
              number={form.number}
              expiry={form.expiry}
              cvv={form.cvv}
              color={form.color}
            />

            <Text style={s.label}>Card color: {colorName}</Text>
            <View style={s.swatches}>
              {CARD_COLORS.map((c) => {
                const selected = form.color === c.value;
                return (
                  <TouchableOpacity
                    key={c.value}
                    onPress={() => setForm({ ...form, color: c.value })}
                    style={[s.swatch, { backgroundColor: c.value }, selected && s.swatchSelected]}
                  >
                    {selected && <Ionicons name="checkmark" size={20} color={textOn(c.value)} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput style={s.input} placeholder="Card name (e.g. HDFC Regalia)" value={form.name} onChangeText={set("name")} />
            <TextInput style={s.input} placeholder="Card holder name" value={form.holder} onChangeText={set("holder")} />

            <TouchableOpacity
              style={[s.input, s.dropdown]}
              onPress={() => setTypeOpen(!typeOpen)}
              activeOpacity={0.7}
            >
              <Text style={form.cardType ? s.dropdownValue : s.dropdownPlaceholder}>
                {form.cardType || "Select card type"}
              </Text>
              <Ionicons name={typeOpen ? "chevron-up" : "chevron-down"} size={20} color="#666" />
            </TouchableOpacity>

            {typeOpen && (
              <View style={s.options}>
                {CARD_TYPES.map((t, i) => (
                  <TouchableOpacity
                    key={t}
                    style={[s.option, i === CARD_TYPES.length - 1 && { borderBottomWidth: 0 }]}
                    onPress={() => pickType(t)}
                  >
                    <Text style={[s.optionText, form.cardType === t && s.optionActive]}>{t}</Text>
                    {form.cardType === t && <Ionicons name="checkmark" size={18} color="#2a5bd7" />}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {form.cardType === "Others" && (
              <TextInput
                style={s.input}
                placeholder="Enter card type (e.g. Metro Card)"
                value={form.customType}
                onChangeText={set("customType")}
                maxLength={30}
              />
            )}

            <TextInput style={s.input} placeholder="Card number" keyboardType="number-pad" maxLength={23} value={form.number} onChangeText={set("number")} />
            <TextInput style={s.input} placeholder="Expiry (MM/YY)" maxLength={5} value={form.expiry} onChangeText={set("expiry")} />
            <TextInput style={s.input} placeholder="CVV" keyboardType="number-pad" secureTextEntry maxLength={4} value={form.cvv} onChangeText={set("cvv")} />

            <TouchableOpacity style={s.save} onPress={onAdd}>
              <Text style={s.saveText}>Save card</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={closeForm}>
              <Text style={s.cancel}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 60, backgroundColor: "#f4f6fb" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  backBtn: { padding: 4 },
  screenTitle: { fontSize: 26, fontWeight: "700" },
  title: { fontSize: 26, fontWeight: "700", marginBottom: 16 },
  searchBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#dde2ee",
    paddingHorizontal: 12, height: 46,
  },
  searchInput: { flex: 1, fontSize: 16 },
  chips: { flexDirection: "row", gap: 8, marginTop: 10, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: "#e6eaf5" },
  chipActive: { backgroundColor: "#2a5bd7" },
  chipText: { color: "#444", fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  empty: { textAlign: "center", color: "#888", marginTop: 60 },
  fab: {
    position: "absolute", right: 22, bottom: 34, width: 58, height: 58,
    borderRadius: 29, backgroundColor: "#2a5bd7", alignItems: "center", justifyContent: "center", elevation: 6,
  },
  form: { padding: 22, paddingTop: 70, paddingBottom: 300 },
  label: { fontSize: 15, fontWeight: "600", marginBottom: 10 },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 18 },
  swatch: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "transparent",
  },
  swatchSelected: { borderColor: "#2a5bd7" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 16 },
  dropdown: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  dropdownPlaceholder: { fontSize: 16, color: "#999" },
  dropdownValue: { fontSize: 16, color: "#000" },
  options: {
    borderWidth: 1, borderColor: "#ccc", borderRadius: 10,
    marginTop: -6, marginBottom: 12, backgroundColor: "#fff", overflow: "hidden",
  },
  option: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 12, paddingHorizontal: 14,
    borderBottomWidth: 1, borderBottomColor: "#eee",
  },
  optionText: { fontSize: 16, color: "#222" },
  optionActive: { color: "#2a5bd7", fontWeight: "700" },
  save: { backgroundColor: "#2a5bd7", padding: 14, borderRadius: 10, alignItems: "center", marginTop: 6 },
  saveText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  cancel: { textAlign: "center", color: "#555", marginTop: 16, fontSize: 16 },
});