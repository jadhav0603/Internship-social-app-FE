import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import {DynamicBackground} from '../../components/feed/DynamicBackground';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {
  blockAccount,
  BlockedAccount,
  loadBlockedAccounts,
  unblockAccount,
} from '../../services/settingsService';
import {settingsStyles} from '../../styles/settingsStyles';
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
  const [accountNameInput, setAccountNameInput] = useState('');
  const [blockedAccounts, setBlockedAccounts] = useState<BlockedAccount[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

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

  const handleBlock = async () => {
    setBusy(true);
    setStatus('');
    setError('');

    try {
      await blockAccount(accountNameInput);
      const accounts = await loadBlockedAccounts();
      setBlockedAccounts(accounts);
      setAccountNameInput('');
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
      <DynamicBackground />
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
            onChangeText={setAccountNameInput}
            style={settingsStyles.textInput}
            autoCapitalize="words"
            placeholder="Enter account name"
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        <Pressable onPress={handleBlock} disabled={busy} style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>{busy ? 'Updating...' : 'Block'}</Text>
        </Pressable>

        <View style={settingsStyles.cardShell}>
          <LinearGradient
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.02)']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={settingsStyles.cardGradient}
          />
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
    borderColor: 'rgba(255,77,106,0.45)',
    backgroundColor: 'rgba(255,77,106,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  unblockButtonText: {
    color: Colors.like,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold,
  },
});
