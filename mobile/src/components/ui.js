import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, radii, spacing, typography } from '../theme'

export function Screen({ children, scroll = true, style }) {
  const Container = scroll ? ScrollView : View
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Container
        style={[styles.screen, style]}
        contentContainerStyle={scroll ? styles.scrollContent : undefined}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </Container>
    </SafeAreaView>
  )
}

export function Button({ children, onPress, variant = 'primary', disabled, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.buttonText, variant === 'secondary' && styles.buttonSecondaryText]}>
        {children}
      </Text>
    </Pressable>
  )
}

export function IconButton({ children, onPress, tone = 'neutral', style }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        tone === 'danger' && styles.iconDanger,
        tone === 'brand' && styles.iconBrand,
        pressed && styles.pressed,
        style,
      ]}
    >
      {children}
    </Pressable>
  )
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function TextField({ label, value, onChangeText, error, style, ...props }) {
  return (
    <View style={style}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.faint}
        style={[styles.input, error && styles.inputError]}
        {...props}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  )
}

export function Notice({ children, tone = 'info', style }) {
  const toneStyle = tone === 'danger' ? styles.noticeDanger : tone === 'warning' ? styles.noticeWarning : styles.noticeInfo
  return (
    <View style={[styles.notice, toneStyle, style]}>
      <Text style={styles.noticeText}>{children}</Text>
    </View>
  )
}

export function EmptyState({ icon, title, body }) {
  return (
    <View style={styles.empty}>
      {icon}
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  )
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.brand} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  )
}

export function Sheet({ visible, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  )
}

export function SegmentControl({ options, value, onChange }) {
  return (
    <View style={styles.segmentRow}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{option.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export const uiStyles = styles

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.surface,
    borderColor: '#edf0f3',
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  button: {
    minHeight: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.lg,
  },
  buttonSecondary: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  buttonDanger: { backgroundColor: colors.danger },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  buttonSecondaryText: { color: colors.text },
  disabled: { opacity: 0.55 },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  iconDanger: { backgroundColor: colors.dangerSoft },
  iconBrand: { backgroundColor: colors.brandSoft },
  label: { ...typography.caption, fontWeight: '700', marginBottom: spacing.xs, color: '#374151' },
  input: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, marginTop: spacing.xs, fontSize: 12 },
  notice: { borderRadius: radii.md, padding: spacing.md, borderWidth: 1 },
  noticeInfo: { backgroundColor: colors.infoSoft, borderColor: '#bfdbfe' },
  noticeWarning: { backgroundColor: colors.warningSoft, borderColor: '#fde68a' },
  noticeDanger: { backgroundColor: colors.dangerSoft, borderColor: '#fecaca' },
  noticeText: { fontSize: 13, lineHeight: 18, color: colors.text, fontWeight: '600' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: spacing.sm },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  emptyBody: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  loading: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: spacing.sm },
  loadingText: { color: colors.muted, fontSize: 13 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
  },
  segmentRow: { flexDirection: 'row', gap: spacing.sm },
  segment: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  segmentSelected: { backgroundColor: colors.brand, borderColor: colors.brand },
  segmentText: { color: colors.muted, fontSize: 13, fontWeight: '800', textTransform: 'capitalize' },
  segmentTextSelected: { color: '#fff' },
})
