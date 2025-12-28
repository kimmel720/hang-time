// src/App.tsx (Update this existing file)

import React from 'react';
import NavigationStack from './NavigationStack'; // Import the new stack component

// This component will be loaded by Expo Router's entry point.
// It simply renders the stack, relying on Expo Router for the root container.
function App() {
  return <NavigationStack />;
}

export default App;