import React from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

interface RemoteImageProps {
  uri: string;
  /** Thumbnail box; the source request is sized to twice this for retina (#1627). */
  width?: number;
  height?: number;
  accessibilityLabel: string;
}

/**
 * Remote images go through expo-image for caching, placeholders and
 * downscale-on-decode thumbnails instead of the core Image (#1627).
 */
export function RemoteImage({
  uri,
  width = 96,
  height = 96,
  accessibilityLabel,
}: RemoteImageProps) {
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={[styles.frame, { width, height }]}>
      <Image
        source={{ uri, width: width * 2, height: height * 2 }}
        style={[styles.image, { width, height }]}
        cachePolicy="memory-disk"
        contentFit="cover"
        transition={150}
        recyclingKey={uri}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
  },
  image: {
    flex: 1,
  },
});
