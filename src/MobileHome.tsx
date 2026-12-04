import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Book, Progress, isDownloaded, loadProgress } from "./library";
import BookCover from "./BookCover";
import ClassMarquee from "./ClassMarquee";
export type HomeTab = "Home" | "Classes" | "Discover" | "Library" | "Downloads";
type Recent = { book: Book; progress: Progress };
type Props = {
  books: Book[];
  refresh: () => Promise<void>;
  refreshing: boolean;
  offline: boolean;
  tab: HomeTab;
  onTab: (tab: HomeTab) => void;
  onOpen: (book: Book, resume?: boolean) => void;
};
const tabs: {
  name: HomeTab;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  active: React.ComponentProps<typeof Ionicons>["name"];
}[] = [
  { name: "Home", icon: "home-outline", active: "home" },
  { name: "Classes", icon: "school-outline", active: "school" },
  { name: "Discover", icon: "compass-outline", active: "compass" },
  { name: "Library", icon: "library-outline", active: "library" },
  {
    name: "Downloads",
    icon: "cloud-download-outline",
    active: "cloud-download",
  },
];
const labels = [
  "Baby",
  "Middle",
  "Top",
  ...Array.from({ length: 7 }, (_, i) => `Primary ${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `Senior ${i + 1}`),
  "University",
];
export default function MobileHome({
  books,
  refresh,
  refreshing,
  offline,
  tab,
  onTab,
  onOpen,
}: Props) {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All classes");
  const [recent, setRecent] = useState<Recent[]>([]);
  const [downloaded, setDownloaded] = useState<string[]>([]);
  const search = useRef<React.ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    let alive = true;
    async function history() {
      const entries = await Promise.all(
        books.map(async (book) => ({
          book,
          progress: await loadProgress(book.id),
          downloaded: await isDownloaded(book.id),
        })),
      );
      if (alive) {
        setRecent(
          entries
            .filter(
              (e) =>
                e.progress.seconds > 0 ||
                e.progress.cue > 0 ||
                e.progress.completed.length > 0,
            )
            .sort(
              (a, b) =>
                (b.progress.updatedAt || 0) - (a.progress.updatedAt || 0),
            ),
        );
        setDownloaded(
          entries.filter((e) => e.downloaded).map((e) => e.book.id),
        );
      }
    }
    void history();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void history();
    });
    return () => {
      alive = false;
      listener.remove();
    };
  }, [books]);
  useEffect(() => {
    if (tab === "Discover") search.current?.focus();
  }, [tab]);
  const classes = useMemo(
    () => [
      "All classes",
      ...labels.filter((label) => books.some((b) => b.classLabel === label)),
    ],
    [books],
  );
  const size = Math.min(138, Math.round((width - 40) / 2.9));
  const small = Math.min(112, Math.round((width - 40) / 3.4));
  const latest = recent[0];
  const libraryIds = new Set([...recent.map((r) => r.book.id), ...downloaded]);
  const filtered = books.filter(
    (b) =>
      (category === "All classes" || b.classLabel === category) &&
      `${b.title} ${b.subject} ${b.classLabel}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (tab !== "Library" || libraryIds.has(b.id)) &&
      (tab !== "Downloads" || downloaded.includes(b.id)),
  );
  function chooseClass(label: string) {
    setCategory(label);
    setQuery("");
    onTab("Discover");
  }
  function seeAll(subject?: string) {
    setQuery(subject || "");
    setCategory("All classes");
    onTab("Discover");
  }
  function cover(book: Book, w: number, portrait = false) {
    return (
      <View style={{ width: w }}>
        <BookCover book={book} compact ratio={portrait ? 0.74 : 1} />
      </View>
    );
  }
  function shelf(
    title: string,
    list: Book[],
    portrait = false,
    continueShelf = false,
  ) {
    if (!list.length) return null;
    return (
      <View style={h.shelf}>
        <View style={h.shelfHeading}>
          <Text style={h.sectionTitle}>{title}</Text>
          {!continueShelf && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`See all ${title}`}
              onPress={() =>
                seeAll(title === "Science & discovery" ? "Science" : undefined)
              }
              hitSlop={8}
            >
              <View style={h.inline}>
                <Text style={h.seeAll}>SEE ALL</Text>
                <Ionicons name="chevron-forward" size={16} color="#eee" />
              </View>
            </Pressable>
          )}
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={list}
          keyExtractor={(b) => b.id}
          contentContainerStyle={h.rail}
          initialNumToRender={5}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${continueShelf ? "Continue" : "Open"} ${item.title}, ${item.classLabel}`}
              onPress={() =>
                onOpen(
                  item,
                  continueShelf && recent.some((r) => r.book.id === item.id),
                )
              }
              style={{ width: continueShelf ? small : size, marginRight: 10 }}
            >
              {cover(item, continueShelf ? small : size, portrait)}
              {!continueShelf && (
                <Text numberOfLines={1} style={h.bookLabel}>
                  {item.title}
                </Text>
              )}
              {continueShelf && recent.find((r) => r.book.id === item.id) && (
                <View style={h.progressTrack}>
                  <View
                    style={[
                      h.progressFill,
                      {
                        width: `${Math.min(100, Math.round((((recent.find((r) => r.book.id === item.id)?.progress.cue || 0) + 1) / item.cues.length) * 100))}%`,
                      },
                    ]}
                  />
                </View>
              )}
            </Pressable>
          )}
        />
      </View>
    );
  }
  const header = (
    <View style={h.header}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={h.hello}>HELLO</Text>
        <Text numberOfLines={1} style={h.greeting}>
          Your learning space
        </Text>
      </View>
      <View style={h.headerActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search books"
          onPress={() => seeAll()}
          hitSlop={6}
          style={h.searchButton}
        >
          <Ionicons name="search" size={20} color="white" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open my library"
          onPress={() => onTab("Library")}
          style={h.libraryPill}
        >
          <Ionicons name="bookmark" size={16} color="#ff492b" />
          <Text style={h.pillText}>MY LIBRARY</Text>
        </Pressable>
        <View accessible={false} style={h.avatar}>
          <Text style={h.avatarText}>S</Text>
        </View>
      </View>
    </View>
  );
  const catalogueHeader = (
    <View style={h.catalogueHeader}>
      <Text style={h.screenTitle}>
        {tab === "Discover"
          ? category === "All classes"
            ? "Discover books"
            : category
          : tab === "Library"
            ? "Your library"
            : "Downloads"}
      </Text>
      {tab === "Discover" && (
        <>
          <TextInput
            ref={search}
            accessibilityLabel="Search the original website catalogue"
            placeholder="Books, subjects or classes"
            placeholderTextColor="#888"
            value={query}
            onChangeText={setQuery}
            style={h.input}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 18 }}
          >
            {["All classes", ...labels].map((label) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: category === label }}
                key={label}
                onPress={() => setCategory(label)}
                style={[h.chip, category === label && h.selectedChip]}
              >
                <Text
                  style={{
                    color: category === label ? "#fff" : "#aaa",
                    fontSize: 12,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      {tab === "Library" && (
        <Text style={h.description}>
          Your reading history and downloaded books.
        </Text>
      )}
      {tab === "Downloads" && (
        <Text style={h.description}>
          Ready to read and listen without internet.
        </Text>
      )}
    </View>
  );
  return (
    <View style={h.app}>
      {header}
      {tab === "Home" ? (
        <ScrollView
          style={{ flex: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor="white"
            />
          }
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
              <View style={h.marquee}>
            <ClassMarquee
              classes={classes}
              selected={category}
              onSelect={chooseClass}
              compact
            />
          </View>
          {offline && (
            <Text style={[h.description, { paddingHorizontal: 20 }]}>
              Offline · Showing your saved catalogue
            </Text>
          )}
          {shelf(
            recent.length ? "Continue playing" : "Start learning",
            recent.length ? recent.map((r) => r.book) : books.slice(0, 10),
            false,
            true,
          )}
          {shelf(
            "Picked for you",
            [
              ...books.filter((b) => b.classSlug.startsWith("senior")),
              ...books.filter((b) => b.classSlug === "primary-6"),
            ].slice(0, 10),
            true,
          )}
          {shelf("Explore the library", books.slice(1, 13))}
          {latest
            ? shelf(
                `More ${latest.book.subject.toLowerCase()} for you`,
                books
                  .filter(
                    (b) =>
                      b.subject === latest.book.subject &&
                      b.id !== latest.book.id,
                  )
                  .slice(0, 10),
              )
            : shelf(
                "Science & discovery",
                books
                  .filter(
                    (b) => b.subject === "Science" || b.subject === "Biology",
                  )
                  .slice(0, 10),
              )}
          {shelf("Mathematics made clear", books.filter(b => b.subject === "Mathematics"))}
          {shelf("Reading & language", books.filter(b => b.subject === "English"))}
          {shelf("Early learning", books.filter(b => ["Baby", "Middle", "Top"].includes(b.classLabel)))}
          {shelf("Primary school", books.filter(b => b.classSlug.startsWith("primary")))}
          {shelf("Secondary school", books.filter(b => b.classSlug.startsWith("senior")))}
          {shelf("University essentials", books.filter(b => b.classSlug === "university"))}
          {shelf(
            "For every stage",
            books.filter((_, i) => i % 4 === 0),
          )}
        </ScrollView>
      ) : tab === "Classes" ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
              <Text style={[h.screenTitle, { paddingHorizontal: 20 }]}>
            Find your class
          </Text>
          <View style={h.marquee}>
            <ClassMarquee
              classes={classes}
              selected={category}
              onSelect={chooseClass}
            />
          </View>
          {classes.slice(1).map((label) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`Browse ${label} books`}
              onPress={() => chooseClass(label)}
              style={h.classRow}
            >
              <Ionicons name="school-outline" color="#aaa" size={22} />
              <Text style={h.classText}>{label}</Text>
              <Text style={h.count}>
                {books.filter((b) => b.classLabel === label).length} books
              </Text>
              <Ionicons name="chevron-forward" color="#888" size={18} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <FlatList
          key={tab}
          data={filtered}
          numColumns={2}
          keyExtractor={(b) => b.id}
          ListHeaderComponent={catalogueHeader}
          contentContainerStyle={{ paddingBottom: 24 }}
          columnWrapperStyle={{ paddingHorizontal: 20, gap: 14 }}
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.title}, ${item.classLabel}`}
              onPress={() => onOpen(item)}
              style={{ flex: 1, maxWidth: "50%", marginBottom: 22 }}
            >
              <BookCover book={item} ratio={0.84} />
              <Text style={h.gridTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={h.bookLabel}>
                {item.classLabel} · {item.subject}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={h.empty}>
              <Ionicons
                name={
                  tab === "Downloads"
                    ? "cloud-download-outline"
                    : "library-outline"
                }
                size={38}
                color="#666"
              />
              <Text style={h.emptyTitle}>
                {tab === "Discover"
                  ? "No matching books"
                  : tab === "Downloads"
                    ? "Your downloads live here"
                    : "Your next chapter is waiting"}
              </Text>
              <Text style={h.description}>
                {tab === "Downloads"
                  ? "Open a book and download it with its narration."
                  : tab === "Library"
                    ? "Start reading a book and find it here next time."
                    : "Try another title, subject or class."}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setQuery("");
                  setCategory("All classes");
                  onTab("Home");
                }}
                style={h.browse}
              >
                <Text style={{ color: "white", fontWeight: "700" }}>
                  Browse books
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
      {latest && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Resume ${latest.book.title}`}
          onPress={() => onOpen(latest.book, true)}
          style={h.mini}
        >
          <View
            style={{
              width: 42,
              height: 46,
              overflow: "hidden",
              borderRadius: 5,
            }}
          >
            <BookCover book={latest.book} compact />
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={h.miniTitle}>
              {latest.book.cues[latest.progress.cue]?.title ||
                latest.book.title}
            </Text>
            <Text numberOfLines={1} style={h.miniSubtitle}>
              {latest.book.title}
            </Text>
          </View>
          <View style={h.miniPlay}>
            <Ionicons name="play" size={23} color="#242424" />
          </View>
        </Pressable>
      )}
      <View style={h.tabs}>
        {tabs.map((item) => (
          <Pressable
            key={item.name}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item.name }}
            accessibilityLabel={item.name}
            onPress={() => {
              if (item.name === "Library" || item.name === "Downloads") {
                setQuery("");
                setCategory("All classes");
              }
              onTab(item.name);
            }}
            style={h.tab}
          >
            <Ionicons
              name={tab === item.name ? item.active : item.icon}
              color={tab === item.name ? "#fff" : "#696969"}
              size={24}
            />
            <Text style={[h.tabLabel, tab === item.name && { color: "white" }]}>
              {item.name}
            </Text>
            {tab === item.name && <View style={h.activeDot} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
const h = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#090909" },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  hello: { color: "#888", fontSize: 10, fontWeight: "600", marginBottom: 5 },
  greeting: { color: "#eee", fontSize: 16 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 9 },
  searchButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#262626",
    alignItems: "center",
    justifyContent: "center",
  },
  libraryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    backgroundColor: "#262626",
    paddingHorizontal: 10,
    minHeight: 36,
  },
  pillText: { color: "#eee", fontSize: 9, fontWeight: "700" },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e94124",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "white", fontWeight: "900", fontSize: 19 },
  marquee: { paddingHorizontal: 20 },
  shelf: { marginBottom: 24 },
  shelfHeading: {
    paddingHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    color: "#f3f3f3",
    fontSize: 20,
    fontWeight: "700",
    flexShrink: 1,
  },
  inline: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 32 },
  seeAll: { color: "#ddd", fontSize: 10, fontWeight: "700" },
  rail: { paddingHorizontal: 20 },
  bookLabel: { color: "#8f8f8f", fontSize: 12, marginTop: 8, lineHeight: 17 },
  progressTrack: { height: 2, backgroundColor: "#333", marginTop: 3 },
  progressFill: { height: 2, backgroundColor: "#ff3c29" },
  catalogueHeader: { paddingBottom: 10 },
  screenTitle: {
    color: "white",
    fontSize: 27,
    fontWeight: "700",
    marginBottom: 18,
    marginHorizontal: 20,
  },
  input: {
    marginHorizontal: 20,
    backgroundColor: "#252525",
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 12,
    color: "white",
    marginBottom: 15,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    backgroundColor: "#242424",
    borderRadius: 24,
  },
  selectedChip: { backgroundColor: "#e83a22" },
  description: {
    color: "#999",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
    marginHorizontal: 20,
  },
  classRow: {
    marginHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: "#222",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  classText: { color: "#eee", fontSize: 16, flex: 1 },
  count: { color: "#888", fontSize: 12 },
  gridTitle: {
    color: "#eee",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 10,
    lineHeight: 20,
  },
  empty: { paddingHorizontal: 28, paddingVertical: 40, alignItems: "center" },
  emptyTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "700",
    marginVertical: 16,
  },
  browse: {
    backgroundColor: "#ec3c22",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    marginTop: 5,
  },
  mini: {
    marginHorizontal: 12,
    marginBottom: 2,
    backgroundColor: "#292929",
    borderRadius: 14,
    padding: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 64,
    borderWidth: 1,
    borderColor: "#393939",
  },
  miniTitle: {
    color: "#eee",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  miniSubtitle: { color: "#aaa", fontSize: 12 },
  miniPlay: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
  },
  tabs: {
    flexDirection: "row",
    paddingTop: 13,
    paddingBottom: Platform.OS === "android" ? 14 : 6,
    minHeight: 72,
    borderTopWidth: 1,
    borderColor: "#242424",
    backgroundColor: "#090909",
  },
  tab: { flex: 1, alignItems: "center", gap: 6, minHeight: 48 },
  tabLabel: { fontSize: 10, color: "#777" },
  activeDot: {
    position: "absolute",
    top: -12,
    width: 20,
    height: 2,
    borderRadius: 1,
    backgroundColor: "#f3452b",
  },
});
