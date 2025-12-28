// src/NavigationStack.tsx (New File)

import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { RootStackParamList } from './navigation/types';

// Import your screens
import TimerView from './screens/TimerView';
import WorkoutEditor from './screens/WorkoutEditor';
import WorkoutListView from './screens/WorkoutListView';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Define your stack component without the NavigationContainer
function NavigationStack() {
  return (
    <Stack.Navigator 
      initialRouteName="WorkoutList"
      screenOptions={{
        headerStyle: { backgroundColor: '#222' },
        headerTintColor: '#4CAF50',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen 
        name="WorkoutList" 
        component={WorkoutListView} 
        options={{ title: 'Hangboard Workouts' }}
      />
      <Stack.Screen 
        name="WorkoutEditor" 
        component={WorkoutEditor} 
        options={{ title: 'Edit Workout' }}
      />
      <Stack.Screen 
        name="TimerView" 
        component={TimerView} 
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

export default NavigationStack;