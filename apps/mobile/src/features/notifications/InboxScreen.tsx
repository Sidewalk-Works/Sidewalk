import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PushNotificationManager } from '../../services/pushNotificationManager';
import { useForegroundPush } from '../../hooks/useForegroundPush';
import { RefreshableList } from '../../ui/RefreshableList';

export interface InboxItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
}

/**
 * In-app notifications inbox. Foreground pushes show a banner (#1567) and the
 * list refreshes when one arrives while the app is open (#1565).
 */
export function InboxScreen({
  manager,
  loadItems,
  onNotificationTapped,
}: {
  manager: PushNotificationManager;
  loadItems: () => Promise<InboxItem[]>;
  onNotificationTapped?: (target: { kind: 'report' | 'case' | 'inbox'; id?: string }) => void;
}) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const refresh = useCallback(async () => {
    setItems(await loadItems());
  }, [loadItems]);

  const { banner, dismiss } = useForegroundPush(manager, refresh);

  useEffect(() => {
    void refresh();
    void manager.configureAndroidChannels();
    const unsubscribe = onNotificationTapped
      ? manager.onNotificationTapped(onNotificationTapped)
      : undefined;
    return () => unsubscribe?.();
  }, [refresh, manager, onNotificationTapped]);

  return (
    <View style={styles.container}>
      {banner ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Notification banner: ${banner.title}`}
          style={styles.banner}
          onPress={dismiss}
        >
          <Text style={styles.bannerTitle}>{banner.title}</Text>
          <Text style={styles.bannerBody}>{banner.body}</Text>
        </TouchableOpacity>
      ) : null}
      <RefreshableList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.row, item.read ? styles.rowRead : null]}>
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.rowBody}>{item.body}</Text>
          </View>
        )}
        onRefresh={refresh}
        emptyTitle="No notifications"
        emptyMessage="You are all caught up."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  banner: { backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1, borderRadius: 8, padding: 12 },
  bannerTitle: { fontWeight: '600' },
  bannerBody: { marginTop: 4, color: '#475569' },
  row: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  rowRead: { opacity: 0.6 },
  rowTitle: { fontWeight: '500' },
  rowBody: { marginTop: 2, color: '#64748b' },
});
