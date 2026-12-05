import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import PrivacyScreen from '../screens/PrivacyScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ReportScreen from '../screens/ReportScreen';
import TrainingScreen from '../screens/TrainingScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Allenamento: { active: 'barbell', inactive: 'barbell-outline' },
  Report: { active: 'stats-chart', inactive: 'stats-chart-outline' },
  Privacy: { active: 'shield-checkmark', inactive: 'shield-checkmark-outline' },
  Profilo: { active: 'person-circle', inactive: 'person-circle-outline' },
};

export default function RootTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textDim,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '800',
          letterSpacing: 0.2,
          marginTop: 1,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = TAB_ICONS[route.name];
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size ?? 21}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Allenamento"
        component={TrainingScreen}
        options={{ title: 'Allenamento' }}
      />
      <Tab.Screen name="Report" component={ReportScreen} options={{ title: 'Report' }} />
      <Tab.Screen name="Privacy" component={PrivacyScreen} options={{ title: 'Privacy' }} />
      <Tab.Screen name="Profilo" component={ProfileScreen} options={{ title: 'Profilo' }} />
    </Tab.Navigator>
  );
}
