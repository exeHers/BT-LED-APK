import "react-native-gesture-handler";
import "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DashboardScreen } from "./src/app/DashboardScreen";
import { SettingsScreen } from "./src/app/SettingsScreen";
import { PresetsScreen } from "./src/app/PresetsScreen";
import { palette } from "./src/theme/tokens";
import { LiveSyncBridge } from "./src/services/LiveSyncBridge";

export type RootStackParamList = {
  Dashboard: undefined;
  Settings: undefined;
  Presets: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.obsidian,
    card: palette.gunmetal,
    text: palette.ice,
    primary: palette.neonPurple,
    border: palette.gunmetalEdge,
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <LiveSyncBridge />
      <NavigationContainer theme={theme}>
        <StatusBar style="light" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: palette.gunmetal },
            headerTintColor: palette.ice,
            headerShadowVisible: false,
            headerTitleStyle: {
              fontWeight: "700",
            },
            contentStyle: { backgroundColor: palette.obsidian },
          }}
        >
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Presets" component={PresetsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
