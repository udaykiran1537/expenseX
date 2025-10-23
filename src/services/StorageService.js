import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';

class StorageService {
  
  // Storage Keys
  static KEYS = {
    TRIPS: 'expensex_trips',
    PAYMENTS: 'expensex_payments',
    USER: 'expensex_user',
  };

  // Image Storage Directory
  static IMAGE_DIR = `${RNFS.DocumentDirectoryPath}/ExpenseXImages`;

  // Initialize storage (create image directory)
  static async initialize() {
    try {
      const dirExists = await RNFS.exists(this.IMAGE_DIR);
      if (!dirExists) {
        await RNFS.mkdir(this.IMAGE_DIR);
        console.log('✅ Image directory created:', this.IMAGE_DIR);
      }
      
      // Create sample data if first time
      await this.createSampleDataIfNeeded();
    } catch (error) {
      console.error('❌ Storage initialization error:', error);
    }
  }

  // Create sample data for first-time users
  static async createSampleDataIfNeeded() {
    try {
      const existingTrips = await this.getTrips();
      if (existingTrips.length === 0) {
        console.log('🆕 Creating sample data for new user...');
        
        const sampleTrip = {
          id: Date.now().toString(),
          title: 'Welcome to ExpenseX!',
          destination: 'Sample Destination',
          startDate: '2025-10-20',
          endDate: '2025-10-25',
          budget: 2500,
          numberOfPeople: 1,
          status: 'Upcoming',
          images: [],
          createdAt: new Date().toISOString(),
        };

        await this.addTrip(sampleTrip);
        console.log('✅ Sample trip created');
      }
    } catch (error) {
      console.error('❌ Error creating sample data:', error);
    }
  }

  // ==================== TRIPS MANAGEMENT ====================

  // Get all trips
  static async getTrips() {
    try {
      const tripsJson = await AsyncStorage.getItem(this.KEYS.TRIPS);
      return tripsJson ? JSON.parse(tripsJson) : [];
    } catch (error) {
      console.error('❌ Error getting trips:', error);
      return [];
    }
  }

  // Save all trips
  static async saveTrips(trips) {
    try {
      await AsyncStorage.setItem(this.KEYS.TRIPS, JSON.stringify(trips));
      console.log('✅ Trips saved successfully');
      return true;
    } catch (error) {
      console.error('❌ Error saving trips:', error);
      return false;
    }
  }

  // Add single trip
  static async addTrip(trip) {
    try {
      const trips = await this.getTrips();
      
      // Process and save trip images
      if (trip.images && trip.images.length > 0) {
        trip.images = await this.saveTripImages(trip.images);
      }
      
      const updatedTrips = [trip, ...trips];
      const success = await this.saveTrips(updatedTrips);
      
      if (success) {
        console.log('✅ Trip added:', trip.title);
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error adding trip:', error);
      return false;
    }
  }

  // Update trip
  static async updateTrip(updatedTrip) {
    try {
      const trips = await this.getTrips();
      
      // Process new images if any
      if (updatedTrip.images && updatedTrip.images.length > 0) {
        updatedTrip.images = await this.saveTripImages(updatedTrip.images);
      }
      
      const updatedTrips = trips.map(trip => 
        trip.id === updatedTrip.id ? updatedTrip : trip
      );
      
      const success = await this.saveTrips(updatedTrips);
      
      if (success) {
        console.log('✅ Trip updated:', updatedTrip.title);
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error updating trip:', error);
      return false;
    }
  }

  // Save trip (handles both new and existing trips)
  static async saveTrip(trip) {
    try {
      console.log('🔄 Saving trip:', trip.title);
      const trips = await this.getTrips();
      const existingTripIndex = trips.findIndex(t => t.id === trip.id);
      
      // Process and save trip images if any
      if (trip.images && trip.images.length > 0) {
        console.log('🖼️ Processing', trip.images.length, 'images...');
        try {
          trip.images = await this.saveTripImages(trip.images);
          console.log('✅ Images processed successfully');
        } catch (imageError) {
          console.error('❌ Image processing failed:', imageError);
          // Continue without images if image processing fails
          trip.images = [];
        }
      }
      
      let updatedTrips;
      if (existingTripIndex >= 0) {
        // Update existing trip
        updatedTrips = trips.map(t => t.id === trip.id ? trip : t);
        console.log('✅ Trip updated:', trip.title);
      } else {
        // Add new trip
        updatedTrips = [trip, ...trips];
        console.log('✅ Trip added:', trip.title);
      }
      
      const success = await this.saveTrips(updatedTrips);
      if (success) {
        console.log('✅ Trip saved to storage successfully');
      } else {
        console.error('❌ Failed to save trip to storage');
      }
      return success;
    } catch (error) {
      console.error('❌ Error saving trip:', error.message || error);
      return false;
    }
  }

  // Delete trip
  static async deleteTrip(tripId) {
    try {
      const trips = await this.getTrips();
      const payments = await this.getPayments();
      
      // Find trip to get images for deletion
      const tripToDelete = trips.find(trip => trip.id === tripId);
      if (tripToDelete && tripToDelete.images) {
        await this.deleteTripImages(tripToDelete.images);
      }
      
      // Remove trip
      const updatedTrips = trips.filter(trip => trip.id !== tripId);
      
      // Remove related payments and their images
      const tripPayments = payments.filter(payment => payment.tripId === tripId);
      for (const payment of tripPayments) {
        if (payment.images && payment.images.length > 0) {
          await this.deletePaymentImages(payment.images);
        }
      }
      const updatedPayments = payments.filter(payment => payment.tripId !== tripId);
      
      // Save updated data
      await this.saveTrips(updatedTrips);
      await this.savePayments(updatedPayments);
      
      console.log('✅ Trip deleted successfully');
      return true;
    } catch (error) {
      console.error('❌ Error deleting trip:', error);
      return false;
    }
  }

  // ==================== PAYMENTS MANAGEMENT ====================

  // Get all payments
  static async getPayments() {
    try {
      const paymentsJson = await AsyncStorage.getItem(this.KEYS.PAYMENTS);
      return paymentsJson ? JSON.parse(paymentsJson) : [];
    } catch (error) {
      console.error('❌ Error getting payments:', error);
      return [];
    }
  }

  // Get payments for specific trip
  static async getTripPayments(tripId) {
    try {
      const payments = await this.getPayments();
      return payments.filter(payment => payment.tripId === tripId);
    } catch (error) {
      console.error('❌ Error getting trip payments:', error);
      return [];
    }
  }

  // Save all payments
  static async savePayments(payments) {
    try {
      await AsyncStorage.setItem(this.KEYS.PAYMENTS, JSON.stringify(payments));
      console.log('✅ Payments saved successfully');
      return true;
    } catch (error) {
      console.error('❌ Error saving payments:', error);
      return false;
    }
  }

  // Add payment with images
  static async addPayment(payment) {
    try {
      // Process and save images
      if (payment.images && payment.images.length > 0) {
        payment.images = await this.savePaymentImages(payment.images);
      }
      
      // Add to payments list
      const payments = await this.getPayments();
      const updatedPayments = [payment, ...payments];
      
      const success = await this.savePayments(updatedPayments);
      
      if (success) {
        console.log('✅ Payment added:', payment.title);
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error adding payment:', error);
      return false;
    }
  }

  // Save payment (alias for addPayment for consistency)
  static async savePayment(payment) {
    return this.addPayment(payment);
  }

  // ==================== IMAGE MANAGEMENT ====================

  // Save trip images to file system
  static async saveTripImages(images) {
    const processedImages = [];
    
    // Ensure image directory exists
    try {
      const dirExists = await RNFS.exists(this.IMAGE_DIR);
      if (!dirExists) {
        await RNFS.mkdir(this.IMAGE_DIR);
        console.log('📁 Created image directory');
      }
    } catch (dirError) {
      console.error('❌ Failed to create image directory:', dirError);
      throw new Error('Cannot create image directory');
    }
    
    for (const image of images) {
      try {
        // Skip if image is already processed (has localPath)
        if (image.localPath) {
          processedImages.push(image);
          continue;
        }
        
        // Validate image URI
        if (!image.uri || !image.uri.startsWith('file://')) {
          console.warn('⚠️ Invalid image URI:', image.uri);
          continue;
        }
        
        // Generate unique filename
        const fileName = `trip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
        const localPath = `${this.IMAGE_DIR}/${fileName}`;
        
        // Check if source file exists
        const sourceExists = await RNFS.exists(image.uri.replace('file://', ''));
        if (!sourceExists) {
          console.warn('⚠️ Source image file not found:', image.uri);
          continue;
        }
        
        // Copy image to app's document directory
        await RNFS.copyFile(image.uri, localPath);
        
        // Create processed image record
        processedImages.push({
          id: image.id,
          uri: `file://${localPath}`,
          localPath: localPath,
          type: image.type,
          fileName: fileName
        });
        
        console.log('✅ Trip image saved:', fileName);
      } catch (error) {
        console.error('❌ Error saving trip image:', error.message || error);
        // Continue with other images even if one fails
      }
    }
    
    return processedImages;
  }

  // Save payment images to file system
  static async savePaymentImages(images) {
    const processedImages = [];
    
    for (const image of images) {
      try {
        // Skip if image is already processed (has localPath)
        if (image.localPath) {
          processedImages.push(image);
          continue;
        }
        
        // Generate unique filename
        const fileName = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
        const localPath = `${this.IMAGE_DIR}/${fileName}`;
        
        // Copy image to app's document directory
        await RNFS.copyFile(image.uri, localPath);
        
        // Create processed image record
        processedImages.push({
          id: image.id,
          uri: `file://${localPath}`,
          localPath: localPath,
          type: image.type,
          fileName: fileName
        });
        
        console.log('✅ Payment image saved:', fileName);
      } catch (error) {
        console.error('❌ Error saving payment image:', error);
        // Continue with other images even if one fails
      }
    }
    
    return processedImages;
  }

  // Delete trip images
  static async deleteTripImages(images) {
    for (const image of images) {
      try {
        if (image.localPath && await RNFS.exists(image.localPath)) {
          await RNFS.unlink(image.localPath);
          console.log('✅ Trip image deleted:', image.fileName);
        }
      } catch (error) {
        console.error('❌ Error deleting trip image:', error);
      }
    }
  }

  // Delete payment images
  static async deletePaymentImages(images) {
    for (const image of images) {
      try {
        if (image.localPath && await RNFS.exists(image.localPath)) {
          await RNFS.unlink(image.localPath);
          console.log('✅ Payment image deleted:', image.fileName);
        }
      } catch (error) {
        console.error('❌ Error deleting payment image:', error);
      }
    }
  }

  // ==================== USER DATA ====================

  // Save user data
  static async saveUser(userData) {
    try {
      await AsyncStorage.setItem(this.KEYS.USER, JSON.stringify(userData));
      console.log('✅ User data saved');
      return true;
    } catch (error) {
      console.error('❌ Error saving user:', error);
      return false;
    }
  }

  // Get user data
  static async getUser() {
    try {
      const userJson = await AsyncStorage.getItem(this.KEYS.USER);
      return userJson ? JSON.parse(userJson) : {
        name: 'John Doe',
        email: 'john.doe@example.com',
      };
    } catch (error) {
      console.error('❌ Error getting user:', error);
      return {
        name: 'John Doe',
        email: 'john.doe@example.com',
      };
    }
  }

  // ==================== UTILITY METHODS ====================

  // Clear all data (for logout/reset)
  static async clearAllData() {
    try {
      await AsyncStorage.multiRemove([
        this.KEYS.TRIPS,
        this.KEYS.PAYMENTS,
        this.KEYS.USER
      ]);
      
      // Delete all images
      const dirExists = await RNFS.exists(this.IMAGE_DIR);
      if (dirExists) {
        await RNFS.unlink(this.IMAGE_DIR);
        await RNFS.mkdir(this.IMAGE_DIR);
      }
      
      console.log('✅ All data cleared');
      return true;
    } catch (error) {
      console.error('❌ Error clearing data:', error);
      return false;
    }
  }

  // Get storage statistics
  static async getStorageStats() {
    try {
      const trips = await this.getTrips();
      const payments = await this.getPayments();
      
      let totalImages = 0;
      let totalImageSize = 0;
      
      // Count trip images
      for (const trip of trips) {
        if (trip.images) {
          totalImages += trip.images.length;
          
          for (const image of trip.images) {
            if (image.localPath && await RNFS.exists(image.localPath)) {
              const stats = await RNFS.stat(image.localPath);
              totalImageSize += stats.size;
            }
          }
        }
      }
      
      // Count payment images
      for (const payment of payments) {
        if (payment.images) {
          totalImages += payment.images.length;
          
          for (const image of payment.images) {
            if (image.localPath && await RNFS.exists(image.localPath)) {
              const stats = await RNFS.stat(image.localPath);
              totalImageSize += stats.size;
            }
          }
        }
      }
      
      return {
        totalTrips: trips.length,
        totalPayments: payments.length,
        totalImages,
        totalImageSizeMB: (totalImageSize / (1024 * 1024)).toFixed(2)
      };
    } catch (error) {
      console.error('❌ Error getting storage stats:', error);
      return {
        totalTrips: 0,
        totalPayments: 0,
        totalImages: 0,
        totalImageSizeMB: '0.00'
      };
    }
  }
}

export default StorageService;