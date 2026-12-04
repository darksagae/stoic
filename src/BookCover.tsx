import React, { useEffect, useState } from "react";
import { View, Image, Text, Platform } from "react-native";
import { Book } from "./library";
export default function BookCover({
  book,
  large = false,
  compact = false,
  ratio = 1,
}: {
  book: Book;
  large?: boolean;
  compact?: boolean;
  ratio?: number;
}) {
  const art = Number(book.art) || 0;
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const tile = Math.max(frame.width, frame.height);
  const [artFailed, setArtFailed] = useState(false);
  useEffect(() => setArtFailed(false), [book.artworkUrl]);
  return (
    <View
      onLayout={(event) => setFrame(event.nativeEvent.layout)}
      style={[
        {
          overflow: "hidden",
          width: large ? 210 : "100%",
          aspectRatio: ratio,
          borderRadius: large ? 12 : 3,
          backgroundColor: "#242424",
          alignSelf: "center",
        },
        large && { marginVertical: 22 },
      ]}
    >
      <Image
        accessible={false}
        source={
          book.artworkUrl && !artFailed
            ? { uri: book.artworkUrl }
            : require("../assets/learning-cover-atlas.png")
        }
        onError={() => setArtFailed(true)}
        style={{
          position: "absolute",
          width: tile * 4,
          height: tile * 4,
          left: -(art % 4) * tile - (tile - frame.width) / 2,
          top: -Math.floor(art / 4) * tile - (tile - frame.height) / 2,
        }}
      />
      <Text
        style={{
          position: "absolute",
          top: 8,
          left: 8,
          color: "white",
          backgroundColor: "#0008",
          fontSize: compact ? 8 : 10,
          fontWeight: "700",
          padding: 4,
          borderRadius: 3,
        }}
      >
        {book.classLabel}
      </Text>
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "#0006",
          alignItems: "center",
          padding: compact ? 5 : 10,
        }}
      >
        <Text
          style={{ color: "#ccc", fontSize: 8, letterSpacing: compact ? 1 : 3 }}
        >
          STOIC LABS
        </Text>
        <Text
          style={{
            color: "white",
            fontWeight: "700",
            fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
            fontSize: large ? 25 : compact ? 15 : 21,
            textAlign: "center",
            marginVertical: 5,
          }}
        >
          {book.title.toUpperCase()}
        </Text>
        <Text style={{ color: "#e9c478", fontSize: 8, letterSpacing: 2 }}>
          {book.subject.toUpperCase()}
        </Text>
      </View>
    </View>
  );
}
