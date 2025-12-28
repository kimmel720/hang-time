// src/screens/WorkoutListView.tsx
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Custom imports
import { HangboardWorkout } from '../models/HangboardWorkout';
import { RootStackScreenProps } from '../navigation/types';
import { WorkoutStore } from '../storage/WorkoutStore';

// Assuming 'WorkoutList' is defined in your types.ts file
const WorkoutListView: React.FC<RootStackScreenProps<'WorkoutList'>> = ({ navigation }) => {
    
    const [workouts, setWorkouts] = useState<HangboardWorkout[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // --- 2. Data Loading Logic ---
    
    // Function to load data from storage
    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const loadedWorkouts = await WorkoutStore.loadWorkouts();
            setWorkouts(loadedWorkouts);
        } catch (error) {
            console.error("Failed to load workouts:", error);
            Alert.alert("Error", "Could not load saved workouts.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Use useFocusEffect to reload data every time the screen becomes active.
    // This is crucial because when you navigate BACK from the editor, 
    // the list needs to refresh to show the new saved workout.
    useFocusEffect(
        useCallback(() => {
            loadData();
            // Optional cleanup function if needed
            return () => {}; 
        }, [loadData])
    );

    // --- 3. Render Item Function ---
    
    // Displays the details of a single workout in the list
    const renderWorkoutItem = ({ item }: { item: HangboardWorkout }) => {
        // Simple calculation for display
        const totalDuration = item.sets.reduce((total, set) => {
            const setDuration = (set.hangTimeSeconds + set.restTimeBetweenRepsSeconds) * set.numberOfReps;
            return total + setDuration;
        }, 0);
        
        // Add rest between sets (Number of sets - 1 rest periods)
        const totalRest = Math.max(0, item.sets.length - 1) * item.restTimeBetweenSetsSeconds;
        const totalTimeMinutes = Math.round((totalDuration + totalRest) / 60);

        return (
            <TouchableOpacity 
                style={styles.itemContainer} 
                onPress={() => navigation.navigate('TimerView', { workoutId: item.id })}
                onLongPress={() => navigation.navigate('WorkoutEditor', { workoutId: item.id })} // Future: edit screen
            >
                <View>
                    <Text style={styles.workoutName}>{item.name}</Text>
                    <Text style={styles.workoutDetails}>
                        {item.sets.length} Sets | Approx. {totalTimeMinutes} minutes
                    </Text>
                </View>
                {/* Arrow icon or start button could go here */}
            </TouchableOpacity>
        );
    };

    // --- 4. Component View ---

    return (
        <View style={styles.container}>
            <FlatList
                data={workouts}
                keyExtractor={(item) => item.id}
                renderItem={renderWorkoutItem}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={() => (
                    <Text style={styles.emptyText}>
                        No workouts saved yet. Tap the button below to create one!
                    </Text>
                )}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={loadData} />
                }
            />
            
            <TouchableOpacity 
                style={styles.addButton}
                onPress={() => navigation.navigate({
                    name: 'WorkoutEditor', 
                    params: {} // Pass an empty params object explicitly.
                })}
            >
                <Text style={styles.addButtonText}>+ Create New Workout</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    listContent: {
        padding: 10,
    },
    itemContainer: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 8,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    workoutName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    workoutDetails: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        color: '#888',
    },
    addButton: {
        backgroundColor: '#4CAF50', // Green color
        padding: 15,
        borderRadius: 8,
        margin: 10,
        alignItems: 'center',
    },
    addButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default WorkoutListView;