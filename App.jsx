import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AppNavigation from "./src/navigations/AppNavigation";
import StorageService from './src/services/StorageService';




const App = () => {
  useEffect(() => {
    
    const initializeApp = async () => {
      
      await StorageService.initialize();
      
    };
    
    initializeApp();
  }, []);

  return (
    <SafeAreaProvider>
      <AppNavigation/>
      
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
 
  text: {
    fontSize: 18,
    color: '#333',
  },
});

export default App;
