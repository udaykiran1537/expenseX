# Image Picker Setup for ExpenseX

## Installation Commands

Run these commands in your project root directory:

```bash
# Install the image picker package
npm install react-native-image-picker

# For Android - Add permissions to android/app/src/main/AndroidManifest.xml
```

## Android Permissions

Add these permissions to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
```

## Updated AddTripScreen Implementation

Replace the placeholder functions in AddTripScreen.jsx with:

```javascript
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';

const openCamera = () => {
  const options = {
    mediaType: 'photo',
    quality: 0.8,
    maxWidth: 800,
    maxHeight: 800,
  };

  launchCamera(options, (response) => {
    if (response.didCancel || response.errorMessage) {
      return;
    }
    
    if (response.assets && response.assets[0]) {
      const newImage = {
        id: Date.now().toString(),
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
  };

  launchImageLibrary(options, (response) => {
    if (response.didCancel || response.errorMessage) {
      return;
    }
    
    if (response.assets) {
      const newImages = response.assets.map(asset => ({
        id: Date.now().toString() + Math.random(),
        uri: asset.uri,
        type: 'gallery',
      }));
      setSelectedImages(prev => [...prev, ...newImages]);
    }
  });
};
```

## Features Included

✅ **Add Photos**: Camera and Gallery options
✅ **Multiple Images**: Support for multiple photos per trip
✅ **Thumbnails**: Display image thumbnails in trip cards
✅ **Image Types**: Visual indicators for camera vs gallery photos
✅ **Remove Images**: Delete unwanted photos before saving
✅ **Image Counter**: Shows number of photos added
✅ **Real-time Preview**: See images immediately after selection

## Usage

1. Open Add Trip screen
2. Tap "Add Photos" button
3. Choose Camera or Gallery
4. Select/capture images
5. Images appear as thumbnails
6. Remove unwanted images with × button
7. Save trip with images
8. View thumbnails on Home screen

## Next Steps

After running the installation commands:
1. Replace placeholder functions with real implementation
2. Test camera functionality
3. Test gallery selection
4. Verify permissions work correctly