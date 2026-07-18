import { Tabs } from 'expo-router';
import React from 'react';
import { CalendarDaysIcon as CalendarDays, CheckCircle2Icon as CheckCircle2, ImageIcon } from '../svg';
import { theme } from '../config/constants/theme';
import { Platform, View } from 'react-native';
import { BlurView } from 'expo-blur';

export function TabNavigator() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? 24 : 16,
          left: 0,
          right: 0,
          marginHorizontal: 14,
          height: 64,
          borderRadius: 32,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: theme.colors.border,
          elevation: 4,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
        tabBarBackground: () => (
          <View style={{ flex: 1, borderRadius: 32, overflow: 'hidden' }}>
            <BlurView intensity={80} tint="light" style={{ flex: 1 }} />
          </View>
        ),
        tabBarShowLabel: false,
        tabBarItemStyle: {
          paddingVertical: 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? {
              backgroundColor: theme.colors.primaryMuted,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
            } : { paddingHorizontal: 16, paddingVertical: 8 }}>
              <CheckCircle2
                size={22}
                color={focused ? theme.colors.primary : color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: 'Goals',
          href: null, // Hide from tab bar
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? {
              backgroundColor: theme.colors.primaryMuted,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
            } : { paddingHorizontal: 16, paddingVertical: 8 }}>
              <CalendarDays
                size={22}
                color={focused ? theme.colors.primary : color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wallpaper"
        options={{
          title: 'Wallpaper',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? {
              backgroundColor: theme.colors.primaryMuted,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
            } : { paddingHorizontal: 16, paddingVertical: 8 }}>
              <ImageIcon
                size={22}
                color={focused ? theme.colors.primary : color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
