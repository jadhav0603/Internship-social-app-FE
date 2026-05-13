import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {useTheme} from '../../context/ThemeContext';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {
  blockAccount,
  blockAccountById,
  BlockAccountSuggestion,
  BlockedAccount,
  loadBlockAccountSuggestions,
  loadBlockedAccounts,
  unblockAccount,
} from '../../services/settingsService';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {Colors, Fonts} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'BlockedAccounts'>;

const formatBlockedDate = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  return date.toLocaleDateString();
};

export const BlockedAccountsScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const [accountNameInput, setAccountNameInput] = useState('');
  const [suggestions, setSuggestions] = useState<BlockAccountSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<BlockAccountSuggestion | null>(null);
  const [blockedAccounts, setBlockedAccounts] = useState<BlockedAccount[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accountNameInput.trim() && selectedSuggestion) {
      setSelectedSuggestion(null);
    }
  }, [accountNameInput, selectedSuggestion]);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const nextSuggestions = await loadBlockAccountSuggestions(accountNameInput, 12);
        if (!mounted) {
          return;
        }

        setSuggestions(nextSuggestions);
      } catch {
        if (mounted) {
          setSuggestions([]);
        }
      } finally {
        if (mounted) {
          setLoadingSuggestions(false);
        }
      }
    }, 220);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [accountNameInput]);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const accounts = await loadBlockedAccounts();
        if (mounted) {
          setBlockedAccounts(accounts);
        }
      } catch {
        if (mounted) {
          setError('Could not load blocked accounts.');
        }
      }
    };

    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const matchesSuggestionInput = (suggestion: BlockAccountSuggestion, input: string) => {
    const normalizedInput = input.trim().toLowerCase();
    if (!normalizedInput) {
      return false;
    }

    return (
      suggestion.displayName.toLowerCase() === normalizedInput ||
      suggestion.username.toLowerCase() === normalizedInput ||
      suggestion.email.toLowerCase() === normalizedInput ||
      `@${suggestion.username.toLowerCase()}` === normalizedInput
    );
  };

  const handleBlock = async () => {
    setBusy(true);
    setStatus('');
    setError('');

    try {
      const suggestionFromInput =
        (selectedSuggestion && matchesSuggestionInput(selectedSuggestion, accountNameInput)
          ? selectedSuggestion
          : null) ||
        suggestions.find(entry => matchesSuggestionInput(entry, accountNameInput));

      if (suggestionFromInput) {
        await blockAccountById(suggestionFromInput.id);
      } else {
        await blockAccount(accountNameInput);
      }

      const accounts = await loadBlockedAccounts();
      setBlockedAccounts(accounts);
      setAccountNameInput('');
      setSuggestions([]);
      setSelectedSuggestion(null);
      setStatus('Account blocked.');
    } catch (blockError: unknown) {
      const message = blockError instanceof Error ? blockError.message : 'Could not block account.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async (account: BlockedAccount) => {
    setBusy(true);
    setStatus('');
    setError('');

    try {
      await unblockAccount(account.id);
      const accounts = await loadBlockedAccounts();
      setBlockedAccounts(accounts);
      setStatus(`Unblocked ${account.username}.`);
    } catch {
      setError('Could not unblock account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={settingsStyles.root}>
      <StatusBar
        translucent
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
      />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader
          title="Blocked"
          subtitle="Manage accounts you do not want to interact with"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.formWrap}>
        <View>
          <Text style={settingsStyles.inputLabel}>Block Account Name</Text>
          <TextInput
            value={accountNameInput}
            onChangeText={(nextValue) => {
              setAccountNameInput(nextValue);
              setSelectedSuggestion(null);
            }}
            style={settingsStyles.textInput}
            autoCapitalize="none"
            placeholder="Enter account name"
            placeholderTextColor={Colors.text.tertiary}
          />
        </View>

        {loadingSuggestions ? (
          <Text style={styles.suggestionStatus}>Looking up accounts...</Text>
        ) : suggestions.length > 0 ? (
          <View style={settingsStyles.cardShell}>
            <View style={settingsStyles.cardContent}>
              {suggestions.map((suggestion, index) => {
                const active = selectedSuggestion?.id === suggestion.id;

                return (
                  <View key={suggestion.id}>
                    <Pressable
                      onPress={() => {
                        setSelectedSuggestion(suggestion);
                        setAccountNameInput(suggestion.displayName);
                      }}
                      style={[settingsStyles.optionRow, active && styles.suggestionRowActive]}>
                      <View style={styles.suggestionAvatar}>
                        <Text style={styles.suggestionAvatarText}>
                          {(suggestion.displayName || suggestion.username).charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={settingsStyles.optionContent}>
                        <Text style={settingsStyles.optionTitle}>{suggestion.displayName}</Text>
                        <Text style={settingsStyles.optionSubtitle}>
                          @{suggestion.username}
                          {suggestion.email ? ` - ${suggestion.email}` : ''}
                        </Text>
                      </View>
                      {suggestion.isFriend ? (
                        <View style={styles.friendPill}>
                          <Text style={styles.friendPillText}>Friend</Text>
                        </View>
                      ) : null}
                    </Pressable>
                    {index < suggestions.length - 1 ? <View style={settingsStyles.rowDivider} /> : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : accountNameInput.trim().length > 0 ? (
          <Text style={styles.suggestionStatus}>No matching users found.</Text>
        ) : (
          <Text style={styles.suggestionStatus}>Start typing to search friends and other users.</Text>
        )}

        <Pressable onPress={handleBlock} disabled={busy} style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>{busy ? 'Updating...' : 'Block'}</Text>
        </Pressable>

        <View style={settingsStyles.cardShell}>
          <View style={settingsStyles.cardContent}>
            {blockedAccounts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>No blocked accounts</Text>
                <Text style={styles.emptySubtitle}>
                  Accounts you block will appear here.
                </Text>
              </View>
            ) : (
              blockedAccounts.map((account, index) => (
                <View key={account.id}>
                  <View style={settingsStyles.optionRow}>
                    <View style={settingsStyles.optionContent}>
                      <Text style={settingsStyles.optionTitle}>{account.username}</Text>
                      <Text style={settingsStyles.optionSubtitle}>
                        Blocked on {formatBlockedDate(account.blockedAt)}
                      </Text>
                    </View>
                    <Pressable
                      disabled={busy}
                      onPress={() => {
                        void handleUnblock(account);
                      }}
                      style={styles.unblockButton}>
                      <Text style={styles.unblockButtonText}>Unblock</Text>
                    </Pressable>
                  </View>
                  {index < blockedAccounts.length - 1 ? <View style={settingsStyles.rowDivider} /> : null}
                </View>
              ))
            )}
          </View>
        </View>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  emptyState: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: 'center',
  },
  suggestionStatus: {
    marginTop: -2,
    marginBottom: 2,
    color: Colors.text.tertiary,
    fontSize: Fonts.size.sm,
  },
  suggestionRowActive: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  suggestionAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.bg.elevated,
  },
  suggestionAvatarText: {
    color: Colors.text.primary,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.bold,
  },
  friendPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#29634B',
    backgroundColor: 'rgba(41,99,75,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  friendPillText: {
    color: '#8EE6BD',
    fontSize: 11,
    fontWeight: Fonts.weight.semibold,
    letterSpacing: 0.2,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.text.secondary,
    fontSize: Fonts.size.sm,
    textAlign: 'center',
  },
  unblockButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#5A2833',
    backgroundColor: '#2A171D',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  unblockButtonText: {
    color: Colors.like,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
});
