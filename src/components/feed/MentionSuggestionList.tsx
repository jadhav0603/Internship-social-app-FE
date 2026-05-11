import React, {memo} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {MentionUser} from '../../types';
import {Colors} from '../../theme/colors';
import {Fonts} from '../../theme/fonts';
import {SocialAvatar} from './SocialAvatar';

type Props = {
  suggestions: MentionUser[];
  searching: boolean;
  query: string | null;
  onSelect: (user: MentionUser) => void;
};

const SuggestionRow = memo(
  ({user, onSelect}: {user: MentionUser; onSelect: (u: MentionUser) => void}) => (
    <Pressable
      style={({pressed}) => [styles.row, pressed ? styles.rowPressed : null]}
      onPress={() => onSelect(user)}>
      <SocialAvatar
        name={user.displayName}
        uri={user.photoURL ?? undefined}
        size={38}
      />
      <View style={styles.rowInfo}>
        <Text style={styles.rowName} numberOfLines={1}>
          {user.displayName}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          Tap to mention
        </Text>
      </View>
    </Pressable>
  ),
);

export const MentionSuggestionList = memo(
  ({suggestions, searching, query, onSelect}: Props) => {
    if (query === null) {
      return null;
    }

    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mention People</Text>
          <Text style={styles.headerMeta}>
            {query.trim() ? `@${query.trim()}` : 'Suggested'}
          </Text>
        </View>

        {searching && suggestions.length === 0 ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color={Colors.accent.blue} />
          </View>
        ) : suggestions.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No matching people found</Text>
          </View>
        ) : (
          <FlatList
            data={suggestions}
            keyExtractor={item => item.id}
            renderItem={({item}) => <SuggestionRow user={item} onSelect={onSelect} />}
            keyboardShouldPersistTaps="always"
            showsVerticalScrollIndicator={false}
            style={styles.list}
          />
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    maxHeight: 240,
    backgroundColor: 'rgba(15,22,38,0.98)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(79,124,255,0.22)',
    shadowColor: '#07111F',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 14,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(79,124,255,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  headerMeta: {
    color: Colors.accent.blueLight,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
  },
  list: {
    maxHeight: 184,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowPressed: {
    backgroundColor: 'rgba(79,124,255,0.10)',
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    color: Colors.text.primary,
    fontSize: Fonts.size.base,
    fontWeight: Fonts.weight.semibold,
  },
  rowMeta: {
    marginTop: 2,
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
  },
  loaderWrap: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyWrap: {
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  emptyText: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.base,
  },
});
