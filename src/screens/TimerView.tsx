import { Audio } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';

// Custom imports
import { HangboardWorkout } from '../models/HangboardWorkout';
import { RootStackScreenProps } from '../navigation/types';
import { WorkoutStore } from '../storage/WorkoutStore';

// --- State Machine Definitions ---
type TimerPhase = 'PREP' | 'HANG' | 'REST_REP' | 'REST_SET' | 'FINISHED';

interface TimerState {
    currentPhase: TimerPhase;
    timeRemaining: number;
    currentSetIndex: number;
    currentRepIndex: number;
}

// Define the type for the single sound object
type SoundObject = Audio.Sound | null;

// Get the type for the TimerView screen, which requires the 'workoutId' param
type TimerViewProps = RootStackScreenProps<'TimerView'>;

// --- Helper Function 1: Phase Duration (Used for audio check) ---
const getPhaseDuration = (phase: TimerPhase, setIndex: number, workout: HangboardWorkout): number => {
    const currentSet = workout.sets[setIndex];
    if (!currentSet) return 0;

    switch (phase) {
        case 'PREP':
            return 10; 
        case 'HANG':
            return currentSet.hangTimeSeconds;
        case 'REST_REP':
            return currentSet.restTimeBetweenRepsSeconds;
        case 'REST_SET':
            return workout.restTimeBetweenSetsSeconds;
        default:
            return 0;
    }
};

// --- Helper Function 2: Sequence Logic (Determines next state - FORWARD button logic) ---
const advanceSequence = (prevState: TimerState, workout: HangboardWorkout): TimerState => {
    
    const currentSet = workout.sets[prevState.currentSetIndex];
    
    if (!currentSet) return { ...prevState, currentPhase: 'FINISHED' };
    
    switch (prevState.currentPhase) {
        // --- 1. Transition from PREP to the first HANG ---
        case 'PREP':
            return { 
                ...prevState, 
                currentPhase: 'HANG', 
                timeRemaining: currentSet.hangTimeSeconds 
            };
            
        // --- 2. Transition from HANG to REST_REP or REST_SET ---
        case 'HANG':
            if (prevState.currentRepIndex === currentSet.numberOfReps) {
                // Last rep finished, transition to REST_SET
                return { 
                    ...prevState, 
                    currentPhase: 'REST_SET', 
                    timeRemaining: workout.restTimeBetweenSetsSeconds 
                };
            }
            // Transition to REST_REP
            return { 
                ...prevState, 
                currentPhase: 'REST_REP', 
                timeRemaining: currentSet.restTimeBetweenRepsSeconds 
            };
            
        // --- 3. Transition from REST_REP back to HANG ---
        case 'REST_REP':
            // Advance the rep count
            return { 
                ...prevState, 
                currentPhase: 'HANG', 
                currentRepIndex: prevState.currentRepIndex + 1,
                timeRemaining: currentSet.hangTimeSeconds 
            };
            
        // --- 4. Transition from REST_SET to the next set's HANG or FINISHED ---
        case 'REST_SET':
            const nextSetIndex = prevState.currentSetIndex + 1;
            
            if (nextSetIndex < workout.sets.length) {
                const nextSet = workout.sets[nextSetIndex];
                return { 
                    ...prevState, 
                    currentPhase: 'HANG', 
                    currentSetIndex: nextSetIndex,
                    currentRepIndex: 1, // Reset rep count
                    timeRemaining: nextSet.hangTimeSeconds 
                };
            }
            // If no more sets, finish the workout
            return { 
                ...prevState, 
                currentPhase: 'FINISHED', 
                timeRemaining: 0 
            };

        default:
            return { ...prevState, currentPhase: 'FINISHED' };
    }
};


// --- Helper Function 3: Reverse Sequence Logic (BACK button logic) ---
const getPreviousSequence = (prevState: TimerState, workout: HangboardWorkout): TimerState => {
    // If we're at the very start (PREP), do nothing
    if (prevState.currentPhase === 'PREP') {
        return prevState; 
    }
    
    const currentSet = workout.sets[prevState.currentSetIndex];
    const previousSetIndex = prevState.currentSetIndex - 1;

    switch (prevState.currentPhase) {
        
        // --- HANG -> Go back to REST_REP or PREP/REST_SET ---
        case 'HANG':
            if (prevState.currentRepIndex > 1) {
                // If not the first rep, go back to the previous REST_REP
                const previousRepIndex = prevState.currentRepIndex - 1;
                return {
                    ...prevState,
                    currentPhase: 'REST_REP',
                    currentRepIndex: previousRepIndex,
                    timeRemaining: currentSet.restTimeBetweenRepsSeconds,
                };
            } else if (prevState.currentSetIndex > 0) {
                // If it's the first rep of the current set (Set > 1), go back to REST_SET
                return {
                    ...prevState,
                    currentPhase: 'REST_SET',
                    currentSetIndex: previousSetIndex,
                    currentRepIndex: workout.sets[previousSetIndex].numberOfReps, // Last rep of previous set
                    timeRemaining: workout.restTimeBetweenSetsSeconds,
                };
            }
            // If it's the very first rep (Set 0, Rep 1), go back to PREP
            return {
                ...prevState,
                currentPhase: 'PREP',
                currentRepIndex: 1,
                timeRemaining: 10,
            };

        // --- REST_REP -> Go back to HANG ---
        case 'REST_REP':
            return {
                ...prevState,
                currentPhase: 'HANG',
                timeRemaining: currentSet.hangTimeSeconds,
            };
            
        // --- REST_SET -> Go back to HANG (Last rep of previous set) ---
        case 'REST_SET':
            // The set rest follows the last hang of the current set.
            // When going BACK, we should go back to the HANG phase of the LAST REP of the current set.
            return {
                ...prevState,
                currentPhase: 'HANG',
                currentRepIndex: currentSet.numberOfReps,
                timeRemaining: currentSet.hangTimeSeconds,
            };

        // --- FINISHED -> Go back to the last state (usually REST_SET) ---
        case 'FINISHED':
            const lastSetIndex = workout.sets.length - 1;
            const lastSet = workout.sets[lastSetIndex];

            // If the workout has at least two sets, go back to the last REST_SET
            if (workout.sets.length > 1) {
                 return {
                    ...prevState,
                    currentPhase: 'REST_SET',
                    currentSetIndex: lastSetIndex - 1,
                    currentRepIndex: lastSet.numberOfReps,
                    timeRemaining: workout.restTimeBetweenSetsSeconds,
                };
            }
            // If it was a single set, go back to the last HANG
             return {
                ...prevState,
                currentPhase: 'HANG',
                currentSetIndex: lastSetIndex,
                currentRepIndex: lastSet.numberOfReps,
                timeRemaining: lastSet.hangTimeSeconds,
            };

        default:
            return prevState;
    }
};


// --- 1. Timer Component ---
const TimerView: React.FC<TimerViewProps> = ({ route, navigation }) => {
    
    const { workoutId } = route.params; 
    const [isPaused, setIsPaused] = useState(false); // NEW STATE: Pause control
    
    const [workout, setWorkout] = useState<HangboardWorkout | null>(null);
    const [timerState, setTimerState] = useState<TimerState>({
        currentPhase: 'PREP',
        timeRemaining: 10,
        currentSetIndex: 0,
        currentRepIndex: 1,
    });

    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const alertSound = useRef<SoundObject>(null);

    // --- EFFECT 1: Load Workout Data (Runs once on mount) ---
    useEffect(() => {
        const loadWorkout = async () => {
            const loadedWorkouts = await WorkoutStore.loadWorkouts();
            const foundWorkout = loadedWorkouts.find(w => w.id === workoutId);
            if (foundWorkout) {
                setWorkout(foundWorkout);
            } else {
                Alert.alert("Error", "Workout not found.");
                navigation.goBack();
            }
        };
        loadWorkout();
    }, [workoutId, navigation]);

    // --- EFFECT 2: Load Audio (Runs once on mount) ---
    useEffect(() => {
        const loadSounds = async () => {
            try {
                const { sound: alert } = await Audio.Sound.createAsync(
                    require('../assets/sounds/beeps.mp3') 
                );
                alertSound.current = alert;
            } catch (error) {
                console.error('Failed to load alert sound:', error);
            }
        };
        loadSounds();

        return () => {
            alertSound.current?.unloadAsync();
        };
    }, []);


    // --- EFFECT 3: The Core Timer/Interval Logic (UPDATED for PAUSE) ---
    useEffect(() => {
        // Stop timer if workout is not loaded, is finished, OR IS PAUSED
        if (!workout || timerState.currentPhase === 'FINISHED' || isPaused) { 
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            return;
        }

        // Only create the interval if one is not running
        if (intervalRef.current === null) {
            intervalRef.current = setInterval(() => {
                setTimerState(prevState => {
                    const time = prevState.timeRemaining;
                    
                    // --- Audio/Haptic Trigger Logic ---
                    if (time === 4 && time > 0) {
                        const phaseTime = getPhaseDuration(prevState.currentPhase, prevState.currentSetIndex, workout);
                        
                        if (phaseTime > 4) {
                            Vibration.vibrate(200); 
                            alertSound.current?.replayAsync();
                        }
                    }

                    if (time > 1) {
                        // Ticking down the time
                        return { ...prevState, timeRemaining: time - 1 };
                    } else {
                        // Time hit zero, trigger strong vibration and advance sequence
                        Vibration.vibrate(500); 
                        
                        // Use the FORWARD logic to determine the next phase
                        return advanceSequence(prevState, workout); 
                    }
                });
            }, 1000);
        }

        // IMPORTANT Cleanup function: clears the interval
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [workout, timerState.currentPhase, isPaused]); // ADDED isPaused dependency


    // --- Render UI ---
    if (!workout) {
        return <View style={styles.loadingContainer}><Text>Loading Workout...</Text></View>;
    }
    
    const currentSet = workout.sets[timerState.currentSetIndex];
    
    let statusText = '';
    // Status text logic remains the same
    switch (timerState.currentPhase) {
        case 'PREP':
            statusText = 'GET READY!';
            break;
        case 'HANG':
            statusText = `HANG (Rep ${timerState.currentRepIndex}/${currentSet.numberOfReps})`;
            break;
        case 'REST_REP':
            statusText = `REST (Rep ${timerState.currentRepIndex}/${currentSet.numberOfReps})`;
            break;
        case 'REST_SET':
            statusText = `REST BETWEEN SETS (${timerState.currentSetIndex + 1}/${workout.sets.length})`;
            break;
        case 'FINISHED':
            statusText = 'WORKOUT COMPLETE!';
            break;
    }

    return (
        <SafeAreaView style={styles.container}>
            <Text style={styles.workoutName}>{workout.name}</Text>
            
            <View style={styles.timerBox}>
                <Text style={styles.phaseText}>{statusText}</Text>
                <Text style={styles.timeText}>
                    {timerState.timeRemaining}
                </Text>
                <Text style={styles.subText}>
                    Set {timerState.currentSetIndex + 1} of {workout.sets.length}
                </Text>
            </View>

            {/* --- NEW CONTROL PANEL --- */}
            <View style={styles.controlPanel}>
                
                {/* 1. BACK Button */}
                <TouchableOpacity 
                    style={styles.controlButton} 
                    onPress={() => setTimerState(prevState => getPreviousSequence(prevState, workout))}
                    disabled={timerState.currentPhase === 'PREP'}
                >
                    <Text style={styles.controlButtonText}>BACK</Text>
                </TouchableOpacity>

                {/* 2. PAUSE/PLAY Button */}
                <TouchableOpacity 
                    style={[
                        styles.controlButton, 
                        isPaused ? styles.playButton : styles.pauseButton
                    ]} 
                    onPress={() => setIsPaused(p => !p)}
                    disabled={timerState.currentPhase === 'FINISHED'}
                >
                    <Text style={styles.controlButtonText}>
                        {isPaused ? 'PLAY' : 'PAUSE'}
                    </Text>
                </TouchableOpacity>

                {/* 3. FORWARD Button */}
                <TouchableOpacity 
                    style={styles.controlButton} 
                    onPress={() => setTimerState(prevState => advanceSequence(prevState, workout))}
                    disabled={timerState.currentPhase === 'FINISHED'}
                >
                    <Text style={styles.controlButtonText}>FORWARD</Text>
                </TouchableOpacity>
                
                {/* 4. END Button */}
                <TouchableOpacity 
                    style={[styles.controlButton, styles.endButton]} 
                    onPress={() => {
                        Alert.alert(
                            "End Workout", 
                            "Are you sure you want to quit the workout?",
                            [
                                { text: "Cancel", style: "cancel" },
                                { text: "END", onPress: () => navigation.goBack(), style: 'destructive' }
                            ]
                        );
                    }}
                >
                    <Text style={styles.controlButtonText}>END</Text>
                </TouchableOpacity>
            </View>
            {/* --- END NEW CONTROL PANEL --- */}

        </SafeAreaView>
    );
};

// --- Styles (UPDATED for the Control Panel) ---
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#222', 
        alignItems: 'center',
        justifyContent: 'space-around',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    workoutName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#eee',
    },
    timerBox: {
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    phaseText: {
        fontSize: 28,
        fontWeight: '600',
        color: '#4CAF50', // Default green phase color
        marginBottom: 10,
        textAlign: 'center',
    },
    timeText: {
        fontSize: 100,
        fontWeight: '900',
        color: '#eee',
    },
    subText: {
        fontSize: 18,
        color: '#ccc',
        marginTop: 10,
    },
    // NEW/UPDATED STYLES FOR CONTROL PANEL
    controlPanel: { 
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 15,
        marginHorizontal: 10,
    },
    controlButton: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        backgroundColor: '#555', // Default color for BACK/FORWARD
        minWidth: 100,
        alignItems: 'center',
        margin: 5,
    },
    controlButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    pauseButton: {
        backgroundColor: '#FF9500', // Orange for PAUSE
    },
    playButton: {
        backgroundColor: '#4CAF50', // Green for PLAY/RESUME
    },
    endButton: {
        backgroundColor: '#FF3B30', // Red for END
        minWidth: 220, // Make END button prominent
        marginTop: 10,
    }
});

export default TimerView;