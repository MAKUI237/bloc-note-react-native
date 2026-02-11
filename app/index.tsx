import { Image } from 'expo-image';
import { 
  StyleSheet, 
  View, 
  Animated, 
  Easing 
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';

export default function FlashScreen() {
  const [progress, setProgress] = useState(0);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Animation d'entrée
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }),
    ]).start();
  }, []);

  // Simulation de progression
  useEffect(() => {
    let isMounted = true;
    const duration = 2200;
    const steps = 44;
    const increment = 100 / steps;
    const intervalTime = duration / steps;

    const interval = setInterval(() => {
      if (isMounted) {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          const newProgress = Math.min(prev + increment, 100);
          
          Animated.timing(progressAnim, {
            toValue: newProgress / 100,
            duration: intervalTime * 0.6,
            useNativeDriver: false,
            easing: Easing.inOut(Easing.ease),
          }).start();
          
          return newProgress;
        });
      }
    }, intervalTime);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Redirection unique vers (tabs)/index.js
  useEffect(() => {
    if (progress >= 100) {
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 800);
    }
  }, [progress]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <LinearGradient
      colors={['#FFFFFF', '#F8F9FA']}
      style={styles.gradient}
    >
      <Animated.View 
        style={[
          styles.container,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        {/* Logo avec bordure épaisse rouge */}
        <View style={styles.logoWrapper}>
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/images/icon-bloc.png')}
              style={styles.logo}
              contentFit="cover"
            />
          </View>
        </View>

        {/* Texte Bloc Note */}
        <ThemedText style={styles.noteText}>
          Bloc Note
        </ThemedText>

        {/* Barre de progression */}
        <View style={styles.progressSection}>
          <View style={styles.progressTrack}>
            <Animated.View 
              style={[
                styles.progressBar,
                { width: progressWidth }
              ]} 
            />
          </View>
          <ThemedText style={styles.progressNumber}>
            {Math.round(progress)}%
          </ThemedText>
        </View>

      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 24,
  },
  logoWrapper: {
    marginBottom: 20,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 6,
    borderColor: '#d30d0d',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#d30d0d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  noteText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#141622',
    marginBottom: 40,
    letterSpacing: 1,
  },
  progressSection: {
    width: '80%',
    maxWidth: 280,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(211, 13, 13, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(211, 13, 13, 0.2)',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#d30d0d',
    borderRadius: 4,
  },
  progressNumber: {
    fontSize: 14,
    color: '#d30d0d',
    fontWeight: '600',
  },
});