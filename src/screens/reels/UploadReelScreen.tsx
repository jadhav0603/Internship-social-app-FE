import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Image } from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import Video from 'react-native-video';
import { reelsApi } from '../../api/reelsApi';

export const UploadReelScreen = ({ navigation }: any) => {
  const [video, setVideo] = useState<any>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const selectVideo = async () => {
    const result = await launchImageLibrary({
      mediaType: 'video',
      videoQuality: 'high',
    });

    if (result.assets && result.assets.length > 0) {
      setVideo(result.assets[0]);
    }
  };

  const recordVideo = async () => {
    const result = await launchCamera({
      mediaType: 'video',
      videoQuality: 'high',
    });

    if (result.assets && result.assets.length > 0) {
      setVideo(result.assets[0]);
    }
  };

  const handleUpload = async () => {
    if (!video) return;

    setUploading(true);
    try {
      // In a real app, you'd upload to Cloudinary/S3 first to get a URL
      // Here we simulate the process using the reelsApi
      const reelData = {
        caption,
        mediaUrl: video.uri, // This should be the uploaded URL
        mediaType: 'video',
        media: {
          secureUrl: video.uri,
          resourceType: 'video',
          publicId: 'temp_id_' + Date.now(),
        },
      };

      await reelsApi.uploadReel(reelData);
      navigation.navigate('Reels');
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>New Reel</Text>
      </View>

      <View style={styles.videoPreviewContainer}>
        {video ? (
          <Video
            source={{ uri: video.uri }}
            style={styles.previewVideo}
            resizeMode="cover"
            repeat
            muted
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>No video selected</Text>
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.actionButton} onPress={selectVideo}>
          <Text style={styles.actionButtonText}>Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={recordVideo}>
          <Text style={styles.actionButtonText}>Camera</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Write a caption..."
          placeholderTextColor="#666"
          multiline
          value={caption}
          onChangeText={setCaption}
        />
      </View>

      <TouchableOpacity 
        style={[styles.uploadButton, !video && styles.disabledButton]} 
        onPress={handleUpload}
        disabled={!video || uploading}
      >
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.uploadButtonText}>Share Reel</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  videoPreviewContainer: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#000',
    marginTop: 20,
  },
  previewVideo: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#fff',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  actionButtonText: {
    fontWeight: '600',
  },
  inputContainer: {
    padding: 20,
  },
  input: {
    fontSize: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  uploadButton: {
    margin: 20,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#0095f6',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#b2dffc',
  },
  uploadButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
