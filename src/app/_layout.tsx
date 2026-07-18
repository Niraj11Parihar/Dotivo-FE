import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState, useRef } from "react";
import "react-native-reanimated";
import { AppState, Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { theme } from "../config/constants/theme";
import { useAuthStore } from "../store/slices/authStore";
import { useGoalStore } from "../store/slices/goalStore";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppNavigator } from "../navigation";
import AsyncStorage from "@react-native-async-storage/async-storage";
import OnboardingScreen, { ONBOARDING_KEY } from "../screens/Onboarding/OnboardingScreen";
import { getLocalDateString } from "../utils";

const CustomLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: theme.colors.background,
    card: theme.colors.card,
    text: theme.colors.text,
    border: theme.colors.border,
    primary: theme.colors.primary,
  },
};

export default function RootLayout() {
  const { isAuthenticated, isInitialized, isGuest, checkToken } = useAuthStore();
  const { hasOnboarded, hasHydrated, syncWithBackend } = useGoalStore();
  const segments = useSegments();
  const router = useRouter();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    checkToken();
  }, []);

  // --- Sync Engine Triggers ---
  useEffect(() => {
    if (!hasHydrated || !isAuthenticated) return;

    // Track which date we last showed so we can detect midnight crossings
    const lastDateRef = { current: getLocalDateString() };
    // Prevent concurrent refresh calls
    let isRefreshing = false;
    // Track previous connectivity to detect reconnect (disconnected → connected)
    let previouslyConnected: boolean | null = null;

    /**
     * Full refresh: sync offline queue first, then always fetch fresh server data.
     * Called on mount, foreground resume, and network reconnect.
     * Schedules a retry if the server is unreachable (Render cold start).
     */
    const doFullRefresh = async (isRetry = false) => {
      if (isRefreshing) return;
      isRefreshing = true;
      let anySucceeded = false;
      try {
        await syncWithBackend();
        const { fetchTemplates, fetchDailyPlan, fetchHistory, fetchQuotes } = useGoalStore.getState();
        // Run fetches and track if at least one succeeds
        const results = await Promise.allSettled([
          fetchQuotes(),
          fetchTemplates(),
          fetchDailyPlan(getLocalDateString()),
          fetchHistory(),
        ]);
        anySucceeded = results.some(r => r.status === 'fulfilled');
      } finally {
        isRefreshing = false;
      }

      // If everything failed and this is the first attempt, schedule a retry.
      // Render.com free servers take 10-30s to wake from sleep.
      if (!anySucceeded && !isRetry) {
        console.log('[Layout] All fetches failed — server may be waking up. Retrying in 10s...');
        setTimeout(() => doFullRefresh(true), 10000);
      }
    };

    /**
     * Day-change check: if date has advanced since last check, refresh plan for new day.
     */
    const checkForDayChange = async () => {
      const today = getLocalDateString();
      if (lastDateRef.current !== today) {
        console.log(`[Layout] Day changed: ${lastDateRef.current} → ${today}. Refreshing plan.`);
        lastDateRef.current = today;
        const { fetchDailyPlan, fetchHistory } = useGoalStore.getState();
        await fetchDailyPlan(today).catch(() => {});
        await fetchHistory().catch(() => {});
      }
    };

    // Initial mount refresh
    doFullRefresh();

    // Trigger on foreground resume
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        await checkForDayChange();
        await doFullRefresh();
      }
      appState.current = nextAppState;
    });

    // Trigger on network reconnect (disconnected → connected only)
    const netInfoSub = NetInfo.addEventListener(async (state) => {
      const isNowConnected = Boolean(state.isConnected && state.isInternetReachable !== false);
      // Only act on the transition from offline → online (ignore initial subscription call
      // where previouslyConnected is null, and ignore online → online no-ops)
      if (previouslyConnected === false && isNowConnected) {
        console.log('[Layout] Network reconnected. Triggering full refresh.');
        await checkForDayChange();
        await doFullRefresh();
      }
      previouslyConnected = isNowConnected;
    });

    return () => {
      subscription.remove();
      netInfoSub();
    };
  }, [hasHydrated, isAuthenticated]);


  // Check onboarding flag after auth initialized
  useEffect(() => {
    if (!isInitialized) return;
    if (!isAuthenticated) {
      setOnboardingChecked(true);
      return;
    }
    AsyncStorage.getItem(ONBOARDING_KEY).then(val => {
      if (!val && !hasOnboarded) {
        setShowOnboarding(true);
      }
      setOnboardingChecked(true);
    });
  }, [isInitialized, isAuthenticated, hasOnboarded]);

  useEffect(() => {
    if (!isInitialized || !onboardingChecked) return;
    if (showOnboarding) return; // Don't redirect during onboarding

    const inAuthGroup = (segments as any)[0] === "auth";
    const hasAccess = isAuthenticated || isGuest;

    if (!hasAccess && !inAuthGroup) {
      router.replace("/auth" as any);
    } else if (hasAccess && inAuthGroup) {
      router.replace("/(tabs)" as any);
    }
  }, [isAuthenticated, isGuest, isInitialized, segments, showOnboarding, onboardingChecked]);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  // Show onboarding overlay for new authenticated users
  if (isAuthenticated && showOnboarding && isInitialized) {
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <OnboardingScreen onComplete={handleOnboardingComplete} />
        <StatusBar style="dark" />
      </GestureHandlerRootView>
    );
  }

  // Wait until auth state and onboarding state are checked
  if (!isInitialized || !onboardingChecked) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={CustomLightTheme}>
        <AppNavigator />
        <StatusBar style="dark" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
