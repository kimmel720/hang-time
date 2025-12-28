// src/navigation/types.ts

import { NativeStackScreenProps } from '@react-navigation/native-stack';

/**
 * 1. RootStackParamList: Defines all screens in your main navigation stack.
 * The value associated with each screen name defines the expected parameters (or 'undefined' if none).
 */
export type RootStackParamList = {
    // The main screen showing all saved workouts (no parameters needed)
    WorkoutList: undefined;

    // The screen for adding or editing a workout.
    // It accepts an optional 'workoutId' for editing existing items.
    WorkoutEditor: { workoutId?: string };

    // The screen that runs the timer.
    // It requires the ID of the workout to be run.
    TimerView: { workoutId: string };
};

/**
 * 2. RootStackScreenProps: A utility type used by components that are registered as screens.
 * This simplifies typing the 'navigation' and 'route' props within each screen component.
 * * Usage in a component:
 * const WorkoutListView: React.FC<RootStackScreenProps<'WorkoutList'>> = ({ navigation }) => { ... }
 */
export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;