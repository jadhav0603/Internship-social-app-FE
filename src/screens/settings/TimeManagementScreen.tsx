import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTheme} from '../../context/ThemeContext';
import {SettingsStackParamList} from '../../navigation/SettingsNavigator';
import {TimeManagementSettings} from '../../services/settingsService';
import {buildWeeklyUsage, useAppUsageStore} from '../../store/appUsageStore';
import {useSettingsStyles} from '../../styles/settingsStyles';
import {Colors, Fonts} from '../../theme';
import {SettingsHeader} from '../../components/settings/SettingsHeader';
import {ThemeToggle} from '../../components/settings/ThemeToggle';
import {savePersistedUsageByDaySeconds} from '../../services/appUsagePersistence';
import {
  fetchTimeManagementFromBackend,
  saveTimeManagementToBackend,
  syncTimeUsageSnapshotToBackend,
} from '../../services/timeManagementBackend';

type Props = NativeStackScreenProps<SettingsStackParamList, 'TimeManagement'>;

type TimeManagementFormState = {
  dailyLimitMinutes: string;
  reminderEveryMinutes: string;
  lockAtLimit: boolean;
  bedtimeMode: boolean;
  bedtimeStart: string;
  bedtimeEnd: string;
};

type UsageDay = {
  day: string;
  dayKey: string;
  minutes: number;
  isToday?: boolean;
};

const toFormState = (settings: TimeManagementSettings): TimeManagementFormState => ({
  dailyLimitMinutes: String(settings.dailyLimitMinutes),
  reminderEveryMinutes: String(settings.reminderEveryMinutes),
  lockAtLimit: settings.lockAtLimit,
  bedtimeMode: settings.bedtimeMode,
  bedtimeStart: settings.bedtimeStart,
  bedtimeEnd: settings.bedtimeEnd,
});

const formatMinutes = (minutes: number): string => {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return 'Off';
  }

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours > 0 && mins > 0) {
    return `${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${mins}m`;
};

const mergeUsageByDaySeconds = (
  primary: Record<string, number>,
  secondary: Record<string, number>,
): Record<string, number> => {
  const merged: Record<string, number> = {...secondary};

  Object.entries(primary).forEach(([dayKey, rawSeconds]) => {
    const seconds = Number(rawSeconds || 0);
    if (!Number.isFinite(seconds) || seconds < 0) {
      return;
    }

    const existing = Number(merged[dayKey] || 0);
    merged[dayKey] = Math.max(existing, Math.round(seconds));
  });

  return merged;
};

export const TimeManagementScreen: React.FC<Props> = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const settingsStyles = useSettingsStyles();
  const {isDarkMode} = useTheme();
  const [form, setForm] = useState<TimeManagementFormState>({
    dailyLimitMinutes: '120',
    reminderEveryMinutes: '30',
    lockAtLimit: false,
    bedtimeMode: false,
    bedtimeStart: '23:00',
    bedtimeEnd: '07:00',
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [dailyLimitExpanded, setDailyLimitExpanded] = useState(false);
  const [sleepModeExpanded, setSleepModeExpanded] = useState(false);
  const [activeBarDay, setActiveBarDay] = useState<string | null>(null);
  const [liveNowMs, setLiveNowMs] = useState(() => Date.now());
  const getUsageByDayWithLiveSession = useAppUsageStore(state => state.getUsageByDayWithLiveSession);
  const setUsageByDaySeconds = useAppUsageStore(state => state.setUsageByDaySeconds);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const data = await fetchTimeManagementFromBackend();
        if (mounted) {
          const localUsage = useAppUsageStore.getState().getUsageByDayWithLiveSession(Date.now());
          const mergedUsage = mergeUsageByDaySeconds(localUsage, data.usageByDaySeconds || {});

          setForm(toFormState(data.timeManagement));
          setUsageByDaySeconds(mergedUsage);
          await savePersistedUsageByDaySeconds(mergedUsage);
          syncTimeUsageSnapshotToBackend(mergedUsage).catch(() => {
            // Best effort sync for keeping backend usage history complete.
          });
        }
      } catch {
        if (mounted) {
          setError('Could not load time management settings.');
        }
      }
    };

    void hydrate();
    return () => {
      mounted = false;
    };
  }, [setUsageByDaySeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  const usageByDay = useMemo(
    () => getUsageByDayWithLiveSession(liveNowMs),
    [getUsageByDayWithLiveSession, liveNowMs],
  );

  const weeklyUsage = useMemo<UsageDay[]>(
    () => buildWeeklyUsage(usageByDay, liveNowMs),
    [usageByDay, liveNowMs],
  );

  const averageMinutes = useMemo(() => {
    if (weeklyUsage.length === 0) {
      return 0;
    }
    const total = weeklyUsage.reduce((sum, row) => sum + row.minutes, 0);
    return Math.round(total / weeklyUsage.length);
  }, [weeklyUsage]);

  const dailyLimitStatus = useMemo(() => {
    if (!form.lockAtLimit) {
      return 'Off';
    }
    const minutes = Number(form.dailyLimitMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return 'Off';
    }
    return formatMinutes(Math.round(minutes));
  }, [form.dailyLimitMinutes, form.lockAtLimit]);

  const sleepModeStatus = form.bedtimeMode ? `${form.bedtimeStart} - ${form.bedtimeEnd}` : 'Off';

  const persistSettings = async () => {
    setSaving(true);
    setStatus('');
    setError('');

    try {
      await saveTimeManagementToBackend({
        dailyLimitMinutes: Number(form.dailyLimitMinutes),
        reminderEveryMinutes: Number(form.reminderEveryMinutes),
        lockAtLimit: form.lockAtLimit,
        bedtimeMode: form.bedtimeMode,
        bedtimeStart: form.bedtimeStart.trim(),
        bedtimeEnd: form.bedtimeEnd.trim(),
      });
      setStatus('Time management settings saved.');
    } catch (saveError: unknown) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save time management settings.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const renderUsageChart = () => {
    const maxMinutes = Math.max(...weeklyUsage.map(item => item.minutes), 1);

    return (
      <View style={styles.chartWrap}>
        <View style={styles.barsRow}>
          {weeklyUsage.map(item => {
            const height = Math.max(16, Math.round((item.minutes / maxMinutes) * 174));
            const isActive = activeBarDay === item.day;
            const secondsSpent = usageByDay[item.dayKey] ?? 0;
            const minutesSpent = Math.max(0, Math.round(secondsSpent / 60));

            return (
              <Pressable
                key={item.day}
                style={styles.barItem}
                onPressIn={() => setActiveBarDay(item.day)}
                onPressOut={() => setActiveBarDay(null)}
                onHoverIn={() => setActiveBarDay(item.day)}
                onHoverOut={() => setActiveBarDay(null)}
                accessibilityRole="button"
                accessibilityLabel={`${item.day} usage ${formatMinutes(minutesSpent)}`}>
                {isActive ? (
                  <View style={styles.barTooltip}>
                    <Text style={styles.barTooltipText}>{formatMinutes(minutesSpent)}</Text>
                  </View>
                ) : (
                  <View style={styles.barTooltipSpacer} />
                )}
                <View style={[styles.bar, {height}]} />
                <Text style={[styles.barLabel, item.isToday && styles.barLabelToday]}>{item.day}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screenRoot}>
      <StatusBar
        translucent
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
      />
      <View style={{paddingTop: insets.top}}>
        <SettingsHeader title="Time management" showBackButton onBackPress={navigation.goBack} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.summaryBlock}>
          <Text style={styles.averageTime}>{formatMinutes(averageMinutes)}</Text>
          <Text style={styles.averageLabel}>Daily average</Text>
          <Text style={styles.averageDescription}>
            Average time that you spent per day using SocialApp in the last week.
          </Text>
        </View>

        {renderUsageChart()}

        <View style={styles.sectionDivider} />

        <View style={styles.manageSection}>
          <Text style={styles.manageSectionTitle}>Manage your time</Text>

          <Pressable
            style={styles.manageRow}
            onPress={() => setDailyLimitExpanded(value => !value)}
            accessibilityRole="button"
            accessibilityLabel="Daily limit">
            <Text style={styles.manageRowLabel}>Daily limit</Text>
            <View style={styles.manageRowRight}>
              <Text style={styles.manageRowStatus}>{dailyLimitStatus}</Text>
              <Text style={styles.manageRowArrow}>›</Text>
            </View>
          </Pressable>

          {dailyLimitExpanded ? (
            <View style={styles.expandedPanel}>
              <Text style={settingsStyles.inputLabel}>Daily limit (minutes)</Text>
              <TextInput
                value={form.dailyLimitMinutes}
                onChangeText={value => setForm(prev => ({...prev, dailyLimitMinutes: value}))}
                style={settingsStyles.textInput}
                keyboardType="number-pad"
                placeholder="120"
                placeholderTextColor={Colors.text.tertiary}
              />

              <Text style={[settingsStyles.inputLabel, styles.inputSpacer]}>Reminder every (minutes)</Text>
              <TextInput
                value={form.reminderEveryMinutes}
                onChangeText={value => setForm(prev => ({...prev, reminderEveryMinutes: value}))}
                style={settingsStyles.textInput}
                keyboardType="number-pad"
                placeholder="30"
                placeholderTextColor={Colors.text.tertiary}
              />

              <View style={styles.inlineToggleRow}>
                <Text style={styles.inlineToggleLabel}>Enable daily limit lock</Text>
                <ThemeToggle
                  value={form.lockAtLimit}
                  onToggle={() => setForm(prev => ({...prev, lockAtLimit: !prev.lockAtLimit}))}
                />
              </View>
            </View>
          ) : null}

          <Pressable
            style={styles.manageRow}
            onPress={() => setSleepModeExpanded(value => !value)}
            accessibilityRole="button"
            accessibilityLabel="Sleep mode">
            <Text style={styles.manageRowLabel}>Sleep mode</Text>
            <View style={styles.manageRowRight}>
              <Text style={styles.manageRowStatus}>{sleepModeStatus}</Text>
              <Text style={styles.manageRowArrow}>›</Text>
            </View>
          </Pressable>

          {sleepModeExpanded ? (
            <View style={styles.expandedPanel}>
              <View style={styles.inlineToggleRow}>
                <Text style={styles.inlineToggleLabel}>Enable sleep mode</Text>
                <ThemeToggle
                  value={form.bedtimeMode}
                  onToggle={() => setForm(prev => ({...prev, bedtimeMode: !prev.bedtimeMode}))}
                />
              </View>

              <Text style={settingsStyles.inputLabel}>Starts (HH:MM)</Text>
              <TextInput
                value={form.bedtimeStart}
                onChangeText={value => setForm(prev => ({...prev, bedtimeStart: value}))}
                style={settingsStyles.textInput}
                placeholder="23:00"
                placeholderTextColor={Colors.text.tertiary}
              />

              <Text style={[settingsStyles.inputLabel, styles.inputSpacer]}>Ends (HH:MM)</Text>
              <TextInput
                value={form.bedtimeEnd}
                onChangeText={value => setForm(prev => ({...prev, bedtimeEnd: value}))}
                style={settingsStyles.textInput}
                placeholder="07:00"
                placeholderTextColor={Colors.text.tertiary}
              />
            </View>
          ) : null}
        </View>

        <Pressable onPress={() => void persistSettings()} disabled={saving} style={settingsStyles.actionButton}>
          <Text style={settingsStyles.actionButtonText}>{saving ? 'Saving...' : 'Save Time Settings'}</Text>
        </Pressable>

        {status ? <Text style={settingsStyles.statusText}>{status}</Text> : null}
        {error ? <Text style={[settingsStyles.statusText, settingsStyles.statusError]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.bg.secondary,
  },
  scrollContent: {
    paddingHorizontal: 0,
    paddingBottom: 28,
  },
  summaryBlock: {
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  averageTime: {
    color: '#F5F7FB',
    fontSize: 46,
    fontWeight: Fonts.weight.bold,
    letterSpacing: -0.6,
  },
  averageLabel: {
    marginTop: -2,
    color: '#F5F7FB',
    fontSize: 40,
    fontWeight: Fonts.weight.semibold,
    letterSpacing: -0.2,
  },
  averageDescription: {
    marginTop: 10,
    color: 'rgba(224,230,240,0.72)',
    fontSize: 13,
    lineHeight: 19,
  },
  chartWrap: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
  },
  barsRow: {
    minHeight: 215,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  barItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '92%',
    borderRadius: 12,
    backgroundColor: Colors.accent.purple,
  },
  barTooltip: {
    marginBottom: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: Colors.bg.tertiary,
    borderWidth: 1,
    borderColor: Colors.bg.elevated,
  },
  barTooltipText: {
    color: '#F5F7FB',
    fontSize: 11,
    fontWeight: Fonts.weight.semibold,
  },
  barTooltipSpacer: {
    height: 25,
  },
  barLabel: {
    marginTop: 10,
    color: 'rgba(227,232,241,0.68)',
    fontSize: 10,
    fontWeight: Fonts.weight.medium,
  },
  barLabelToday: {
    color: '#F0F3F9',
    fontWeight: Fonts.weight.bold,
  },
  sectionDivider: {
    marginTop: 8,
    height: 1,
    backgroundColor: Colors.bg.elevated,
  },
  manageSection: {
    marginTop: 12,
  },
  manageSectionTitle: {
    paddingHorizontal: 22,
    color: 'rgba(227,232,241,0.68)',
    fontSize: 18,
    fontWeight: Fonts.weight.semibold,
    marginBottom: 8,
  },
  manageRow: {
    minHeight: 68,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manageRowLabel: {
    color: '#F5F7FB',
    fontSize: 16,
    fontWeight: Fonts.weight.medium,
  },
  manageRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  manageRowStatus: {
    color: 'rgba(224,230,240,0.74)',
    fontSize: 16,
    fontWeight: Fonts.weight.medium,
  },
  manageRowArrow: {
    color: 'rgba(224,230,240,0.74)',
    fontSize: 22,
    lineHeight: 22,
    marginTop: -2,
  },
  expandedPanel: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.bg.elevated,
    backgroundColor: Colors.bg.tertiary,
    padding: 12,
  },
  inlineToggleRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineToggleLabel: {
    color: Colors.text.secondary,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.medium,
    flex: 1,
    marginRight: 12,
  },
  inputSpacer: {
    marginTop: 10,
  },
});
