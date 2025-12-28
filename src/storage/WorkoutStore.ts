// src/storage/WorkoutStore.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { HangboardWorkout } from '../models/HangboardWorkout'; // Assumes path to your model file

const STORAGE_KEY = '@HangboardWorkouts';

export class WorkoutStore {
    
    // --- 1. Load Data ---
    public static async loadWorkouts(): Promise<HangboardWorkout[]> {
        try {
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            if (jsonValue !== null) {
                // Return the parsed JSON array
                return JSON.parse(jsonValue) as HangboardWorkout[];
            }
            // If nothing` is found, return an empty array
            return [];
        } catch (e) {
            console.error('Failed to load workouts:', e);
            return [];
        }
    }
    
    // --- 2. Save Data ---
    public static async saveWorkouts(workouts: HangboardWorkout[]): Promise<void> {
        try {
            const jsonValue = JSON.stringify(workouts);
            // Overwrite the previous stored data with the new array
            await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
        } catch (e) {
            console.error('Failed to save workouts:', e);
        }
    }
}