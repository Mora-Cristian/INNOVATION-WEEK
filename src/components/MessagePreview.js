import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { getChannelMeta } from '../data/categories';
import { cardShadow, colors, radius } from '../theme';
import { getInitials } from '../utils/format';
import HighlightedText from './HighlightedText';

/**
 * Anteprima credibile per EMAIL, SMS e CHAT.
 * Tutti i brand sono inventati e non vengono usati loghi reali.
 */
export default function MessagePreview({ message, revealed = false }) {
  const clues = revealed ? message.indizi : [];
  const channel = getChannelMeta(message.canale);

  return (
    <View style={styles.card}>
      <View style={styles.channelBar}>
        <View style={styles.channelBadge}>
          <Ionicons name={channel.icon} size={13} color={colors.primary} />
          <Text style={styles.channelLabel}>{channel.shortLabel}</Text>
        </View>
        <Text style={styles.channelTime}>{message.ora ?? 'oggi'}</Text>
      </View>

      {message.canale === 'email' ? (
        <EmailView message={message} clues={clues} />
      ) : null}
      {message.canale === 'sms' ? <SmsView message={message} clues={clues} /> : null}
      {message.canale === 'chat' ? <ChatView message={message} clues={clues} /> : null}

      <View style={styles.demoFooter}>
        <Ionicons name="flask-outline" size={12} color={colors.textDim} />
        <Text style={styles.demoText}>Messaggio dimostrativo · brand inventati</Text>
      </View>
    </View>
  );
}

function EmailView({ message, clues }) {
  return (
    <View style={styles.emailBody}>
      <View style={styles.emailHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(message.mittente)}</Text>
        </View>
        <View style={styles.emailHeaderText}>
          <Text style={styles.displayName}>{message.mittente}</Text>
          <HighlightedText
            text={message.indirizzo ?? ''}
            clues={clues}
            style={styles.address}
          />
        </View>
      </View>

      <Text style={styles.subject}>{message.oggetto}</Text>
      <View style={styles.divider} />
      <HighlightedText text={message.testo} clues={clues} style={styles.bodyText} />
    </View>
  );
}

function SmsView({ message, clues }) {
  return (
    <View style={styles.smsBody}>
      <View style={styles.smsHeader}>
        <View style={styles.smsAvatar}>
          <Ionicons name="chatbox-ellipses" size={18} color={colors.primary} />
        </View>
        <View style={styles.smsHeaderText}>
          <HighlightedText text={message.mittente} clues={clues} style={styles.displayName} />
          <HighlightedText
            text={message.numero ?? 'numero non disponibile'}
            clues={clues}
            style={styles.address}
          />
        </View>
        <Ionicons name="information-circle-outline" size={18} color={colors.textDim} />
      </View>

      <View style={styles.smsBubble}>
        <HighlightedText text={message.testo} clues={clues} style={styles.bodyText} />
        <Text style={styles.bubbleTime}>{message.ora ?? 'oggi'}</Text>
      </View>
    </View>
  );
}

function ChatView({ message, clues }) {
  const conversation = message.conversazione ?? message.mittente;

  return (
    <View style={styles.chatBody}>
      <View style={styles.chatHeader}>
        <View style={styles.chatAvatar}>
          <Text style={styles.avatarText}>{getInitials(conversation)}</Text>
        </View>
        <View style={styles.chatHeaderText}>
          <HighlightedText text={conversation} clues={clues} style={styles.displayName} />
          <HighlightedText
            text={message.numero ?? 'online'}
            clues={clues}
            style={styles.chatStatus}
          />
        </View>
        <View style={styles.chatActions}>
          <Ionicons name="call-outline" size={18} color={colors.textMuted} />
          <Ionicons name="videocam-outline" size={20} color={colors.textMuted} />
        </View>
      </View>

      <View style={styles.chatCanvas}>
        <Text style={styles.chatDay}>OGGI</Text>
        <View style={styles.chatBubble}>
          <HighlightedText text={message.testo} clues={clues} style={styles.bodyText} />
          <View style={styles.chatMeta}>
            <Text style={styles.bubbleTime}>{message.ora ?? 'oggi'}</Text>
            <Ionicons name="checkmark-done" size={13} color={colors.primary} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  channelBar: {
    alignItems: 'center',
    backgroundColor: colors.backgroundElevated,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  channelBadge: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  channelLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  channelTime: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '600',
  },
  emailBody: {
    padding: 16,
  },
  emailHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.28)',
    borderRadius: radius.md,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  avatarText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  emailHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  displayName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  address: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  subject: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
    lineHeight: 23,
    marginTop: 14,
  },
  divider: {
    backgroundColor: colors.border,
    height: 1,
    marginVertical: 13,
  },
  bodyText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  smsBody: {
    padding: 16,
  },
  smsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  smsAvatar: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  smsHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  smsBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderBottomLeftRadius: 5,
    borderRadius: radius.lg,
    marginTop: 14,
    maxWidth: '94%',
    padding: 14,
  },
  bubbleTime: {
    color: colors.textDim,
    fontSize: 10,
    marginTop: 8,
    textAlign: 'right',
  },
  chatBody: {
    backgroundColor: colors.backgroundElevated,
  },
  chatHeader: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 13,
  },
  chatAvatar: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  chatHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  chatStatus: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  chatActions: {
    flexDirection: 'row',
    gap: 12,
  },
  chatCanvas: {
    minHeight: 150,
    padding: 14,
  },
  chatDay: {
    alignSelf: 'center',
    color: colors.textDim,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 12,
  },
  chatBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderBottomLeftRadius: 5,
    borderRadius: radius.lg,
    maxWidth: '92%',
    padding: 13,
  },
  chatMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'flex-end',
    marginTop: 7,
  },
  demoFooter: {
    alignItems: 'center',
    backgroundColor: colors.backgroundElevated,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    paddingVertical: 7,
  },
  demoText: {
    color: colors.textDim,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
