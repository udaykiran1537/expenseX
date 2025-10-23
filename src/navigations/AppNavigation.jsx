import React, { useState, useEffect } from 'react';
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import AsyncStorage from '@react-native-async-storage/async-storage';
import HomeScreen from "../screens/HomeScreen";
import SplashScreen from "../screens/SplashScreen";
import LoginScreen from "../screens/LoginScreen";
import AddTripScreen from "../screens/AddTripScreen";
import TripDetailScreen from "../screens/TripDetailScreen";
import EditTripScreen from "../screens/EditTripScreen";
import AddPaymentScreen from "../screens/AddPaymentScreen";

const Stack = createStackNavigator();

const AppNavigation = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(null); // null means loading
    const [currentUser, setCurrentUser] = useState(null);

    useEffect(() => {
        checkAuthState();
    }, []);

    const checkAuthState = async () => {
        try {
            const authState = await AsyncStorage.getItem('isAuthenticated');
            const user = await AsyncStorage.getItem('currentUser');
            
            if (authState === 'true' && user) {
                setIsAuthenticated(true);
                setCurrentUser(user);
            } else {
                setIsAuthenticated(false);
            }
        } catch (error) {
            console.error('Error checking auth state:', error);
            setIsAuthenticated(false);
        }
    };

    // Show splash screen while checking authentication
    if (isAuthenticated === null) {
        return (
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Splash" component={SplashScreen} />
                </Stack.Navigator>
            </NavigationContainer>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator 
                initialRouteName={isAuthenticated ? "Home" : "Splash"}
                screenOptions={{ 
                    headerShown: false,
                    animationEnabled: true,
                    gestureEnabled: false
                }}
            >
                <Stack.Screen 
                    name="Splash" 
                    component={SplashScreen}
                    options={{
                        animationTypeForReplace: 'push'
                    }}
                />
                <Stack.Screen 
                    name="Login" 
                    component={LoginScreen}
                    options={{
                        animationTypeForReplace: 'push'
                    }}
                />
                <Stack.Screen 
                    name="Home" 
                    component={HomeScreen}
                    options={{
                        animationTypeForReplace: 'push'
                    }}
                />
                <Stack.Screen 
                    name="AddTrip" 
                    component={AddTripScreen}
                    options={{
                        animationEnabled: true,
                        gestureEnabled: true
                    }}
                />
                <Stack.Screen 
                    name="TripDetail" 
                    component={TripDetailScreen}
                    options={{
                        animationEnabled: true,
                        gestureEnabled: true
                    }}
                />
                <Stack.Screen 
                    name="EditTrip" 
                    component={EditTripScreen}
                    options={{
                        animationEnabled: true,
                        gestureEnabled: true
                    }}
                />
                <Stack.Screen 
                    name="AddPayment" 
                    component={AddPaymentScreen}
                    options={{
                        animationEnabled: true,
                        gestureEnabled: true
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

export default AppNavigation;
