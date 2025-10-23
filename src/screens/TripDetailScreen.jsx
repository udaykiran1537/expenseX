import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
  Alert,
  Share,
  Dimensions,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import StorageService from '../services/StorageService';

const { width } = Dimensions.get('window');

const TripDetailScreen = ({ route }) => {
  const navigation = useNavigation();
  const { trip, onUpdateTrip, onDeleteTrip } = route.params || {};
  
  const [currentTrip, setCurrentTrip] = useState(trip);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [payments, setPayments] = useState([]);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTripData();
  }, [trip?.id]);

  const loadTripData = async () => {
    try {
      setLoading(true);
      if (trip) {
        setCurrentTrip(trip);
        // Load payments from storage
        const tripPayments = await StorageService.getTripPayments(trip.id);
        setPayments(tripPayments);
        
        // Calculate and update spent amount
        const totalSpent = tripPayments.reduce((sum, payment) => sum + payment.amount, 0);
        const updatedTrip = { ...trip, spent: totalSpent };
        setCurrentTrip(updatedTrip);
      }
    } catch (error) {
      console.error('Error loading trip data:', error);
      Alert.alert('Error', 'Failed to load trip data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading trip details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentTrip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Trip not found</Text>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return '#4CAF50';
      case 'Upcoming': return '#FF9800';
      case 'Completed': return '#2196F3';
      default: return '#757575';
    }
  };

  const getSpentPercentage = (spent, budget) => {
    return budget > 0 ? ((spent / budget) * 100).toFixed(0) : 0;
  };

  const getBudgetStatus = (spent, budget) => {
    const percentage = getSpentPercentage(spent, budget);
    if (percentage < 50) return { color: '#4CAF50', text: 'Under Budget' };
    if (percentage < 80) return { color: '#FF9800', text: 'Moderate Spending' };
    if (percentage < 100) return { color: '#FF5722', text: 'Near Budget Limit' };
    return { color: '#F44336', text: 'Over Budget' };
  };

  const getDaysRemaining = (endDate) => {
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Trip completed';
    if (diffDays === 0) return 'Last day';
    if (diffDays === 1) return '1 day remaining';
    return `${diffDays} days remaining`;
  };

  const getTripDuration = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const handleEditTrip = () => {
    navigation.navigate('EditTrip', {
      trip: currentTrip,
      onUpdateTrip: (updatedTrip) => {
        setCurrentTrip(updatedTrip);
        if (onUpdateTrip) {
          onUpdateTrip(updatedTrip);
        }
      }
    });
  };

  const handleDeleteTrip = () => {
    Alert.alert(
      'Delete Trip',
      'Are you sure you want to delete this trip? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteTrip(currentTrip.id);
              if (onDeleteTrip) {
                onDeleteTrip(currentTrip.id);
              }
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete trip');
              console.error('Error deleting trip:', error);
            }
          }
        }
      ]
    );
  };

  const handleShareTrip = async () => {
    try {
      const shareContent = {
        message: `Check out my trip: ${currentTrip.title}\n\nDestination: ${currentTrip.destination}\nDates: ${currentTrip.startDate} - ${currentTrip.endDate}\nBudget: $${currentTrip.budget}\nPeople: ${currentTrip.numberOfPeople || 1}`,
        title: `Trip: ${currentTrip.title}`,
      };
      
      await Share.share(shareContent);
    } catch (error) {
      console.error('Error sharing trip:', error);
    }
  };

  const openImageModal = (index) => {
    setSelectedImageIndex(index);
    setImageModalVisible(true);
  };

  const handleAddPayment = () => {
    navigation.navigate('AddPayment', {
      tripId: currentTrip.id,
      onAddPayment: async (newPayment) => {
        try {
          // Save payment to storage
          await StorageService.savePayment(newPayment);
          
          // Refresh trip data to get updated payments and spent amount
          await loadTripData();
          
          if (onUpdateTrip) {
            const updatedTrip = { ...currentTrip, spent: currentTrip.spent + newPayment.amount };
            onUpdateTrip(updatedTrip);
          }
        } catch (error) {
          Alert.alert('Error', 'Failed to save payment');
          console.error('Error saving payment:', error);
        }
      }
    });
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Food & Dining': '🍽️',
      'Transportation': '🚗',
      'Accommodation': '🏨',
      'Entertainment': '🎭',
      'Shopping': '🛍️',
      'Activities': '🎯',
      'Medical': '🏥',
      'Emergency': '🚨',
      'Other': '💰'
    };
    return icons[category] || '💰';
  };

  const showPaymentDetails = (payment) => {
    setSelectedPayment(payment);
    setPaymentModalVisible(true);
  };

  const formatPaymentDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate total spent from payments
  const totalSpent = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const budgetStatus = getBudgetStatus(totalSpent, currentTrip.budget);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <SafeAreaView style={styles.container}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.headerButtonText}>←</Text>
          </TouchableOpacity>
          
          <Text style={styles.headerTitle} numberOfLines={1}>
            {currentTrip.title}
          </Text>
          
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={handleShareTrip}
          >
            <Text style={styles.headerButtonText}>↗</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <View style={styles.destinationContainer}>
              <Text style={styles.destination}>{currentTrip.destination}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(currentTrip.status) }]}>
                <Text style={styles.statusText}>{currentTrip.status}</Text>
              </View>
            </View>
            
            <Text style={styles.dateRange}>
              {formatDate(currentTrip.startDate)} - {formatDate(currentTrip.endDate)}
            </Text>
            
            <Text style={styles.duration}>
              {getTripDuration(currentTrip.startDate, currentTrip.endDate)} • {currentTrip.numberOfPeople || 1} people
            </Text>
            
            <Text style={styles.daysRemaining}>
              {getDaysRemaining(currentTrip.endDate)}
            </Text>
          </View>

          {/* Budget Overview */}
          <View style={styles.budgetSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Budget Overview</Text>
              <TouchableOpacity style={styles.addPaymentButton} onPress={handleAddPayment}>
                <Text style={styles.addPaymentText}>+ Add Payment</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.budgetCard}>
              <View style={styles.budgetHeader}>
                <View style={styles.budgetAmount}>
                  <Text style={styles.budgetLabel}>Total Budget</Text>
                  <Text style={styles.budgetValue}>${currentTrip.budget.toLocaleString()}</Text>
                </View>
                <View style={styles.spentAmount}>
                  <Text style={styles.spentLabel}>Spent</Text>
                  <Text style={styles.spentValue}>${totalSpent.toLocaleString()}</Text>
                </View>
              </View>
              
              {/* Budget Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${Math.min(getSpentPercentage(totalSpent, currentTrip.budget), 100)}%`,
                        backgroundColor: budgetStatus.color
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.progressText}>
                  {getSpentPercentage(totalSpent, currentTrip.budget)}% of budget used
                </Text>
              </View>
              
              <View style={styles.budgetStatus}>
                <View style={[styles.statusIndicator, { backgroundColor: budgetStatus.color }]} />
                <Text style={[styles.budgetStatusText, { color: budgetStatus.color }]}>
                  {budgetStatus.text}
                </Text>
              </View>
              
              <View style={styles.remainingBudget}>
                <Text style={styles.remainingLabel}>Remaining</Text>
                <Text style={[
                  styles.remainingValue,
                  { color: currentTrip.budget - totalSpent >= 0 ? '#4CAF50' : '#F44336' }
                ]}>
                  ${(currentTrip.budget - totalSpent).toLocaleString()}
                </Text>
              </View>
              
              {/* Payment Summary */}
              {payments.length > 0 && (
                <View style={styles.paymentSummary}>
                  <Text style={styles.paymentSummaryTitle}>
                    Recent Payments ({payments.length})
                  </Text>
                  {payments.slice(-3).reverse().map((payment) => (
                    <TouchableOpacity 
                      key={payment.id} 
                      style={styles.paymentItem}
                      onPress={() => showPaymentDetails(payment)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.paymentInfo}>
                        <Text style={styles.paymentCategory}>
                          {getCategoryIcon(payment.category)} {payment.category}
                        </Text>
                        <Text style={styles.paymentTitle}>{payment.title}</Text>
                      </View>
                      <View style={styles.paymentRightSide}>
                        <Text style={styles.paymentAmount}>
                          ${payment.amount.toLocaleString()}
                        </Text>
                        <Text style={styles.paymentArrow}>→</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {payments.length > 3 && (
                    <TouchableOpacity style={styles.viewAllPayments}>
                      <Text style={styles.viewAllPaymentsText}>
                        View All {payments.length} Payments →
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* Trip Photos */}
          {currentTrip.images && currentTrip.images.length > 0 && (
            <View style={styles.photosSection}>
              <Text style={styles.sectionTitle}>Trip Photos ({currentTrip.images.length})</Text>
              
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photosContainer}
              >
                {currentTrip.images.map((image, index) => (
                  <TouchableOpacity 
                    key={image.id} 
                    style={styles.photoItem}
                    onPress={() => openImageModal(index)}
                  >
                    <Image source={{ uri: image.uri }} style={styles.photo} />
                    <View style={[styles.photoTypeBadge, { 
                      backgroundColor: image.type === 'camera' ? '#4CAF50' : '#2196F3' 
                    }]}>
                      <Text style={styles.photoTypeText}>
                        {image.type === 'camera' ? '📷' : '🖼️'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Trip Details */}
          <View style={styles.detailsSection}>
            <Text style={styles.sectionTitle}>Trip Details</Text>
            
            <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📍 Destination</Text>
                <Text style={styles.detailValue}>{currentTrip.destination}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📅 Start Date</Text>
                <Text style={styles.detailValue}>{new Date(currentTrip.startDate).toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📅 End Date</Text>
                <Text style={styles.detailValue}>{new Date(currentTrip.endDate).toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>👥 Number of People</Text>
                <Text style={styles.detailValue}>{currentTrip.numberOfPeople || 1}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>⏱️ Duration</Text>
                <Text style={styles.detailValue}>{getTripDuration(currentTrip.startDate, currentTrip.endDate)}</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsSection}>
            <TouchableOpacity style={styles.editButton} onPress={handleEditTrip}>
              <Text style={styles.editButtonText}>✏️ Edit Trip</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteTrip}>
              <Text style={styles.deleteButtonText}>🗑️ Delete Trip</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>

        {/* Image Modal */}
        <Modal
          visible={imageModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setImageModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <TouchableOpacity 
              style={styles.modalOverlay}
              onPress={() => setImageModalVisible(false)}
            >
              <View style={styles.modalContent}>
                {currentTrip.images && currentTrip.images[selectedImageIndex] && (
                  <Image 
                    source={{ uri: currentTrip.images[selectedImageIndex].uri }} 
                    style={styles.modalImage}
                    resizeMode="contain"
                  />
                )}
                
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setImageModalVisible(false)}
                >
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        </Modal>

        {/* Payment Details Modal */}
        <Modal
          visible={paymentModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setPaymentModalVisible(false)}
        >
          <View style={styles.paymentModalContainer}>
            <TouchableOpacity 
              style={styles.paymentModalOverlay}
              activeOpacity={1}
              onPress={() => setPaymentModalVisible(false)}
            >
              <View style={styles.paymentModalContent} onStartShouldSetResponder={() => true}>
                {selectedPayment && (
                  <>
                    {/* Modal Header */}
                    <View style={styles.paymentModalHeader}>
                      <Text style={styles.paymentModalTitle}>Payment Details</Text>
                      <TouchableOpacity 
                        style={styles.paymentModalClose}
                        onPress={() => setPaymentModalVisible(false)}
                      >
                        <Text style={styles.paymentModalCloseText}>✕</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Payment Info */}
                    <View style={styles.paymentModalBody}>
                      <View style={styles.paymentModalAmount}>
                        <Text style={styles.paymentModalAmountLabel}>Amount</Text>
                        <Text style={styles.paymentModalAmountValue}>
                          ${selectedPayment.amount.toLocaleString()}
                        </Text>
                      </View>

                      <View style={styles.paymentModalDetails}>
                        <View style={styles.paymentModalRow}>
                          <Text style={styles.paymentModalLabel}>Title</Text>
                          <Text style={styles.paymentModalValue}>{selectedPayment.title}</Text>
                        </View>

                        <View style={styles.paymentModalRow}>
                          <Text style={styles.paymentModalLabel}>Category</Text>
                          <Text style={styles.paymentModalValue}>
                            {getCategoryIcon(selectedPayment.category)} {selectedPayment.category}
                          </Text>
                        </View>

                        <View style={styles.paymentModalRow}>
                          <Text style={styles.paymentModalLabel}>Date</Text>
                          <Text style={styles.paymentModalValue}>
                            {formatPaymentDate(selectedPayment.paymentDate)}
                          </Text>
                        </View>

                        {selectedPayment.description && (
                          <View style={styles.paymentModalRow}>
                            <Text style={styles.paymentModalLabel}>Description</Text>
                            <Text style={styles.paymentModalValue}>{selectedPayment.description}</Text>
                          </View>
                        )}
                      </View>

                      {/* Receipt Images */}
                      {selectedPayment.images && selectedPayment.images.length > 0 && (
                        <View style={styles.paymentModalReceipts}>
                          <Text style={styles.paymentModalLabel}>
                            Receipts ({selectedPayment.images.length})
                          </Text>
                          <ScrollView 
                            horizontal 
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.paymentModalReceiptsList}
                          >
                            {selectedPayment.images.map((image) => (
                              <View key={image.id} style={styles.paymentModalReceiptItem}>
                                <Image 
                                  source={{ uri: image.uri }} 
                                  style={styles.paymentModalReceiptImage}
                                />
                                <View style={[styles.paymentModalReceiptBadge, { 
                                  backgroundColor: image.type === 'camera' ? '#4CAF50' : '#2196F3' 
                                }]}>
                                  <Text style={styles.paymentModalReceiptBadgeText}>
                                    {image.type === 'camera' ? '📷' : '🖼️'}
                                  </Text>
                                </View>
                              </View>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>

                    {/* Modal Footer */}
                    <View style={styles.paymentModalFooter}>
                      <Text style={styles.paymentModalCreated}>
                        Created: {formatPaymentDate(selectedPayment.createdAt)}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </Modal>

      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#2E7D32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginHorizontal: 16,
  },
  content: {
    flex: 1,
  },
  heroSection: {
    backgroundColor: 'white',
    padding: 20,
    marginBottom: 16,
  },
  destinationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  destination: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2E7D32',
    flex: 1,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 14,
    color: 'white',
    fontWeight: '600',
  },
  dateRange: {
    fontSize: 18,
    color: '#666',
    marginBottom: 4,
  },
  duration: {
    fontSize: 16,
    color: '#888',
    marginBottom: 8,
  },
  daysRemaining: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  budgetSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginHorizontal: 20,
    marginBottom: 12,
  },
  budgetCard: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  budgetAmount: {
    flex: 1,
  },
  budgetLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  budgetValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  spentAmount: {
    flex: 1,
    alignItems: 'flex-end',
  },
  spentLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  spentValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF5722',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  budgetStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  budgetStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  remainingBudget: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  remainingLabel: {
    fontSize: 16,
    color: '#666',
  },
  remainingValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  // New budget section styles
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
  },
  addPaymentButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  addPaymentText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  paymentSummary: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  paymentSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 12,
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  paymentRightSide: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  paymentArrow: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: 'bold',
  },
  viewAllPayments: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  viewAllPaymentsText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  photosSection: {
    marginBottom: 16,
  },
  photosContainer: {
    paddingLeft: 20,
    paddingRight: 20,
  },
  photoItem: {
    marginRight: 12,
    position: 'relative',
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  photoTypeBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  photoTypeText: {
    fontSize: 10,
  },
  detailsSection: {
    marginBottom: 16,
  },
  detailsCard: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  actionsSection: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 12,
  },
  editButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  editButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#F44336',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#F44336',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    height: width * 0.9,
    position: 'relative',
  },
  modalImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  closeButton: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  // Payment Modal Styles
  paymentModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  paymentModalOverlay: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentModalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  paymentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#2E7D32',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  paymentModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  paymentModalClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentModalCloseText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  paymentModalBody: {
    padding: 20,
  },
  paymentModalAmount: {
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginBottom: 16,
  },
  paymentModalAmountLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  paymentModalAmountValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  paymentModalDetails: {
    marginBottom: 16,
  },
  paymentModalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  paymentModalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  paymentModalValue: {
    fontSize: 14,
    color: '#6B7280',
    flex: 2,
    textAlign: 'right',
  },
  paymentModalReceipts: {
    marginTop: 8,
  },
  paymentModalReceiptsList: {
    paddingTop: 8,
    gap: 8,
  },
  paymentModalReceiptItem: {
    position: 'relative',
    marginRight: 8,
  },
  paymentModalReceiptImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  paymentModalReceiptBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  paymentModalReceiptBadgeText: {
    fontSize: 8,
  },
  paymentModalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  paymentModalCreated: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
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
});

export default TripDetailScreen;