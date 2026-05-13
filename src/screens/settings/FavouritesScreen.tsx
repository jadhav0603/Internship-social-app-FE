import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {useTheme} from '../../context/ThemeContext';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {
  favouriteAccount,
  favouriteAccountById,
  FavouriteAccount,
  FavouriteAccountSuggestion,
  loadBlockAccountSuggestions,
  loadFavouriteAccounts,
  unfavouriteAccount,
} from '../../services/settingsService';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {Colors, Fonts} from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Favourites'>;

const formatFavouriteDate = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  return date.toLocaleDateString();
};

export const FavouritesScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const [accountNameInput, setAccountNameInput] = useState('');
  const [suggestions, setSuggestions] = useState<FavouriteAccountSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<FavouriteAccountSuggestion | null>(null);
  const [favouriteAccounts, setFavouriteAccounts] = useState<FavouriteAccount[]>([]);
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
        const accounts = await loadFavouriteAccounts();
        if (mounted) {
          setFavouriteAccounts(accounts);
        }
      } catch {
        if (mounted) {
          setError('Could not load favourite accounts.');
        }
      }
    };

    hydrate().catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const matchesSuggestionInput = (suggestion: FavouriteAccountSuggestion, input: string) => {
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

  const handleAddFavourite = async () => {
    setBusy(true);
    setStatus('');
    setError('');

    try {
      if (selectedSuggestion) {
        await favouriteAccountById(selectedSuggestion.id);
      } else {
        const exactSuggestion = suggestions.find(entry => matchesSuggestionInput(entry, accountNameInput));
        if (exactSuggestion) {
          await favouriteAccountById(exactSuggestion.id);
        } else if (suggestions.length > 1 && accountNameInput.trim().length > 0) {
          throw new Error('Select an account from the suggestion list.');
        } else if (suggestions.length === 1 && accountNameInput.trim().length > 0) {
          await favouriteAccountById(suggestions[0].id);
        } else {
          await favouriteAccount(accountNameInput);
        }
      }

      const accounts = await loadFavouriteAccounts();
      setFavouriteAccounts(accounts);
      setAccountNameInput('');
      setSuggestions([]);
      setSelectedSuggestion(null);
      setStatus('Account added to favourites.');
    } catch (favouriteError: unknown) {
      const message =
        favouriteError instanceof Error ? favouriteError.message : 'Could not add favourite account.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFavourite = async (account: FavouriteAccount) => {
    setBusy(true);
    setStatus('');
    setError('');

    try {
      await unfavouriteAccount(account.id);
      const accounts = await loadFavouriteAccounts();
      setFavouriteAccounts(accounts);
      setStatus(`Removed ${account.username} from favourites.`);
    } catch {
      setError('Could not remove favourite account.');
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
          title="Favourites"
          subtitle="Save accounts you want to revisit quickly"
          showBackButton
          onBackPress={navigation.goBack}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={settingsStyles.formWrap}>
        <View>
          <Text style={settingsStyles.inputLabel}>Add Favourite Account</Text>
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

        <Pressable onPress={handleAddFavourite} disabled={busy} style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>{busy ? 'Updating...' : 'Add To Favourites'}</Text>
        </Pressable>

        <View style={settingsStyles.cardShell}>
          <View style={settingsStyles.cardContent}>
            {favouriteAccounts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>No favourite accounts yet</Text>
                <Text style={styles.emptySubtitle}>
                  Add accounts above and they will appear here.
                </Text>
              </View>
            ) : (
              favouriteAccounts.map((account, index) => (
                <View key={account.id}>
                  <View style={settingsStyles.optionRow}>
                    <View style={settingsStyles.optionContent}>
                      <Text style={settingsStyles.optionTitle}>{account.username}</Text>
                      <Text style={settingsStyles.optionSubtitle}>
                        Saved on {formatFavouriteDate(account.favouritedAt)}
                      </Text>
                    </View>
                    <Pressable
                      disabled={busy}
                      onPress={() => {
                        handleRemoveFavourite(account).catch(() => undefined);
                      }}
                      style={styles.removeButton}>
                      <Text style={styles.removeButtonText}>Remove</Text>
                    </Pressable>
                  </View>
                  {index < favouriteAccounts.length - 1 ? (
                    <View style={settingsStyles.rowDivider} />
                  ) : null}
                </View>
              ))
            )}
          </View>
        </View>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? (
          <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text>
        ) : null}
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
  removeButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#5A2833',
    backgroundColor: '#2A171D',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  removeButtonText: {
    color: Colors.like,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
});
