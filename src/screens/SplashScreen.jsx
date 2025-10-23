import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

const SplashScreen = () => {
  const navigation = useNavigation();
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(50)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const backgroundColorAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Check authentication state and navigate
  const checkAuthAndNavigate = async () => {
    try {
      const authState = await AsyncStorage.getItem('isAuthenticated');
      const user = await AsyncStorage.getItem('currentUser');
      
      if (authState === 'true' && user) {
        navigation.replace('Home');
      } else {
        navigation.replace('Login');
      }
    } catch (error) {
      console.error('Error checking auth state:', error);
      navigation.replace('Login');
    }
  };

  // Create pulsing animation for logo
  const createPulseAnimation = () => {
    return Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
  };

  useEffect(() => {
    const animationSequence = Animated.sequence([
      // Background color animation
      Animated.timing(backgroundColorAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: false,
      }),
      
      // Logo entrance animation
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]),
      
      // Title animation
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(titleTranslateY, {
          toValue: 0,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
      
      // Tagline animation
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      
      // Wait before finishing
      Animated.delay(1500),
    ]);

    // Start the main animation sequence
    animationSequence.start(() => {
      // Use setTimeout to ensure smooth transition without InteractionManager warnings
      setTimeout(async () => {
        await checkAuthAndNavigate();
      }, 100);
    });

    // Start the pulsing animation after a delay
    setTimeout(() => {
      createPulseAnimation().start();
    }, 2000);

    return () => {
      animationSequence.stop();
      pulseAnim.stopAnimation();
    };
  }, []);

  const backgroundColor = backgroundColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#f8f9fa', '#ffffff'],
  });

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <Animated.View style={[styles.container, { backgroundColor }]}>
        
        {/* Background Elements */}
        <View style={styles.backgroundElements}>
          <View style={[styles.circle, styles.circle1]} />
          <View style={[styles.circle, styles.circle2]} />
          <View style={[styles.circle, styles.circle3]} />
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          
          {/* Logo Container */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                opacity: logoOpacity,
                transform: [
                  { scale: Animated.multiply(logoScale, pulseAnim) }
                ],
              },
            ]}
          >
            {/* Logo Icon */}
            <View style={styles.logoIcon}>
              <Text style={styles.logoSymbol}>$</Text>
              <View style={styles.logoAccent} />
            </View>
          </Animated.View>

          {/* Title */}
          <Animated.View
            style={[
              styles.titleContainer,
              {
                opacity: titleOpacity,
                transform: [{ translateY: titleTranslateY }],
              },
            ]}
          >
            <Text style={styles.title}>Expense</Text>
            <Text style={styles.titleAccent}>X</Text>
          </Animated.View>

          {/* Tagline */}
          <Animated.Text
            style={[
              styles.tagline,
              { opacity: taglineOpacity },
            ]}
          >
            Smart Expense Management
          </Animated.Text>

        </View>

        {/* Loading Indicator */}
        <View style={styles.loadingContainer}>
          <View style={styles.loadingBar}>
            <Animated.View
              style={[
                styles.loadingProgress,
                {
                  width: backgroundColorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>

      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundElements: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  circle: {
    position: 'absolute',
    borderRadius: 1000,
    backgroundColor: 'rgba(76, 175, 80, 0.08)',
  },
  circle1: {
    width: 200,
    height: 200,
    top: height * 0.1,
    right: -100,
  },
  circle2: {
    width: 300,
    height: 300,
    bottom: height * 0.2,
    left: -150,
  },
  circle3: {
    width: 150,
    height: 150,
    top: height * 0.3,
    left: width * 0.1,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 30,
  },
  logoIcon: {
    width: 120,
    height: 120,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    position: 'relative',
    overflow: 'hidden',
  },
  logoSymbol: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  logoAccent: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    width: 40,
    height: 40,
    backgroundColor: '#81C784',
    borderRadius: 20,
    shadowColor: '#81C784',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 8,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#2E7D32',
    letterSpacing: 2,
  },
  titleAccent: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginLeft: 2,
  },
  tagline: {
    fontSize: 16,
    color: 'rgba(46, 125, 50, 0.7)',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 60,
  },
  loadingContainer: {
    position: 'absolute',
    bottom: 80,
    width: '60%',
    alignItems: 'center',
  },
  loadingBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  loadingProgress: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
});

export default SplashScreen;