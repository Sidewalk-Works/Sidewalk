import React from 'react';
import { Switch, Text, View } from 'react-native';
import { DEFAULT_FLAGS, Flag, setOverride, useFlag } from './flags';

function Row({ flag }: { flag: Flag }) {
  const value = useFlag(flag);
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Text>{flag}</Text>
      <Switch accessibilityLabel={`Override ${flag}`} value={value} onValueChange={(v) => setOverride(flag, v)} />
    </View>
  );
}

/** Debug override menu. Renders nothing in production builds. */
export function FlagOverrides() {
  if (!__DEV__) return null;
  return (
    <View>
      {(Object.keys(DEFAULT_FLAGS) as Flag[]).map((flag) => (
        <Row key={flag} flag={flag} />
      ))}
    </View>
  );
}
