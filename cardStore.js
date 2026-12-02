import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { DEFAULT_COLOR } from "./cardTheme";

const INDEX_KEY = "card_ids";
const readIds = async () =>
  JSON.parse((await SecureStore.getItemAsync(INDEX_KEY)) || "[]");

export async function getCards() {
  const ids = await readIds();
  const cards = await Promise.all(
    ids.map(async (id) => {
      const raw = await SecureStore.getItemAsync(`card_${id}`);
      return raw ? JSON.parse(raw) : null;
    })
  );
  return cards.filter(Boolean);
}

export async function addCard({ name, holder, cardType, color, number, expiry, cvv }) {
  const id = Crypto.randomUUID();
  const card = {
    id, name, holder, cardType, expiry, cvv,
    color: color || DEFAULT_COLOR,
    number: number.replace(/\s/g, ""),
    notes: "",
  };
  await SecureStore.setItemAsync(`card_${id}`, JSON.stringify(card));
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify([...(await readIds()), id]));
  return card;
}

export async function updateCard(id, changes) {
  const raw = await SecureStore.getItemAsync(`card_${id}`);
  if (!raw) return;
  await SecureStore.setItemAsync(
    `card_${id}`,
    JSON.stringify({ ...JSON.parse(raw), ...changes })
  );
}

export async function removeCard(id) {
  await SecureStore.deleteItemAsync(`card_${id}`);
  const ids = await readIds();
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify(ids.filter((x) => x !== id)));
}

export const maskNumber = (n) => "•••• •••• •••• " + n.slice(-4);
export const formatFull = (n) => n.replace(/(.{4})/g, "$1 ").trim();

export function isValidCard(number) {
  const d = number.replace(/\s/g, "");
  if (!/^\d{13,19}$/.test(d)) return false;
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = parseInt(d[i], 10);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}