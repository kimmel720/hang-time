// models/HangboardWorkout.ts

import { HangboardSet } from './HangboardSet'; // Import the Set model

type UUID = string;

export interface HangboardWorkout {
    /** A unique identifier for the workout instance. */
    id: UUID;

    /** A user-friendly name for the workout (e.g., "7/3 Protocol"). */
    name: string;

    /** The sequence of individual work periods. */
    sets: HangboardSet[];

    /** The duration of the longer rest period *after* each set is completed, in seconds (e.g., 120). */
    restTimeBetweenSetsSeconds: number;
}