import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Book, books as fallback, server } from "./library";
export const website = (
  process.env.EXPO_PUBLIC_WEBSITE_URL ||
  server.replace(/:8765(?=\/|$)/, ":3000")
).replace(/\/$/, "");
const key = "stoic:website-catalogue:v2";
function valid(value: unknown): value is Book[] {
  return (
    Array.isArray(value) &&
    value.every(
      (b) =>
        typeof b?.id === "string" &&
        typeof b.title === "string" &&
        typeof b.classLabel === "string" &&
        Array.isArray(b.pages) &&
        Array.isArray(b.cues),
    )
  );
}
export function useSyncedLibrary() {
  const [books, setBooks] = useState<Book[]>(fallback);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const alive = useRef(true);
  const inFlight = useRef(false);
  const synced = useRef(false);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (alive.current) setRefreshing(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(website + "/api/app-library", {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Catalogue unavailable");
      const result = await response.json();
      if (!valid(result.books)) throw new Error("Invalid catalogue");
      const next: Book[] = result.books.map((b: Book) => ({
        ...b,
        artworkUrl: new URL(
          b.artworkUrl || "/images/books/learning-cover-atlas.png",
          website,
        ).href,
      }));
      synced.current = true;
      if (alive.current) {
        setBooks(next);
        setOffline(false);
      }
      await AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    } catch {
      if (alive.current) setOffline(true);
    } finally {
      clearTimeout(timer);
      inFlight.current = false;
      if (alive.current) setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    alive.current = true;
    void AsyncStorage.getItem(key)
      .then((raw) => {
        try {
          const cached = JSON.parse(raw || "null");
          if (alive.current && !synced.current && valid(cached))
            setBooks(cached);
        } catch {}
      })
      .catch(() => {});
    void refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, 60000);
    return () => {
      alive.current = false;
      listener.remove();
      clearInterval(timer);
    };
  }, [refresh]);
  return { books, refresh, refreshing, offline };
}
