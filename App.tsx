import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  AppState,
  BackHandler,
  FlatList,
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  setAudioModeAsync,
  useAudioPlaylist,
  useAudioPlaylistStatus,
} from "expo-audio";
import {
  Book,
  Progress,
  download,
  isDownloaded,
  loadProgress,
  saveProgress,
  server,
  uri,
} from "./src/library";
import { useSyncedLibrary } from "./src/useSyncedLibrary";
import ArtCover from "./src/BookCover";
import EdgeBack from "./src/EdgeBack";
import MobileHome, { HomeTab } from "./src/MobileHome";
const accent = "#ff3918";
function Button({
  title,
  onPress,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        pressed && { opacity: 0.65 },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={s.buttonText}>{title}</Text>
    </Pressable>
  );
}
function Reader({
  book,
  initial,
  offline,
  close,
  autoplay = false,
}: {
  book: Book;
  initial: Progress;
  offline: boolean;
  close: () => void;
  autoplay?: boolean;
}) {
  const player = useAudioPlaylist({
    sources: book.cues.map((c) => ({ uri: uri(c.audio, offline) })),
    updateInterval: 500,
  });
  const status = useAudioPlaylistStatus(player);
  const [playbackError, setPlaybackError] = useState("");
  const [checkingAudio, setCheckingAudio] = useState(false);
  const [pageFailed, setPageFailed] = useState(false);
  const cueIndex = Math.max(0, status.currentIndex);
  const cue = book.cues[cueIndex] || book.cues[0];
  const manualTarget = useRef<number | null>(null);
  const completed = useRef(new Set(initial.completed));
  const initialized = useRef(false);
  const lastSave = useRef(0);
  const turn = useRef(new Animated.Value(0)).current;
  const [reduced, setReduced] = useState(false);
  const latest = useRef({
    cue: initial.cue,
    seconds: initial.seconds,
    completed: initial.completed,
  });
  function lockScreen() {
    try { player.setActiveForLockScreen(true, { title: book.title, artist: cue.name }); }
    catch { /* Playback remains available when system controls are unsupported. */ }
  }
  async function listen() {
    setPlaybackError("");
    setCheckingAudio(true);
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" });
      if (!offline) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          const response = await fetch(uri(cue.audio), { method: "HEAD", signal: controller.signal });
          if (!response.ok) throw new Error("Audio unavailable");
        } finally { clearTimeout(timer); }
      }
      if (status.duration > 0 && status.currentTime >= status.duration - 0.1) await player.seekTo(0);
      lockScreen();
      player.play();
    } catch {
      setPlaybackError("Audio could not load. Check that your phone and computer are on the same Wi-Fi and try Listen again.");
    } finally { setCheckingAudio(false); }
  }
  useEffect(() => { setPageFailed(false); }, [cue.page]);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const sub = player.addListener(
      "trackChanged",
      ({ previousIndex, currentIndex }) => {
        if (manualTarget.current === currentIndex) {
          manualTarget.current = null;
          return;
        }
        if (initialized.current && currentIndex === previousIndex + 1) {
          completed.current.add(book.cues[previousIndex].id);
          latest.current = {
            cue: currentIndex,
            seconds: 0,
            completed: [...completed.current],
          };
          void saveProgress(book.id, latest.current);
        }
      },
    );
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch(() => {});
    manualTarget.current = Math.min(initial.cue, book.cues.length - 1);
    player.skipTo(manualTarget.current);
  }, []);
  useEffect(() => {
    if (
      !status.isLoaded ||
      initialized.current ||
      status.currentIndex !== Math.min(initial.cue, book.cues.length - 1)
    )
      return;
    initialized.current = true;
    void player
      .seekTo(
        status.duration > 0 && initial.seconds >= status.duration - 0.1
          ? 0
          : initial.seconds,
      )
      .then(() => {
        if (autoplay) {
          void listen();
        }
      }).catch(() => setPlaybackError("Could not resume audio. Tap Listen to retry."));
  }, [status.isLoaded, status.currentIndex]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", () => {
      void saveProgress(book.id, latest.current);
    });
    return () => {
      sub.remove();
      void saveProgress(book.id, latest.current);
    };
  }, [book.id]);
  useEffect(() => {
    if (!initialized.current) return;
    const ended =
      status.didJustFinish ||
      (cueIndex === book.cues.length - 1 &&
        status.duration > 0 &&
        status.currentTime >= status.duration - 0.1 &&
        !status.playing);
    if (!status.isLoaded && !ended) return;
    if (ended) completed.current.add(cue.id);
    latest.current = {
      cue: cueIndex,
      seconds: status.currentTime,
      completed: [...completed.current],
    };
    if (Date.now() - lastSave.current > 1500 || ended) {
      lastSave.current = Date.now();
      void saveProgress(book.id, latest.current);
    }
  }, [
    status.currentTime,
    status.didJustFinish,
    status.playing,
    status.isLoaded,
    cueIndex,
  ]);
  useEffect(() => {
    turn.setValue(reduced ? 0 : 1);
    if (!reduced)
      Animated.timing(turn, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }).start();
  }, [cue.page, reduced]);
  function move(delta: number) {
    if (cueIndex + delta < 0 || cueIndex + delta >= book.cues.length) return;
    manualTarget.current = cueIndex + delta;
    player.skipTo(cueIndex + delta);
  }
  return (
    <View style={s.reader}>
      <View style={s.row}>
        <Button
          title="Chapters"
          onPress={() => {
            player.pause();
            void saveProgress(book.id, latest.current);
            close();
          }}
        />
        <Text style={s.tag}>
          PAGE {cue.page} / {book.pages.length}
        </Text>
      </View>
      <Text style={s.cardTitle}>{book.title}</Text>
      <Animated.Image
        accessibilityLabel={`Book page ${cue.page}`}
        resizeMode="contain"
        onError={() => setPageFailed(true)}
        source={{ uri: uri(book.pages[cue.page - 1], offline) }}
        style={[
          s.page,
          {
            transform: [
              { perspective: 1000 },
              {
                rotateY: turn.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "-80deg"],
                }),
              },
            ],
          },
        ]}
      />
      {pageFailed && <Text accessibilityRole="alert" style={s.caption}>Book page could not load. Check your connection, then reopen this chapter.</Text>}
      {!!playbackError && <Text accessibilityRole="alert" style={s.caption}>{playbackError}</Text>}
      <Text style={s.tag}>{cue.name} · Kokoro</Text>
      <Text style={s.caption}>{cue.text}</Text>
      <Text style={s.tag}>
        {Math.floor(status.currentTime)}s /{" "}
        {Math.round(status.duration || Number(cue.duration))}s{" "}
        {status.isBuffering ? " · Buffering" : ""}
      </Text>
      <View style={s.row}>
        <Button
          title="Previous"
          disabled={cueIndex === 0}
          onPress={() => move(-1)}
        />
        <Button
          title={checkingAudio ? "Connecting…" : status.playing ? "Pause" : "Listen"}
          disabled={checkingAudio}
          onPress={() => {
            if (status.playing) {
              player.pause();
              void saveProgress(book.id, latest.current);
            } else { void listen(); }
          }}
        />
        <Button
          title="Next"
          disabled={cueIndex === book.cues.length - 1}
          onPress={() => move(1)}
        />
      </View>
    </View>
  );
}
function Detail({
  book,
  back,
  autoRead = false,
}: {
  book: Book;
  back: () => void;
  autoRead?: boolean;
}) {
  const [progress, setProgress] = useState<Progress>();
  const [reading, setReading] = useState<Progress>();
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState<number>();
  const [error, setError] = useState("");
  async function refresh(launch = false) {
    const next = await loadProgress(book.id);
    setProgress(next);
    setOffline(await isDownloaded(book.id));
    if (launch && book.readerReady !== false) setReading(next);
  }
  useEffect(() => {
    void refresh(autoRead);
  }, [book.id]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (reading) {
        setReading(undefined);
        void refresh();
      } else back();
      return true;
    });
    return () => sub.remove();
  }, [reading]);
  if (reading)
    return (
      <EdgeBack onBack={() => { setReading(undefined); void refresh(); }}>
      <Reader
        book={book}
        initial={reading}
        offline={offline}
        autoplay={autoRead}
        close={() => {
          setReading(undefined);
          void refresh();
        }}
      />
      </EdgeBack>
    );
  return (
    <EdgeBack onBack={back}>
    <ScrollView contentContainerStyle={s.detail}>
      <Button title="Back to library" onPress={back} />
      <ArtCover book={book} large />
      <Text style={s.tag}>
        {book.classLabel} · {book.subject}
      </Text>
      <Text style={s.title}>{book.title}</Text>
      <Text style={s.subtitle}>{book.description}</Text>
      <Button
        title="Continue reading"
        disabled={!progress || book.readerReady === false}
        onPress={() => setReading(progress)}
      />
      <Button
        title={
          offline
            ? "Downloaded · Available offline"
            : busy !== undefined
              ? `Downloading ${Math.round(busy * 100)}%`
              : "Download book and audio"
        }
        disabled={offline || busy !== undefined || book.readerReady === false}
        onPress={async () => {
          setError("");
          setBusy(0);
          try {
            await download(book, setBusy);
            setOffline(true);
          } catch {
            setError(
              "Download failed. Check the content server connection and retry.",
            );
          } finally {
            setBusy(undefined);
          }
        }}
      />
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Text style={s.heading}>Chapters</Text>
      {book.readerReady === false && (
        <Text style={s.subtitle}>
          This book is listed on the website. Its mobile reader is being
          prepared.
        </Text>
      )}
      {book.cues.map((cue, i) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chapter ${i + 1}: ${cue.title}`}
          key={cue.id}
          onPress={() =>
            setReading({
              cue: i,
              seconds: 0,
              completed: progress?.completed || [],
            })
          }
          style={s.chapter}
        >
          <Text style={s.chapterNumber}>{String(i + 1).padStart(2, "0")}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{cue.title}</Text>
            <Text style={s.tag}>
              {cue.name} · {Math.round(Number(cue.duration))} seconds
            </Text>
          </View>
          <Text style={s.tag}>
            {progress?.completed.includes(cue.id) ? "Listened ✓" : "Read ›"}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
    </EdgeBack>
  );
}
export default function App() {
  const { books, refresh, refreshing, offline } = useSyncedLibrary();
  const [selected, setSelected] = useState<Book>();
  const [autoRead, setAutoRead] = useState(false);
  const [tab, setTab] = useState<HomeTab>("Home");
  useEffect(() => {
    setSelected((current) =>
      current ? books.find((book) => book.id === current.id) : undefined,
    );
  }, [books]);
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />
      {selected ? (
        <Detail
          key={selected.id}
          book={selected}
          autoRead={autoRead}
          back={() => {
            setSelected(undefined);
            setAutoRead(false);
          }}
        />
      ) : (
        <MobileHome
          books={books}
          refresh={refresh}
          refreshing={refreshing}
          offline={offline}
          tab={tab}
          onTab={setTab}
          onOpen={(book, resume = false) => {
            setAutoRead(resume);
            setSelected(book);
          }}
        />
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#080808",
    paddingTop: Platform.OS === "android" ? 28 : 0,
  },
  library: { padding: 20, paddingBottom: 40 },
  logo: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 4,
    color: "white",
    marginBottom: 28,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#fff",
    lineHeight: 40,
    marginVertical: 12,
  },
  subtitle: { fontSize: 16, color: "#bbb", lineHeight: 24, marginBottom: 20 },
  heading: {
    fontSize: 23,
    fontWeight: "700",
    color: "white",
    marginVertical: 18,
  },
  input: {
    backgroundColor: "#202020",
    color: "white",
    padding: 16,
    borderRadius: 14,
    marginBottom: 18,
  },
  chip: {
    backgroundColor: "#252525",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 24,
    marginRight: 8,
  },
  card: { flex: 1, maxWidth: "50%", marginBottom: 26 },
  cover: {
    width: "100%",
    aspectRatio: 0.72,
    borderRadius: 12,
    backgroundColor: "#242424",
  },
  tag: { color: "#b7b7b7", fontSize: 12, lineHeight: 19, marginVertical: 6 },
  cardTitle: { color: "white", fontSize: 16, fontWeight: "700" },
  button: {
    backgroundColor: accent,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 5,
    minHeight: 48,
  },
  buttonText: { color: "white", fontWeight: "700", fontSize: 14 },
  detail: { padding: 20 },
  heroCover: {
    width: 190,
    height: 265,
    alignSelf: "center",
    borderRadius: 14,
    marginVertical: 22,
  },
  chapter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#292929",
  },
  chapterNumber: { fontSize: 23, color: "#aaa" },
  reader: { flex: 1, padding: 16 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  page: { flex: 1, width: "100%", marginVertical: 12 },
  caption: { color: "#ddd", fontSize: 14, lineHeight: 20, maxHeight: 100 },
  error: { color: "#ffb2a5", marginVertical: 12 },
});
