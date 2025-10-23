import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StorageService from '../services/StorageService';

const HomeScreen = () => {
  const navigation = useNavigation();
  const [user, setUser] = useState({
    name: 'Loading...',
    email: 'Loading...',
  });
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load data when component mounts
  useEffect(() => {
    loadData();
    
    // Add navigation focus listener to reload data when screen comes into focus
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  // Load all data from storage
  const loadData = async () => {
    try {
      setLoading(true);
      console.log('📱 Loading home screen data...');
      
      // Load current user from AsyncStorage
      const currentUser = await AsyncStorage.getItem('currentUser');
      if (currentUser) {
        setUser({
          name: currentUser,
          email: `${currentUser}@expensex.com` // Default email format
        });
      } else {
        // Fallback to storage service
        const userData = await StorageService.getUser();
        setUser(userData);
      }
      
      // Load trips
      await loadTrips();
      
    } catch (error) {
      console.error('❌ Error loading home screen data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load trips with payments
  const loadTrips = async () => {
    try {
      const storedTrips = await StorageService.getTrips();
      
      // Load payments for each trip and calculate spent amounts
      const tripsWithPayments = await Promise.all(
        storedTrips.map(async (trip) => {
          const payments = await StorageService.getTripPayments(trip.id);
          const totalSpent = payments.reduce((sum, payment) => sum + payment.amount, 0);
          
          return {
            ...trip,
            payments,
            spent: totalSpent
          };
        })
      );
      
      setTrips(tripsWithPayments);
      console.log('✅ Trips loaded:', tripsWithPayments.length);
    } catch (error) {
      console.error('❌ Error loading trips:', error);
    }
  };

  const handleAddTrip = () => {
    navigation.navigate('AddTrip', {
      onAddTrip: async (newTrip) => {
        try {
          const success = await StorageService.addTrip(newTrip);
          if (success) {
            await loadTrips(); // Reload trips from storage
          }
        } catch (error) {
          console.error('❌ Error adding trip:', error);
        }
      }
    });
  };

  const handleLogin = () => {
    console.log('Login pressed');
    // Navigate to login screen or handle login
  };

  const handleLogout = async () => {
    try {
      console.log('Logout pressed');
      
      // Clear authentication state
      await AsyncStorage.removeItem('isAuthenticated');
      await AsyncStorage.removeItem('currentUser');
      
      // Clear all app data on logout
      await StorageService.clearAllData();
      setTrips([]);
      setUser({ name: 'Guest', email: '' });
      
      // Navigate to login screen
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      console.error('❌ Error during logout:', error);
    }
  };

  const handleTripPress = (trip) => {
    navigation.navigate('TripDetail', {
      trip: trip,
      onUpdateTrip: async (updatedTrip) => {
        try {
          const success = await StorageService.updateTrip(updatedTrip);
          if (success) {
            await loadTrips(); // Reload trips from storage
          }
        } catch (error) {
          console.error('❌ Error updating trip:', error);
        }
      },
      onDeleteTrip: async (tripId) => {
        try {
          const success = await StorageService.deleteTrip(tripId);
          if (success) {
            await loadTrips(); // Reload trips from storage
          }
        } catch (error) {
          console.error('❌ Error deleting trip:', error);
        }
      },
      onAddPayment: async (payment) => {
        try {
          const success = await StorageService.addPayment(payment);
          if (success) {
            await loadTrips(); // Reload trips to update spent amounts
          }
        } catch (error) {
          console.error('❌ Error adding payment:', error);
        }
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return '#4CAF50';
      case 'Upcoming': return '#FF9800';
      case 'Completed': return '#2196F3';
      default: return '#757575';
    }
  };

  const getSpentPercentage = (spent, budget) => {
    return ((spent / budget) * 100).toFixed(0);
  };

  const renderTripItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.tripCard}
      onPress={() => handleTripPress(item)}
    >
      <View style={styles.tripHeader}>
        <Text style={styles.tripTitle}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      
      <Text style={styles.tripDestination}>{item.destination}</Text>
      <Text style={styles.tripDates}>{item.startDate} - {item.endDate}</Text>
      
      <View style={styles.budgetContainer}>
        <Text style={styles.budgetLabel}>Budget: ${item.budget}</Text>
        <Text style={styles.spentLabel}>Spent: ${item.spent}</Text>
      </View>

      {/* Trip Images Thumbnails */}
      {item.images && item.images.length > 0 && (
        <View style={styles.tripImagesContainer}>
          <Text style={styles.tripImagesLabel}>Photos ({item.images.length})</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tripImagesList}
          >
            {item.images.map((image) => (
              <View key={image.id} style={styles.tripImageWrapper}>
                <Image 
                  source={{ uri: image.uri }} 
                  style={styles.tripThumbnail}
                />
                <View style={[styles.imageTypeBadge, { 
                  backgroundColor: image.type === 'camera' ? '#4CAF50' : '#2196F3' 
                }]}>
                  <Text style={styles.imageTypeText}>
                    {image.type === 'camera' ? '📷' : '🖼️'}
                  </Text>
                </View>
              </View>
            ))}
            {item.images.length > 3 && (
              <View style={styles.moreImagesIndicator}>
                <Text style={styles.moreImagesText}>+{item.images.length - 3}</Text>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </TouchableOpacity>
  );

  // Show loading screen
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading your trips...</Text>
          <Text style={styles.loadingSubText}>Please wait while we fetch your data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <SafeAreaView style={styles.container}>
        
        {/* Header with User Info */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.name.split(' ').map(n => n[0]).join('')}</Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>Welcome, {user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
            </View>
          </View>
          <View style={styles.authButtons}>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Promotional Poster */}
          <View style={styles.posterContainer}>
            <TouchableOpacity style={styles.posterImageContainer}>
              <Image 
                source={require('../assets/poster.png')} 
                style={styles.posterImage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          </View>

          {/* Quick Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{trips.length}</Text>
              <Text style={styles.statLabel}>Total Trips</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {trips.filter(t => t.status === 'Active').length}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                ${trips.reduce((sum, t) => sum + t.spent, 0).toLocaleString()}
              </Text>
              <Text style={styles.statLabel}>Total Spent</Text>
            </View>
          </View>

          {/* Add Trip Button */}
          <View style={styles.addTripContainer}>
            <TouchableOpacity style={styles.addTripButton} onPress={handleAddTrip}>
              <Text style={styles.addTripIcon}>+</Text>
              <Text style={styles.addTripText}>Add New Trip</Text>
            </TouchableOpacity>
          </View>

          {/* Trips List */}
          <View style={styles.tripsSection}>
            <Text style={styles.sectionTitle}>Your Trips</Text>
            {trips.length === 0 ? (
              <View style={styles.emptyStateContainer}>
                <Text style={styles.emptyStateIcon}>🧳</Text>
                <Text style={styles.emptyStateTitle}>No Trips Yet</Text>
                <Text style={styles.emptyStateMessage}>
                  Start your journey by creating your first trip!
                </Text>
                <TouchableOpacity 
                  style={styles.emptyStateButton}
                  onPress={() => navigation.navigate('AddTrip')}
                >
                  <Text style={styles.emptyStateButtonText}>Create First Trip</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={trips}
                renderItem={renderTripItem}
                keyExtractor={item => item.id}
                showsVerticalScrollIndicator={false}
                scrollEnabled={false}
              />
            )}
          </View>

        </ScrollView>
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#ffffff',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
  },
  authButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  loginButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#4CAF50',
    borderRadius: 20,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  logoutButtonText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  posterContainer: {
    margin: 16,
  },
  posterImageContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  posterImage: {
    width: '100%',
    height: 200,
    borderRadius: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  addTripContainer: {
    marginHorizontal: 16,
    marginBottom: 24,
  },
  addTripButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addTripIcon: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    marginRight: 12,
  },
  addTripText: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
  },
  tripsSection: {
    marginHorizontal: 16,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 16,
  },
  tripCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tripTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    flex: 1,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  tripDestination: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 4,
  },
  tripDates: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  budgetContainer: {
    marginBottom: 12,
  },
  budgetLabel: {
    fontSize: 14,
    color: '#666',
  },
  spentLabel: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
  },

  // Trip Images Styles
  tripImagesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  tripImagesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 8,
  },
  tripImagesList: {
    paddingRight: 16,
  },
  tripImageWrapper: {
    marginRight: 8,
    position: 'relative',
  },
  tripThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  imageTypeBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageTypeText: {
    fontSize: 10,
  },
  moreImagesIndicator: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderStyle: 'dashed',
  },
  moreImagesText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptyStateMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});

export default HomeScreen;
