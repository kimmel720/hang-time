type UUID = string;

export interface HangboardSet {
    /** A unique identifier for the set instance. */
    id: UUID;

    /** The number of times the hang-rest cycle is repeated (e.g., 6). */
    numberOfReps: number;

    /** The duration of the 'on' (hanging) time for each rep, in seconds (e.g., 7). */
    hangTimeSeconds: number;

    /** The duration of the 'off' (rest) time between each rep, in seconds (e.g., 3). */
    restTimeBetweenRepsSeconds: number;
}