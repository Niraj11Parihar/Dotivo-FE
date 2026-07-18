import { CheckCircle2Icon as CheckCircle2, CircleIcon as Circle, PlusCircleIcon as PlusCircle, SkipForwardIcon as SkipForward, QuoteIcon as Quote, Trash2Icon } from '../../svg';
import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  Animated,
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Pressable,
  RefreshControl,
  Alert,
} from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { ScreenWrapper, ConfirmationModal } from '../../components/common';
import { theme } from '../../config/constants/theme';
import { DayPlanGoal, useGoalStore } from '../../store/slices/goalStore';
import { useAuthStore } from '../../store/slices/authStore';
import { useRouter, useFocusEffect } from 'expo-router';
import { getLocalDateString, getWallpaperPayload } from '../../utils';
import MoodCheckInModal from '../../components/modals/MoodCheckInModal';
import CountInputModal from '../../components/modals/CountInputModal';
import { getDailyQuote } from '../../config/constants/quotes';
import Svg, { Circle as SvgCircle } from 'react-native-svg';


function getOpaqueBlend(hex: string, alpha: number, bgHex: string = '#FFFFFF'): string {
  const cleanHex = hex.replace('#', '').trim();
  let r = 0, g = 0, b = 0;
  if (cleanHex.length === 3) {
    r = parseInt(cleanHex[0] + cleanHex[0], 16);
    g = parseInt(cleanHex[1] + cleanHex[1], 16);
    b = parseInt(cleanHex[2] + cleanHex[2], 16);
  } else {
    r = parseInt(cleanHex.substring(0, 2), 16);
    g = parseInt(cleanHex.substring(2, 4), 16);
    b = parseInt(cleanHex.substring(4, 6), 16);
  }

  const cleanBg = bgHex.replace('#', '').trim();
  let bgR = 255, bgG = 255, bgB = 255;
  if (cleanBg.length === 3) {
    bgR = parseInt(cleanBg[0] + cleanBg[0], 16);
    bgG = parseInt(cleanBg[1] + cleanBg[1], 16);
    bgB = parseInt(cleanBg[2] + cleanBg[2], 16);
  } else {
    bgR = parseInt(cleanBg.substring(0, 2), 16);
    bgG = parseInt(cleanBg.substring(2, 4), 16);
    bgB = parseInt(cleanBg.substring(4, 6), 16);
  }

  const blendedR = Math.round(r * alpha + bgR * (1 - alpha));
  const blendedG = Math.round(g * alpha + bgG * (1 - alpha));
  const blendedB = Math.round(b * alpha + bgB * (1 - alpha));

  const toHex = (num: number) => {
    const str = Math.max(0, Math.min(255, num)).toString(16);
    return str.length === 1 ? '0' + str : str;
  };

  return `#${toHex(blendedR)}${toHex(blendedG)}${toHex(blendedB)}`.toUpperCase();
}

const AnimatedCircle = Animated.createAnimatedComponent(SvgCircle);

function CircularProgress({ progress, color }: { progress: number; color: string }) {
  const size = 120;
  const strokeWidth = 12;
  const center = size / 2;
  const radius = center - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;

  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: progress,
      tension: 40,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [progress]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <View style={styles.heroRingContainer}>
      <Svg width={size} height={size}>
        <SvgCircle
          stroke={theme.colors.border}
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          stroke={color}
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          originX={center}
          originY={center}
        />
      </Svg>
    </View>
  );
}

// ─── Goal Item ──────────────────────────────────────────────────────

function GoalItem({
  goal,
  onToggle,
  onLongPress,
  onSkip,
  activeColor,
}: {
  goal: DayPlanGoal;
  onToggle: (g: DayPlanGoal) => void;
  onLongPress: (g: DayPlanGoal) => void;
  onSkip: (g: DayPlanGoal) => void;
  activeColor: string;
}) {
  const isCompleted = goal.status === 'green';
  const isPartial = goal.status === 'partial';
  const isSkipped = goal.status === 'skipped';
  const progress = isSkipped ? 0 : Math.min(goal.completedCount / goal.targetCount, 1);
  const progressAnim = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: progress,
      useNativeDriver: false,
      tension: 40,
      friction: 8,
    }).start();
  }, [progress]);

  const barColor = isCompleted
    ? activeColor
    : isPartial
      ? theme.colors.warning
      : theme.colors.border;

  const partialBg = getOpaqueBlend(theme.colors.warning, 0.08, theme.colors.cardElevated);
  const partialBorder = getOpaqueBlend(theme.colors.warning, 0.31, partialBg);
  const completedBorder = getOpaqueBlend(activeColor, 0.3, theme.colors.cardElevated);

  return (
    <TouchableOpacity
      style={[
        styles.goalItem,
        isCompleted && { borderColor: completedBorder },
        isPartial && {
          backgroundColor: partialBg,
          borderColor: partialBorder,
        },
        isSkipped && styles.goalItemSkipped,
      ]}
      onPress={() => !isSkipped && onToggle(goal)}
      onLongPress={() => !isSkipped && onLongPress(goal)}
      activeOpacity={0.75}
      delayLongPress={400}
    >
      <View style={styles.goalBody}>
        <View style={styles.goalHeader}>
          <Text
            style={[
              styles.goalTitle,
              isCompleted && styles.goalTitleCompleted,
              isSkipped && styles.goalTitleSkipped,
            ]}
            numberOfLines={1}
          >
            {goal.title}
          </Text>
        </View>

        {!isSkipped && (
          <View style={styles.goalFooter}>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                    backgroundColor: barColor,
                  },
                ]}
              />
            </View>
            <Text style={styles.goalMeta}>
              {goal.completedCount} / {goal.targetCount}
            </Text>
          </View>
        )}
        {isSkipped && (
          <Text style={styles.skippedMeta}>Rest day</Text>
        )}
      </View>

      <View style={styles.goalRight}>
        {!isSkipped && (
          <TouchableOpacity
            style={[styles.goalCheck, isCompleted && { backgroundColor: activeColor, borderColor: activeColor }]}
            onPress={() => onToggle(goal)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            {isCompleted ? (
              <CheckCircle2 color="#FFF" size={24} strokeWidth={3} />
            ) : (
              <Circle color={isPartial ? theme.colors.warning : theme.colors.borderLight} size={28} strokeWidth={2} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────

export default function TodayScreen() {
  const {
    currentPlan, history, fetchDailyPlan, fetchHistory, quotes,
    logProgress, skipGoal, logMood, currentStreak, lastMoodPromptDate, removeTemplate,
  } = useGoalStore();
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();

  // Dynamic color loaded from the user's selected live wallpaper config
  const [activeColor, setActiveColor] = useState(theme.colors.primary);

  useFocusEffect(
    useCallback(() => {
      getWallpaperPayload().then(payload => {
        if (payload?.config?.colors?.primary) {
          setActiveColor(payload.config.colors.primary);
        }
      });
    }, [])
  );

  // Reactive today: updates when the day changes (foreground resume or midnight timer)
  const [today, setToday] = useState(() => getLocalDateString());
  const appStateRef = useRef(AppState.currentState);
  // Store today in a ref so the effect closure always reads the latest value
  // without needing to re-register listeners on every date change.
  const todayRef = useRef(today);
  useEffect(() => { todayRef.current = today; }, [today]);

  useEffect(() => {
    const checkAndUpdateDate = () => {
      const current = getLocalDateString();
      if (current !== todayRef.current) {
        console.log(`[HomeScreen] Day changed to ${current}. Refreshing plan.`);
        todayRef.current = current;
        setToday(current);
        // Fetch new day's plan (offline → fallback plan, online → server plan)
        useGoalStore.getState().fetchDailyPlan(current).catch(() => {});
        useGoalStore.getState().fetchHistory().catch(() => {});
      }
    };

    // Check on every foreground resume
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        checkAndUpdateDate();
      }
      appStateRef.current = nextState;
    });

    // Schedule a check at midnight so the day updates while app is open overnight.
    // Uses a stable ref so clearTimeout always cancels the right timer.
    const midnightTimerRef = { current: 0 as ReturnType<typeof setTimeout> };
    const scheduleMidnightCheck = () => {
      const now = new Date();
      const msUntilMidnight =
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 500;
      midnightTimerRef.current = setTimeout(() => {
        checkAndUpdateDate();
        scheduleMidnightCheck(); // reschedule for the next midnight
      }, msUntilMidnight);
    };
    scheduleMidnightCheck();

    return () => {
      appStateSub.remove();
      clearTimeout(midnightTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — listeners are registered once, today is read via todayRef

  const dailyQuote = useMemo(() => {
    if (quotes.length === 0) return '';
    const dayOfMonth = parseInt(today.slice(-2), 10);
    return quotes[dayOfMonth % quotes.length];
  }, [quotes, today]);

  const [moodVisible, setMoodVisible] = useState(false);
  const [countModal, setCountModal] = useState<DayPlanGoal | null>(null);
  const prevGreenRef = useRef(0);
  const openSwipeableRef = useRef<any>(null);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<{ goal: DayPlanGoal; swipeable: any } | null>(null);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    if (!isAuthenticated) return;
    setRefreshing(true);
    const store = useGoalStore.getState();
    await store.syncWithBackend();
    await store.fetchQuotes().catch(() => {});
    await store.fetchTemplates().catch(() => {});
    await store.fetchDailyPlan(today).catch(() => {});
    await store.fetchHistory().catch(() => {});
    setRefreshing(false);
  }, [isAuthenticated, today]);

  // Pulse animation for today's dot
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.5, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // The heavy lifting (sync + full refresh) is done by _layout.tsx.
  // HomeScreen only needs a lightweight initial data load if plan is missing.
  useEffect(() => {
    if (!isAuthenticated) return;
    // If there's no plan or plan is for a different day, fetch immediately
    const state = useGoalStore.getState();
    if (!state.currentPlan || state.currentPlan.date !== today) {
      fetchDailyPlan(today).catch(() => {});
    }
  }, [today, isAuthenticated]);

  const goals = currentPlan?.goals ?? [];
  const activeGoals = goals.filter(g => g.status !== 'skipped');
  const minimumGoals = goals.filter(g => g.isDailyMinimum);
  const optionalGoals = goals.filter(g => !g.isDailyMinimum);
  const completedMinimums = minimumGoals.filter(g => g.status === 'green');

  useEffect(() => {
    if (lastMoodPromptDate) {
      const lastDate = new Date(lastMoodPromptDate);
      const todayDate = new Date(today);
      const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < 7) {
        prevGreenRef.current = completedMinimums.length;
        return;
      }
    }
    if (minimumGoals.length > 0 && completedMinimums.length === minimumGoals.length) {
      if (prevGreenRef.current < minimumGoals.length) {
        setTimeout(() => setMoodVisible(true), 600);
      }
    }
    prevGreenRef.current = completedMinimums.length;
  }, [completedMinimums.length, minimumGoals.length, today, lastMoodPromptDate]);

  const handleToggle = useCallback(
    (goal: DayPlanGoal) => {
      const newCount = goal.completedCount >= goal.targetCount ? 0 : goal.completedCount + 1;
      logProgress(goal.goalTemplateId, today, newCount);
    },
    [today, logProgress]
  );

  const handleLongPress = useCallback((goal: DayPlanGoal) => {
    setCountModal(goal);
  }, []);

  const handleSkip = useCallback((goal: DayPlanGoal) => {
    skipGoal(goal.goalTemplateId, today);
  }, [today, skipGoal]);

  const handleCountConfirm = useCallback((count: number) => {
    if (countModal) {
      logProgress(countModal.goalTemplateId, today, count);
      setCountModal(null);
    }
  }, [countModal, today, logProgress]);

  const handleMoodSelect = useCallback((mood: number) => {
    logMood(today, mood);
    setMoodVisible(false);
  }, [today, logMood]);

  const handleDeleteGoal = useCallback((goal: DayPlanGoal, swipeable: any) => {
    setGoalToDelete({ goal, swipeable });
    setDeleteConfirmVisible(true);
  }, []);

  const dayStatus = currentPlan?.summaryStatus ?? 'grey';
  const statusColor =
    dayStatus === 'green' ? theme.colors.primary
      : dayStatus === 'partial' ? theme.colors.warning
        : theme.colors.border;

  const momentumDots = Array.from({ length: 30 }).map((_, i) => history[i]);
  const completedToday = activeGoals.filter(g => g.status === 'green').length;
  const totalActive = activeGoals.length;
  const completionRatio = totalActive > 0 ? completedToday / totalActive : 0;

  const remaining = totalActive - completedToday;
  const heroSubtext = remaining === 0
    ? "Day completed. Momentum secured."
    : remaining === 1
      ? "1 small win completes your day."
      : `${remaining} small wins can complete your day.`;

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => {
          if (openSwipeableRef.current) {
            openSwipeableRef.current.close();
            openSwipeableRef.current = null;
          }
        }}
        refreshControl={
          isAuthenticated ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          ) : undefined
        }
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Today</Text>
          <View style={styles.headerRight}>
            {currentStreak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakText}>🔥 {currentStreak}d</Text>
              </View>
            )}
            <Pressable
              style={({ pressed }) => [styles.profileBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push('/profile' as any)}
            >
              <Text style={styles.profileInitial}>
                {(user?.name?.[0] ?? '?').toUpperCase()}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Hero Momentum Card ── */}
        <View style={styles.heroCard}>
          <CircularProgress progress={completionRatio} color={activeColor} />
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroTitle}>Today's Momentum</Text>
            <Text style={styles.heroProgressText}>{completedToday}/{totalActive}</Text>
            <Text style={styles.heroSubtitle}>{heroSubtext}</Text>
          </View>
        </View>

        {/* ── Daily Quote ── */}
        <View style={styles.quoteCard}>
          <Quote color={activeColor} size={20} style={{ opacity: 0.6 }} />
          <Text style={styles.quoteText}>{dailyQuote}</Text>
        </View>

        {/* ── Discipline Map (Mini Grid) ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Discipline Map</Text>
          <View style={styles.gridCard}>
            <View style={styles.gridContainer}>
              {momentumDots.map((item, i) => {
                const score = item?.completionScore ?? 0;
                const isToday = item?.date === today;
                const opacity = score > 0 ? 0.2 + score * 0.8 : 0;
                return (
                  <Animated.View
                    key={i}
                    style={[
                      styles.dot,
                      score > 0 && {
                        backgroundColor: activeColor,
                        opacity,
                      },
                      isToday && [styles.dotToday, { opacity: pulseAnim }],
                    ]}
                  />
                );
              })}
            </View>
          </View>
        </View>

        {/* ── Daily Goals ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily Goals</Text>
            {goals.length > 0 && (
              <Pressable
                onPress={() => router.push('/modal' as any)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <PlusCircle color={activeColor} size={24} />
              </Pressable>
            )}
          </View>

          {goals.length === 0 ? (
            <Pressable
              style={styles.emptyCard}
              onPress={() => router.push('/modal' as any)}
            >
              <PlusCircle color={theme.colors.textMuted} size={28} />
              <Text style={styles.emptyText}>
                No goals yet. Add a small win to start your momentum.
              </Text>
            </Pressable>
          ) : (
            goals.map((goal) => {
              let rowRef: any = null;

              const renderRightActions = (progress: any, dragX: any, swipeable: any) => {
                const opacity = dragX.interpolate({
                  inputRange: [-80, -20, 0],
                  outputRange: [1, 0.5, 0],
                  extrapolate: 'clamp',
                });

                const scale = dragX.interpolate({
                  inputRange: [-80, -40, 0],
                  outputRange: [1, 0, 0],
                  extrapolate: 'clamp',
                });

                return (
                  <Animated.View style={[styles.deleteAction, { opacity }]}>
                    <TouchableOpacity
                      style={styles.deleteActionButton}
                      onPress={() => handleDeleteGoal(goal, swipeable)}
                      activeOpacity={0.8}
                    >
                      <Animated.View style={{ transform: [{ scale }] }}>
                        <Trash2Icon color={theme.colors.error} size={24} />
                      </Animated.View>
                    </TouchableOpacity>
                  </Animated.View>
                );
              };

              return (
                <View key={goal.goalTemplateId} style={styles.swipeContainer}>
                  <Swipeable
                    ref={(ref) => { rowRef = ref; }}
                    renderRightActions={renderRightActions}
                    onSwipeableWillOpen={() => {
                      if (openSwipeableRef.current && openSwipeableRef.current !== rowRef) {
                        openSwipeableRef.current.close();
                      }
                      openSwipeableRef.current = rowRef;
                    }}
                    friction={2}
                    rightThreshold={40}
                  >
                    <GoalItem
                      goal={goal}
                      onToggle={handleToggle}
                      onLongPress={handleLongPress}
                      onSkip={handleSkip}
                      activeColor={activeColor}
                    />
                  </Swipeable>
                </View>
              );
            })
          )}
        </View>

      </ScrollView>

      {/* Mood Check-In */}
      <MoodCheckInModal
        visible={moodVisible}
        onSelect={handleMoodSelect}
        onDismiss={() => setMoodVisible(false)}
      />

      {/* Count Input */}
      {countModal && (
        <CountInputModal
          visible={!!countModal}
          goalTitle={countModal.title}
          targetCount={countModal.targetCount}
          currentCount={countModal.completedCount}
          goalColor={countModal.color}
          onConfirm={handleCountConfirm}
          onDismiss={() => setCountModal(null)}
        />
      )}

      <ConfirmationModal
        visible={deleteConfirmVisible}
        title="Remove Goal"
        message={goalToDelete ? `Remove "${goalToDelete.goal.title}" from your goals?` : ''}
        confirmText="Remove"
        cancelText="Cancel"
        isDestructive
        onConfirm={() => {
          if (goalToDelete) {
            removeTemplate(goalToDelete.goal.goalTemplateId);
            setGoalToDelete(null);
          }
          setDeleteConfirmVisible(false);
        }}
        onCancel={() => {
          if (goalToDelete?.swipeable) {
            goalToDelete.swipeable.close();
          }
          setGoalToDelete(null);
          setDeleteConfirmVisible(false);
        }}
      />
    </ScreenWrapper>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 110,
    paddingTop: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  streakBadge: {
    backgroundColor: 'rgba(250,204,21,0.15)',
    borderRadius: theme.radii.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(250,204,21,0.3)',
  },
  streakText: { color: theme.colors.warning, fontSize: 13, fontWeight: '800' },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  profileInitial: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
  },

  // Hero Card
  heroCard: {
    backgroundColor: theme.colors.cardElevated,
    borderRadius: 24,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: theme.colors.primaryLight,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 5,
  },
  heroRingContainer: {
    marginRight: 20,
  },
  heroTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  heroTitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  heroProgressText: {
    color: theme.colors.text,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
    marginBottom: 6,
  },
  heroSubtitle: {
    color: theme.colors.secondary,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },

  // Quote Card
  quoteCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quoteText: {
    flex: 1,
    fontSize: 13,
    fontStyle: 'italic',
    color: theme.colors.text,
    lineHeight: 18,
    opacity: 0.9,
  },

  // Sections
  section: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.text,
    letterSpacing: -0.2,
  },

  // Grid
  gridCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: theme.colors.borderLight,
  },
  dotToday: {
    borderWidth: 1.5,
    borderColor: theme.colors.primaryLight,
    backgroundColor: 'rgba(53,242,178,0.2)',
  },

  // Goal Item
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.cardElevated,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
  },
  goalItemSkipped: {
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.backgroundAlt,
    opacity: 0.6,
  },
  goalBody: { flex: 1 },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  goalEmoji: {
    fontSize: 20,
  },
  goalTitle: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  goalTitleCompleted: {
    color: theme.colors.textMuted,
    textDecorationLine: 'line-through',
  },
  goalTitleSkipped: {
    color: theme.colors.textFaint,
    textDecorationLine: 'line-through',
  },
  goalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  goalMeta: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  skippedMeta: {
    color: theme.colors.textFaint,
    fontSize: 12,
    fontStyle: 'italic',
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: theme.colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  goalRight: {
    paddingLeft: 16,
    justifyContent: 'center',
  },
  goalCheck: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: theme.colors.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  emptyCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  swipeContainer: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: theme.colors.background,
  },
  deleteAction: {
    backgroundColor: theme.colors.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
  deleteActionButton: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteActionText: {
    fontSize: 22,
    color: '#FFF',
  }
});
