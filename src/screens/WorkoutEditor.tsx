// screens/WorkoutEditor.tsx
import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

// Import data models and the storage class
import { HangboardSet } from '@/src/models/HangboardSet';
import { HangboardWorkout } from '@/src/models/HangboardWorkout';
import { RootStackScreenProps } from '@/src/navigation/types'; // Import the correct navigation type
import { WorkoutStore } from '@/src/storage/WorkoutStore';

// --- TEMPORARY ID GENERATOR (Replace with 'uuid' package later) ---
const generateId = () => Math.random().toString(36).substring(2, 15);

// --- FIX: Use the specific typed props from the navigation file ---
const WorkoutEditor: React.FC<RootStackScreenProps<'WorkoutEditor'>> = ({ navigation }) => {
    
    // --- State: All inputs are handled as strings for TextInput ---
    const [name, setName] = useState('New Workout');
    const [numSets, setNumSets] = useState('6');
    const [numReps, setNumReps] = useState('6');
    const [repOn, setRepOn] = useState('7'); // Hang time
    const [repOff, setRepOff] = useState('3'); // Intra-rep rest time
    const [restBetweenSets, setRestBetweenSets] = useState('180'); // 3 minutes

    const handleSave = async () => {
        // Simple input validation
        if (name.trim() === '') {
            Alert.alert("Error", "Workout name cannot be empty.");
            return;
        }

        // --- Data Conversion & Validation ---
        const nSets = parseInt(numSets);
        const nReps = parseInt(numReps);
        const rOn = parseInt(repOn);
        const rOff = parseInt(repOff);
        const rBetween = parseInt(restBetweenSets);

        if (isNaN(nSets) || isNaN(nReps) || isNaN(rOn) || isNaN(rOff) || isNaN(rBetween)) {
            Alert.alert("Error", "All time/count fields must be valid numbers.");
            return;
        }

        // 1. Create the base HangboardSet object
        const newSet: HangboardSet = {
            id: generateId(),
            hangTimeSeconds: rOn,
            restTimeBetweenRepsSeconds: rOff,
            numberOfReps: nReps,
        };
        
        // 2. Create the HangboardWorkout object
        const newWorkout: HangboardWorkout = {
            id: generateId(),
            name: name.trim(),
            restTimeBetweenSetsSeconds: rBetween,
            // Create N identical sets (as per your simple initial design)
            sets: Array.from({ length: nSets }, () => ({ ...newSet, id: generateId() })),
        };
        
        // 3. --- Persistence Logic ---
        try {
            const existingWorkouts = await WorkoutStore.loadWorkouts();
            const updatedWorkouts = [...existingWorkouts, newWorkout];
            await WorkoutStore.saveWorkouts(updatedWorkouts);
            
            console.log('New Workout Created and Saved:', newWorkout.name);
            
            // Go back to the list screen (now that we have the navigation prop!)
            navigation.goBack();

        } catch (error) {
            console.error("Failed to save workout:", error);
            Alert.alert("Error", "Could not save workout data.");
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            
            <View style={styles.section}>
                <Text style={styles.label}>Workout Name</Text>
                <TextInput style={styles.input} value={name} onChangeText={setName} />
            </View>

            {/* Input fields using TextInput with numeric keyboard */}
            {/* Note: In a real app, Steppers are much better than TextInputs for numbers */}
            
            <View style={styles.section}>
                <Text style={styles.label}>Number of Sets</Text>
                <TextInput style={styles.input} value={numSets} onChangeText={setNumSets} keyboardType="numeric" />
            </View>

            <View style={styles.section}>
                <Text style={styles.label}>Reps per Set</Text>
                <TextInput style={styles.input} value={numReps} onChangeText={setNumReps} keyboardType="numeric" />
                
                <Text style={styles.label}>Hang Time (seconds)</Text>
                <TextInput style={styles.input} value={repOn} onChangeText={setRepOn} keyboardType="numeric" />
                
                <Text style={styles.label}>Rest Between Reps (seconds)</Text>
                <TextInput style={styles.input} value={repOff} onChangeText={setRepOff} keyboardType="numeric" />
            </View>

            <View style={styles.section}>
                <Text style={styles.label}>Rest Between Sets (seconds)</Text>
                <TextInput style={styles.input} value={restBetweenSets} onChangeText={setRestBetweenSets} keyboardType="numeric" />
            </View>

            <Button title="Create and Save Workout" onPress={handleSave} />
            
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f0f0' },
    contentContainer: { padding: 20 },
    section: { 
        marginBottom: 20, 
        padding: 15,
        backgroundColor: '#fff',
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    label: { 
        fontSize: 14, 
        marginBottom: 4, 
        fontWeight: '600', 
        color: '#333' 
    },
    input: { 
        borderWidth: 1, 
        borderColor: '#ddd', 
        padding: 10, 
        borderRadius: 5, 
        fontSize: 16, 
        marginBottom: 10,
        backgroundColor: '#fff' 
    },
});

export default WorkoutEditor;