import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Image,
  Alert,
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

const AddTripScreen = ({ route }) => {
  const navigation = useNavigation();
  const { onAddTrip } = route.params || {};
  
  const [tripData, setTripData] = useState({
    title: '',
    destination: '',
    startDate: new Date(),
    endDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Default to next day
    budget: '',
    numberOfPeople: '1',
  });

  const [errors, setErrors] = useState({});
  const [selectedImages, setSelectedImages] = useState([]);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [datePickerType, setDatePickerType] = useState('start'); // 'start' or 'end'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setTripData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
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

  const handleSaveTrip = async () => {
    if (validateForm()) {
      setLoading(true);
      try {
        const startDateString = tripData.startDate.toISOString().split('T')[0];
        const endDateString = tripData.endDate.toISOString().split('T')[0];
        
        const newTrip = {
          id: generateUniqueId(),
          title: tripData.title.trim(),
          destination: tripData.destination.trim(),
          startDate: startDateString,
          endDate: endDateString,
          budget: parseFloat(tripData.budget),
          spent: 0,
          numberOfPeople: parseInt(tripData.numberOfPeople),
          status: determineStatus(startDateString, endDateString),
          images: selectedImages, // Add images to trip data
        };

        // Call the callback function to save and refresh HomeScreen
        if (onAddTrip) {
          await onAddTrip(newTrip);
        }

        // Navigate back to Home
        navigation.goBack();
      } catch (error) {
        Alert.alert('Error', 'Failed to save trip. Please try again.');
        console.error('Error saving trip:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const determineStatus = (startDate, endDate) => {
    const today = new Date().toISOString().split('T')[0];
    
    if (today < startDate) {
      return 'Upcoming';
    } else if (today >= startDate && today <= endDate) {
      return 'Active';
    } else {
      return 'Completed';
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const openDatePicker = (type) => {
    setDatePickerType(type);
    // Set current date based on type for better UX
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
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'ExpenseX needs access to your camera to take photos for your trips.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const requestStoragePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        // For Android 13+ (API 33+), we need READ_MEDIA_IMAGES
        const androidVersion = Platform.Version;
        
        if (androidVersion >= 33) {
          // Android 13+ - Request READ_MEDIA_IMAGES
          const mediaPermission = await PermissionsAndroid.request(
            'android.permission.READ_MEDIA_IMAGES',
            {
              title: 'Photo Access Permission',
              message: 'ExpenseX needs access to your photos to select images for your trips.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          return mediaPermission === PermissionsAndroid.RESULTS.GRANTED;
        } else {
          // Android 12 and below - Request READ_EXTERNAL_STORAGE
          const storagePermission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
            {
              title: 'Storage Permission',
              message: 'ExpenseX needs access to your photos to select images for your trips.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          return storagePermission === PermissionsAndroid.RESULTS.GRANTED;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const requestWriteStoragePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        
        // Only request WRITE_EXTERNAL_STORAGE for Android versions that need it
        if (androidVersion < 33) {
          const writePermission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
            {
              title: 'Storage Write Permission',
              message: 'ExpenseX needs permission to save photos from camera to your device.',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          return writePermission === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true; // Android 13+ doesn't need WRITE_EXTERNAL_STORAGE for camera
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const requestAllPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const androidVersion = Platform.Version;
        const permissionsToRequest = [];

        // Always request camera permission
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.CAMERA);

        // Request appropriate storage permissions based on Android version
        if (androidVersion >= 33) {
          // Android 13+
          permissionsToRequest.push('android.permission.READ_MEDIA_IMAGES');
        } else {
          // Android 12 and below
          permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
          permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
        }

        const granted = await PermissionsAndroid.requestMultiple(
          permissionsToRequest,
          {
            title: 'Photo Permissions',
            message: 'ExpenseX needs camera and storage permissions to manage your trip photos.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );

        // Check if all permissions are granted
        const allPermissionsGranted = Object.values(granted).every(
          permission => permission === PermissionsAndroid.RESULTS.GRANTED
        );

        return allPermissionsGranted;
      } catch (err) {
        console.warn('Permission error:', err);
        return false;
      }
    }
    return true; // iOS handles permissions automatically
  };

  const handleAddImage = () => {
    Alert.alert(
      'Add Photo',
      'Choose how you want to add photos to your trip',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Camera', 
          onPress: async () => {
            const hasCameraPermission = await requestCameraPermission();
            const hasStoragePermission = await requestWriteStoragePermission();
            
            if (hasCameraPermission && hasStoragePermission) {
              openCamera();
            } else {
              console.log('Camera permissions denied');
            }
          }
        },
        { 
          text: 'Gallery', 
          onPress: async () => {
            const hasPermission = await requestStoragePermission();
            if (hasPermission) {
              openGallery();
            } else {
              console.log('Gallery permissions denied');
            }
          }
        },
      ]
    );
  };

  // Generate unique ID to avoid duplicate keys
  const generateUniqueId = () => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const openCamera = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: false,
      saveToPhotos: true,
    };

    launchCamera(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        if (response.errorMessage) {
          Alert.alert('Error', response.errorMessage);
        }
        return;
      }
      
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

  const openGallery = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
      selectionLimit: 5, // Allow multiple selection
      includeBase64: false,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        if (response.errorMessage) {
          Alert.alert('Error', response.errorMessage);
        }
        return;
      }
      
      if (response.assets) {
        const newImages = response.assets.map((asset, index) => ({
          id: generateUniqueId(),
          uri: asset.uri,
          type: 'gallery',
        }));
        setSelectedImages(prev => [...prev, ...newImages]);
      }
    });
  };

  const removeImage = (imageId) => {
    setSelectedImages(prev => prev.filter(img => img.id !== imageId));
  };

  const renderImageItem = ({ item }) => (
    <View style={styles.imageItem}>
      <Image source={{ uri: item.uri }} style={styles.selectedImage} />
      <TouchableOpacity 
        style={styles.removeImageButton}
        onPress={() => removeImage(item.id)}
      >
        <Text style={styles.removeImageText}>×</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <SafeAreaView style={styles.container}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add New Trip</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* Form */}
          <View style={styles.form}>
            
            {/* Trip Title */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Trip Title *</Text>
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder="e.g., Business Trip to NYC"
                value={tripData.title}
                onChangeText={(value) => handleInputChange('title', value)}
                maxLength={50}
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
                maxLength={50}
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
                maxLength={10}
              />
              {errors.budget && <Text style={styles.errorText}>{errors.budget}</Text>}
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

            {/* Images Section */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Trip Photos</Text>
              
              {/* Add Image Button */}
              <TouchableOpacity style={styles.addImageButton} onPress={handleAddImage}>
                <Text style={styles.addImageIcon}>📷</Text>
                <Text style={styles.addImageText}>Add Photos</Text>
              </TouchableOpacity>

              {/* Selected Images */}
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
                    {selectedImages.length} photo{selectedImages.length !== 1 ? 's' : ''} added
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
              onPress={handleSaveTrip}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonLargeText}>Create Trip</Text>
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
            // If end date is before new start date, update it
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
    backgroundColor: '#ffffff',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'center',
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
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
    color: '#2E7D32',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: '#333',
  },
  inputError: {
    borderColor: '#f44336',
  },
  errorText: {
    color: '#f44336',
    fontSize: 12,
    marginTop: 4,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  dateInput: {
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 16,
    padding: 20,
    paddingTop: 40,
  },
  cancelButtonLarge: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonLargeText: {
    color: '#4CAF50',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveButtonLarge: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButtonLargeText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // Image styles
  addImageButton: {
    backgroundColor: '#f0f8ff',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  addImageIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  addImageText: {
    color: '#4CAF50',
    fontSize: 16,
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
    top: -8,
    right: -8,
    backgroundColor: '#f44336',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    lineHeight: 16,
  },
  imageCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  // People counter styles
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
  // Date picker button styles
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
  helpText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default AddTripScreen;