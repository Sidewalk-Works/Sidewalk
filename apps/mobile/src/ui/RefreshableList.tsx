import React, { useCallback, useState } from 'react';
import { FlatList, FlatListProps, RefreshControl } from 'react-native';
import { EmptyState } from './EmptyState';

type Props<T> = Omit<FlatListProps<T>, 'refreshControl' | 'ListEmptyComponent'> & {
  onRefresh: () => Promise<void>;
  emptyTitle: string;
  emptyMessage?: string;
};

/** The one list to use for list screens: pull-to-refresh plus a shared empty state. */
export function RefreshableList<T>({ onRefresh, emptyTitle, emptyMessage, ...props }: Props<T>) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <FlatList
      // Tuned for long report/case lists: cheaper first paint, smaller window,
      // clipped off-screen rows, and bounded cell batching (#1625).
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews
      {...props}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListEmptyComponent={<EmptyState title={emptyTitle} message={emptyMessage} />}
    />
  );
}
