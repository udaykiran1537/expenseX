import React, { useState, useEffect } from 'react';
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
import StorageService from '../services/StorageService';

const EditTripScreen = ({ route }) => {
  const navigation = useNavigation();
  const { trip, onUpdateTrip } = route.params || {};
  
  const [tripData, setTripData] = useState({
    id: '',
    title: '',
    destination: '',
    startDate: new Date(),
    endDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    budget: '',
    numberOfPeople: '1',
    spent: 0,
    status: 'Upcoming',
  });

  const [errors, setErrors] = useState({});
  const [selectedImages, setSelectedImages] = useState([]);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [datePickerType, setDatePickerType] = useState('start');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (trip) {
      setTripData({
        ...trip,
        startDate: new Date(trip.startDate),
        endDate: new Date(trip.endDate),
        budget: trip.budget.toString(),
        numberOfPeople: (trip.numberOfPeople || 1).toString(),
      });
      setSelectedImages(trip.images || []);
    }
  }, [trip]);

  const handleInputChange = (field, value) => {
    setTripData(prev => ({
      ...prev,
      [field]: value
    }));
    
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!tripData.title.trim()) {
      newErrors.title = 'Trip title is required';
    }
    
    if (!tripData.destination.trim()) {
      newErrors.destination = 'Destination is required';
    }
    
    if (!tripData.startDate) {
      newErrors.startDate = 'Start date is required';
    }
    
    if (!tripData.endDate) {
      newErrors.endDate = 'End date is required';
    } else if (tripData.startDate && tripData.endDate <= tripData.startDate) {
      newErrors.endDate = 'End date must be after start date';
    }
    
    if (!tripData.budget.trim()) {
      newErrors.budget = 'Budget is required';
    } else if (isNaN(parseFloat(tripData.budget)) || parseFloat(tripData.budget) <= 0) {
      newErrors.budget = 'Please enter a valid budget amount';
    }

    if (!tripData.numberOfPeople.trim()) {
      newErrors.numberOfPeople = 'Number of people is required';
    } else if (isNaN(parseInt(tripData.numberOfPeople)) || parseInt(tripData.numberOfPeople) <= 0) {
      newErrors.numberOfPeople = 'Please enter a valid number of people';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const openDatePicker = (type) => {
    setDatePickerType(type);
    if (type === 'start') {
      setCurrentDate(tripData.startDate || new Date());
    } else {
      setCurrentDate(tripData.endDate || new Date());
    }
    setDatePickerVisible(true);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        ]);
        
        return (
          granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED &&
          (granted['android.permission.READ_EXTERNAL_STORAGE'] === PermissionsAndroid.RESULTS.GRANTED ||
           granted['android.permission.READ_MEDIA_IMAGES'] === PermissionsAndroid.RESULTS.GRANTED)
        );
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  // Generate unique ID to avoid duplicate keys
  const generateUniqueId = () => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleImageSelection = () => {
    Alert.alert(
      'Select Image',
      'Choose how you want to add an image',
      [
        { text: 'Camera', onPress: () => openCamera() },
        { text: 'Gallery', onPress: () => openGallery() },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission is required to take photos');
      return;
    }

    const options = {
      mediaType: 'photo',
      quality: 0.8,
      includeBase64: false,
    };

    launchCamera(options, (response) => {
      if (response.assets && response.assets[0]) {
        const newImage = {
          id: generateUniqueId(),
          uri: response.assets[0].uri,
          type: 'camera',
        };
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

    const options = {
      mediaType: 'photo',
      quality: 0.8,
      includeBase64: false,
    };

    launchImageLibrary(options, (response) => {
      if (response.assets && response.assets[0]) {
        const newImage = {
          id: generateUniqueId(),
          uri: response.assets[0].uri,
          type: 'gallery',
        };
        setSelectedImages(prev => [...prev, newImage]);
      }
    });
  };

  const removeImage = (imageId) => {
    Alert.alert(
      'Remove Image',
      'Are you sure you want to remove this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => {
            setSelectedImages(prev => prev.filter(img => img.id !== imageId));
          }
        }
      ]
    );
  };

  const handleUpdateTrip = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields correctly.');
      return;
    }

    setLoading(true);
    try {
      const updatedTrip = {
        ...tripData,
        budget: parseFloat(tripData.budget),
        numberOfPeople: parseInt(tripData.numberOfPeople),
        startDate: tripData.startDate.toISOString().split('T')[0],
        endDate: tripData.endDate.toISOString().split('T')[0],
        images: selectedImages,
        // Preserve existing payments but recalculate spent amount from storage
        payments: trip?.payments || [],
      };

      // Call callback to save updated trip and refresh parent screens
      if (onUpdateTrip) {
        await onUpdateTrip(updatedTrip);
      }

      Alert.alert(
        'Success',
        'Trip updated successfully!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to update trip. Please try again.');
      console.error('Error updating trip:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Changes',
      'Are you sure you want to cancel? All unsaved changes will be lost.',
      [
        { text: 'Continue Editing', style: 'cancel' },
        { text: 'Discard Changes', onPress: () => navigation.goBack() }
      ]
    );
  };

  const renderImageItem = ({ item }) => (
    <View style={styles.imageItem}>
      <Image source={{ uri: item.uri }} style={styles.selectedImage} />
      <TouchableOpacity 
        style={styles.removeImageButton}
        onPress={() => removeImage(item.id)}
      >
        <Text style={styles.removeImageText}>✕</Text>
      </TouchableOpacity>
      <View style={[styles.imageTypeBadge, { 
        backgroundColor: item.type === 'camera' ? '#4CAF50' : '#2196F3' 
      }]}>
        <Text style={styles.imageTypeIcon}>
          {item.type === 'camera' ? '📷' : '🖼️'}
        </Text>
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
          
          <Text style={styles.headerTitle}>Edit Trip</Text>
          
          <TouchableOpacity 
            style={[styles.saveHeaderButton, loading && styles.disabledButton]} 
            onPress={handleUpdateTrip}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveHeaderButtonText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          <View style={styles.form}>
            
            {/* Trip Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Trip Title *</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder="e.g., Business Trip to NYC"
                value={tripData.title}
                onChangeText={(value) => handleInputChange('title', value)}
                placeholderTextColor="#9CA3AF"
              />
              {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
            </View>

            {/* Destination */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Destination *</Text>
              <TextInput
                style={[styles.input, errors.destination && styles.inputError]}
                placeholder="e.g., New York City"
                value={tripData.destination}
                onChangeText={(value) => handleInputChange('destination', value)}
                placeholderTextColor="#9CA3AF"
              />
              {errors.destination && <Text style={styles.errorText}>{errors.destination}</Text>}
            </View>

            {/* Date Inputs */}
            <View style={styles.dateRow}>
              <View style={styles.dateInput}>
                <Text style={styles.label}>Start Date *</Text>
                <TouchableOpacity 
                  style={[styles.dateButton, errors.startDate && styles.inputError]}
                  onPress={() => openDatePicker('start')}
                >
                  <Text style={styles.dateButtonText}>
                    {formatDate(tripData.startDate)}
                  </Text>
                  <Text style={styles.calendarIcon}>📅</Text>
                </TouchableOpacity>
                {errors.startDate && <Text style={styles.errorText}>{errors.startDate}</Text>}
              </View>

              <View style={styles.dateInput}>
                <Text style={styles.label}>End Date *</Text>
                <TouchableOpacity 
                  style={[styles.dateButton, errors.endDate && styles.inputError]}
                  onPress={() => openDatePicker('end')}
                >
                  <Text style={styles.dateButtonText}>
                    {formatDate(tripData.endDate)}
                  </Text>
                  <Text style={styles.calendarIcon}>📅</Text>
                </TouchableOpacity>
                {errors.endDate && <Text style={styles.errorText}>{errors.endDate}</Text>}
              </View>
            </View>

            {/* Budget */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Budget *</Text>
              <TextInput
                style={[styles.input, errors.budget && styles.inputError]}
                placeholder="e.g., 2500"
                value={tripData.budget}
                onChangeText={(value) => handleInputChange('budget', value)}
                keyboardType="numeric"
                placeholderTextColor="#9CA3AF"
              />
              {errors.budget && <Text style={styles.errorText}>{errors.budget}</Text>}
            </View>

            {/* Amount Spent */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Amount Spent</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 1200 (optional)"
                value={tripData.spent ? tripData.spent.toString() : '0'}
                onChangeText={(value) => handleInputChange('spent', parseFloat(value) || 0)}
                keyboardType="numeric"
                placeholderTextColor="#9CA3AF"
              />
              <Text style={styles.helpText}>💰 How much have you spent so far?</Text>
              
              {/* Budget Progress Indicator */}
              {tripData.budget && parseFloat(tripData.budget) > 0 && tripData.spent > 0 && (
                <View style={styles.budgetProgress}>
                  <View style={styles.budgetProgressHeader}>
                    <Text style={styles.budgetProgressLabel}>Budget Usage</Text>
                    <Text style={styles.budgetProgressPercentage}>
                      {Math.round((tripData.spent / parseFloat(tripData.budget)) * 100)}%
                    </Text>
                  </View>
                  <View style={styles.budgetProgressBar}>
                    <View 
                      style={[
                        styles.budgetProgressFill,
                        {
                          width: `${Math.min((tripData.spent / parseFloat(tripData.budget)) * 100, 100)}%`,
                          backgroundColor: (tripData.spent / parseFloat(tripData.budget)) > 0.8 ? '#EF4444' : 
                                         (tripData.spent / parseFloat(tripData.budget)) > 0.5 ? '#F59E0B' : '#10B981'
                        }
                      ]}
                    />
                  </View>
                  <Text style={styles.budgetRemainingText}>
                    Remaining: ${Math.max(parseFloat(tripData.budget) - tripData.spent, 0).toLocaleString()}
                  </Text>
                </View>
              )}
            </View>

            {/* Number of People */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Number of People *</Text>
              <View style={styles.peopleContainer}>
                <TouchableOpacity 
                  style={styles.peopleButton}
                  onPress={() => {
                    const currentCount = parseInt(tripData.numberOfPeople) || 1;
                    if (currentCount > 1) {
                      handleInputChange('numberOfPeople', (currentCount - 1).toString());
                    }
                  }}
                >
                  <Text style={styles.peopleButtonText}>-</Text>
                </TouchableOpacity>
                <TextInput
                  style={[styles.peopleInput, errors.numberOfPeople && styles.inputError]}
                  value={tripData.numberOfPeople}
                  onChangeText={(value) => handleInputChange('numberOfPeople', value)}
                  keyboardType="numeric"
                  maxLength={3}
                  textAlign="center"
                />
                <TouchableOpacity 
                  style={styles.peopleButton}
                  onPress={() => {
                    const currentCount = parseInt(tripData.numberOfPeople) || 1;
                    if (currentCount < 999) {
                      handleInputChange('numberOfPeople', (currentCount + 1).toString());
                    }
                  }}
                >
                  <Text style={styles.peopleButtonText}>+</Text>
                </TouchableOpacity>
              </View>
              {errors.numberOfPeople && <Text style={styles.errorText}>{errors.numberOfPeople}</Text>}
              <Text style={styles.helpText}>👥 Total travelers including yourself</Text>
            </View>

            {/* Trip Status */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Trip Status</Text>
              <View style={styles.statusContainer}>
                {['Upcoming', 'Active', 'Completed'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusButton,
                      tripData.status === status && styles.statusButtonActive
                    ]}
                    onPress={() => handleInputChange('status', status)}
                  >
                    <Text style={[
                      styles.statusButtonText,
                      tripData.status === status && styles.statusButtonTextActive
                    ]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Images Section */}
            <View style={styles.inputGroup}>
              <View style={styles.imagesHeader}>
                <Text style={styles.label}>Trip Images</Text>
                <TouchableOpacity 
                  style={styles.addImageButton}
                  onPress={handleImageSelection}
                >
                  <Text style={styles.addImageText}>+ Add Photo</Text>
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
                    {selectedImages.length} image{selectedImages.length !== 1 ? 's' : ''} selected
                  </Text>
                </View>
              )}
              
              {selectedImages.length === 0 && (
                <View style={styles.noImagesContainer}>
                  <Text style={styles.noImagesText}>
                    📸 No images added yet. Tap "Add Photo" to get started!
                  </Text>
                </View>
              )}
            </View>

          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.cancelButtonLarge} onPress={handleCancel}>
              <Text style={styles.cancelButtonLargeText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.saveButtonLarge, loading && styles.disabledButton]} 
              onPress={handleUpdateTrip}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonLargeText}>Update Trip</Text>
              )}
            </TouchableOpacity>
          </View>

        </ScrollView>
      </SafeAreaView>

      {/* Date Picker Modal */}
      <DatePicker
        modal
        open={datePickerVisible}
        date={currentDate}
        mode="date"
        minimumDate={new Date()}
        onConfirm={(selectedDate) => {
          setDatePickerVisible(false);
          if (datePickerType === 'start') {
            setTripData(prev => ({ ...prev, startDate: selectedDate }));
            if (tripData.endDate && selectedDate >= tripData.endDate) {
              const nextDay = new Date(selectedDate);
              nextDay.setDate(nextDay.getDate() + 1);
              setTripData(prev => ({ ...prev, endDate: nextDay }));
            }
          } else {
            setTripData(prev => ({ ...prev, endDate: selectedDate }));
          }
        }}
        onCancel={() => setDatePickerVisible(false)}
        theme="light"
        title="Select Date"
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
  dateRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  dateInput: {
    flex: 1,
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
    marginTop: 8,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#374151',
  },
  calendarIcon: {
    fontSize: 20,
  },
  peopleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  peopleButton: {
    backgroundColor: '#22C55E',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  peopleButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  peopleInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    minWidth: 80,
    textAlign: 'center',
  },
  helpText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  statusButtonActive: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  statusButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  statusButtonTextActive: {
    color: '#ffffff',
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
    width: 20,
    height: 20,
    borderRadius: 10,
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
    bottom: -4,
    left: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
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
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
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
  // Budget progress styles
  budgetProgress: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  budgetProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetProgressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  budgetProgressPercentage: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#6B7280',
  },
  budgetProgressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  budgetProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  budgetRemainingText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default EditTripScreen;