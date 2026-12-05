import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout } from '../theme';

/**
 * Contenitore comune a tutte le schermate:
 * gestisce safe area, padding laterale e larghezza massima sul web.
 */
export default function ScreenContainer({
  children,
  contentContainerStyle,
  scrollRef,
  onContentSizeChange,
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const sidePadding = width >= 1024 ? 32 : width >= 600 ? 26 : 18;

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: insets.top + 20,
          paddingLeft: sidePadding,
          paddingRight: sidePadding,
        },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={onContentSizeChange}
      scrollEventThrottle={16}
    >
      <View style={[styles.content, contentContainerStyle]}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 44,
  },
  content: {
    width: '100%',
    maxWidth: layout.maxWidth,
    alignSelf: 'center',
  },
});
