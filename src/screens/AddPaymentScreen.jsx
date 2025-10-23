// AddPaymentScreen.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Image,
  FlatList,
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';
// import StorageService from '../services/StorageService'; // Uncomment if you use it

const AddPaymentScreen = ({ route }) => {
  const navigation = useNavigation();
  const { tripId, onAddPayment } = route.params || {};

  const [paymentData, setPaymentData] = useState({
    title: '',
    description: '',
    amount: '',
    category: 'Food & Dining',
    paymentDate: new Date(),
  });

  const [errors, setErrors] = useState({});
  const [selectedImages, setSelectedImages] = useState([]);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const allCategories = [
    { id: '1', name: 'Food & Dining', icon: '🍽️' },
    { id: '2', name: 'Transportation', icon: '🚗' },
    { id: '3', name: 'Accommodation', icon: '🏨' },
    { id: '4', name: 'Entertainment', icon: '🎭' },
    { id: '5', name: 'Shopping', icon: '🛍️' },
    { id: '6', name: 'Activities', icon: '🎯' },
    { id: '7', name: 'Medical', icon: '🏥' },
    { id: '8', name: 'Emergency', icon: '🚨' },
    { id: '9', name: 'Fuel & Gas', icon: '⛽' },
    { id: '10', name: 'Groceries', icon: '🛒' },
    { id: '11', name: 'Other', icon: '💰' },
  ];

  // Show limited categories initially, all when expanded
  const categories = showAllCategories ? allCategories : allCategories.slice(0, 5);
  
  const toggleShowAllCategories = () => {
    setShowAllCategories(!showAllCategories);
  };

  const handleInputChange = (field, value) => {
    setPaymentData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!paymentData.title.trim()) newErrors.title = 'Payment title is required';
    if (!paymentData.amount.trim()) newErrors.amount = 'Amount is required';
    else if (isNaN(parseFloat(paymentData.amount)) || parseFloat(paymentData.amount) <= 0)
      newErrors.amount = 'Please enter a valid amount';
    if (!paymentData.category) newErrors.category = 'Please select a category';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const permissions = [PermissionsAndroid.PERMISSIONS.CAMERA];
        if (Platform.Version >= 33) {
          // Android 13+
          permissions.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
        } else {
          permissions.push(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
          );
        }

        const granted = await PermissionsAndroid.requestMultiple(permissions);

        const cameraGranted = granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED;

        let storageGranted = false;
        if (Platform.Version >= 33) {
          storageGranted = granted['android.permission.READ_MEDIA_IMAGES'] === PermissionsAndroid.RESULTS.GRANTED;
        } else {
          storageGranted =
            granted['android.permission.READ_EXTERNAL_STORAGE'] === PermissionsAndroid.RESULTS.GRANTED &&
            granted['android.permission.WRITE_EXTERNAL_STORAGE'] === PermissionsAndroid.RESULTS.GRANTED;
        }

        return cameraGranted && storageGranted;
      } catch (err) {
        console.warn('Permission error:', err);
        return false;
      }
    }
    return true;
  };

  const generateUniqueId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const handleImageSelection = () => {
    Alert.alert(
      'Add Receipt/Photo',
      'Choose how you want to add a receipt or photo for this payment',
      [
        { text: 'Camera', onPress: () => openCamera() },
        { text: 'Gallery', onPress: () => openGallery() },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission is required to take photos');
      return;
    }
    const options = { mediaType: 'photo', quality: 0.8, includeBase64: false };
    launchCamera(options, response => {
      if (response.assets && response.assets[0]) {
        const newImage = { id: generateUniqueId(), uri: response.assets[0].uri, type: 'camera' };
        setSelectedImages(prev => [...prev, newImage]);
      }
    });
  };

  const openGallery = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Storage permission is required to access gallery');
      return;
    }
    const options = { mediaType: 'photo', quality: 0.8, includeBase64: false };
    launchImageLibrary(options, response => {
      if (response.assets && response.assets[0]) {
        const newImage = { id: generateUniqueId(), uri: response.assets[0].uri, type: 'gallery' };
        setSelectedImages(prev => [...prev, newImage]);
      }
    });
  };

  const removeImage = imageId => {
    Alert.alert('Remove Receipt', 'Are you sure you want to remove this receipt/photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setSelectedImages(prev => prev.filter(img => img.id !== imageId)),
      },
    ]);
  };

  const handleAddPayment = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields correctly.');
      return;
    }

    setLoading(true);
    try {
      const newPayment = {
        id: generateUniqueId(),
        tripId,
        title: paymentData.title.trim(),
        description: paymentData.description.trim(),
        amount: parseFloat(paymentData.amount),
        category: paymentData.category,
        paymentDate: paymentData.paymentDate.toISOString().split('T')[0],
        images: selectedImages,
        createdAt: new Date().toISOString(),
      };

      // If you want to persist locally or to a service, call it here.
      // Example: await StorageService.savePayment(newPayment);
      if (onAddPayment) await onAddPayment(newPayment);

      Alert.alert('Payment Added', 'Your payment has been recorded successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('Error saving payment:', error);
      Alert.alert('Error', 'Failed to save payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    const hasData =
      paymentData.title.trim() !== '' || paymentData.amount.trim() !== '' || selectedImages.length > 0;
    if (hasData) {
      Alert.alert('Cancel Payment', 'Are you sure you want to cancel? All information will be lost.', [
        { text: 'Continue Adding', style: 'cancel' },
        { text: 'Discard', onPress: () => navigation.goBack() },
      ]);
    } else {
      navigation.goBack();
    }
  };

  const formatDate = date =>
    date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  const renderCategoryItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.categoryCard, paymentData.category === item.name && styles.categoryCardActive]}
      onPress={() => handleInputChange('category', item.name)}
      activeOpacity={0.7}
    >
      <View style={[styles.categoryIconContainer, paymentData.category === item.name && styles.categoryIconContainerActive]}>
        <Text style={styles.categoryIcon}>{item.icon}</Text>
      </View>
      <Text style={[styles.categoryText, paymentData.category === item.name && styles.categoryTextActive]}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderImageItem = ({ item }) => (
    <View style={styles.imageItem}>
      <Image source={{ uri: item.uri }} style={styles.selectedImage} />
      <TouchableOpacity style={styles.removeImageButton} onPress={() => removeImage(item.id)}>
        <Text style={styles.removeImageText}>✕</Text>
      </TouchableOpacity>
      <View style={[styles.imageTypeBadge, { backgroundColor: item.type === 'camera' ? '#4CAF50' : '#2196F3' }]}>
        <Text style={styles.imageTypeIcon}>{item.type === 'camera' ? '📷' : '🖼️'}</Text>
      </View>
    </View>
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Add Payment</Text>

          <TouchableOpacity
            style={[styles.saveHeaderButton, loading && styles.disabledButton]}
            onPress={handleAddPayment}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveHeaderButtonText}>Save</Text>}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.form}>
            {/* Payment Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Payment Title *</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder="e.g., Lunch at Restaurant, Taxi to Airport"
                value={paymentData.title}
                onChangeText={value => handleInputChange('title', value)}
                placeholderTextColor="#9CA3AF"
              />
              {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
            </View>

            {/* Amount */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Amount *</Text>
              <View style={styles.amountContainer}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  style={[styles.amountInput, errors.amount && styles.inputError]}
                  placeholder="0.00"
                  value={paymentData.amount}
                  onChangeText={value => handleInputChange('amount', value)}
                  keyboardType="numeric"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}
            </View>

            {/* Category */}
            <View style={styles.inputGroup}>
              <View style={styles.categoryHeader}>
                <Text style={styles.label}>Category *</Text>
                <TouchableOpacity 
                  style={styles.showAllButton}
                  onPress={toggleShowAllCategories}
                >
                  <Text style={styles.showAllButtonText}>
                    {showAllCategories ? 'Show Less' : `Show All (${allCategories.length})`}
                  </Text>
                  <Text style={styles.showAllIcon}>
                    {showAllCategories ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* HORIZONTAL FlatList - fixed to allow scrolling */}
              <FlatList
                data={categories}
                renderItem={renderCategoryItem}
                keyExtractor={item => item.id}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesList}
                // style left minimal so parent layout doesn't restrict it
              />
              {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
            </View>

            {/* Payment Date */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Payment Date</Text>
              <TouchableOpacity style={styles.dateButton} onPress={() => setDatePickerVisible(true)}>
                <Text style={styles.dateButtonText}>{formatDate(paymentData.paymentDate)}</Text>
                <Text style={styles.calendarIcon}>📅</Text>
              </TouchableOpacity>
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add notes about this payment..."
                value={paymentData.description}
                onChangeText={value => handleInputChange('description', value)}
                multiline={true}
                numberOfLines={3}
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Receipt Images */}
            <View style={styles.inputGroup}>
              <View style={styles.imagesHeader}>
                <Text style={styles.label}>Receipt/Photos</Text>
                <TouchableOpacity style={styles.addImageButton} onPress={handleImageSelection}>
                  <Text style={styles.addImageText}>+ Add Receipt</Text>
                </TouchableOpacity>
              </View>

              {selectedImages.length > 0 && (
                <View style={styles.imagesContainer}>
                  <FlatList
                    data={selectedImages}
                    renderItem={renderImageItem}
                    keyExtractor={item => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.imagesList}
                  />
                  <Text style={styles.imageCount}>
                    {selectedImages.length} receipt{selectedImages.length !== 1 ? 's' : ''} attached
                  </Text>
                </View>
              )}

              {selectedImages.length === 0 && (
                <View style={styles.noImagesContainer}>
                  <Text style={styles.noImagesText}>🧾 No receipts added yet. Tap "Add Receipt" to attach photos!</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Bottom Action Buttons */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.cancelButtonLarge} onPress={handleCancel}>
            <Text style={styles.cancelButtonLargeText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.saveButtonLarge, loading && styles.disabledButton]} onPress={handleAddPayment} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonLargeText}>Add Payment</Text>}
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Date Picker Modal */}
      <DatePicker
        modal
        open={datePickerVisible}
        date={paymentData.paymentDate}
        mode="date"
        maximumDate={new Date()}
        onConfirm={selectedDate => {
          setDatePickerVisible(false);
          setPaymentData(prev => ({ ...prev, paymentDate: selectedDate }));
        }}
        onCancel={() => setDatePickerVisible(false)}
        theme="light"
        title="Select Payment Date"
        confirmText="Confirm"
        cancelText="Cancel"
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#2E7D32',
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
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  saveHeaderButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  saveHeaderButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#374151',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginTop: 4,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#374151',
  },

  /* Category header styles */
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  showAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  showAllButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginRight: 4,
  },
  showAllIcon: {
    fontSize: 10,
    color: '#475569',
  },

  /* Category list styles - Modern card design */
  categoriesList: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'flex-start',
  },
  categoryCard: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: 90,
    height: 100,
    marginHorizontal: 4,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  categoryCardActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#2563eb',
    borderWidth: 2,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
    transform: [{ scale: 1.05 }],
  },
  categoryIconContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  categoryIconContainerActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  categoryIcon: {
    fontSize: 20,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    lineHeight: 11,
  },
  categoryTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },

  dateButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#374151',
  },
  calendarIcon: {
    fontSize: 20,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  imagesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addImageButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  addImageText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  imagesContainer: {
    marginTop: 8,
  },
  imagesList: {
    paddingVertical: 8,
  },
  imageItem: {
    marginRight: 12,
    position: 'relative',
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  removeImageButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ef4444',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  removeImageText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    lineHeight: 12,
  },
  imageTypeBadge: {
    position: 'absolute',
    bottom: -6,
    left: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  imageTypeIcon: {
    fontSize: 10,
  },
  noImagesContainer: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    borderStyle: 'dashed',
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  noImagesText: {
    color: '#6B7280',
    fontSize: 14,
    textAlign: 'center',
  },
  imageCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },

  bottomActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  cancelButtonLarge: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#6B7280',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonLargeText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveButtonLarge: {
    flex: 1,
    backgroundColor: '#22C55E',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButtonLargeText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default AddPaymentScreen;
